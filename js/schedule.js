/* Scheduled records (repeating ones, and ones saved with a future date), and the rule that only a
   credit card can go below zero. */

const canGoBelowZero = a => !a || a.gone || a.kind === 'Credit';

/* Would saving this record take an account below zero, or further below? "was" is the record before an
   edit. Returns the account, what it has without this record and what would be left, or null. */
function balanceProblem(t, was) {
  const counts = x => x && !x.gone && x.date <= today();

  for (const id of new Set([t.acc, t.to, was?.acc, was?.to].filter(Boolean))) {
    const account = findItem('acc', id);
    if (canGoBelowZero(account)) continue;
    const now = accountBalance(account);
    const has = now - (counts(was) ? signedAmount(was, id) : 0);
    const after = has + (counts(t) ? signedAmount(t, id) : 0);
    if (after < 0 && after < now) return { account, has, after };
  }
  return null;
}

const balanceProblemText = (t, { account, has, after }) =>
  (t.acc === account.id && t.type !== 'in'
    ? T(
        `It has ${formatRupiah(has)} and this needs ${formatRupiah(t.amt)}.`,
        `Saldonya ${formatRupiah(has)}, sedangkan ini butuh ${formatRupiah(t.amt)}.`,
      )
    : T(`This would leave it at ${formatRupiah(after)}.`, `Saldonya akan jadi ${formatRupiah(after)}.`))
    + T(
      ' Record the money coming in first, correct its start balance, or use another account.',
      ' Catat dulu uang masuknya, betulkan saldo awalnya, atau pakai akun lain.',
    );

const balanceProblemTitle = ({ account }) =>
  T(`Not enough in ${account.name}`, `Saldo ${account.name} tidak cukup`);

/* Enough money on the scheduled day, and still enough today? */
function isCovered(t) {
  const account = findItem('acc', t.acc);
  return t.type === 'in' || canGoBelowZero(account)
    || (accountBalance(account, t.date) >= t.amt && accountBalance(account) >= t.amt);
}

/* ---------- Running the schedule ---------- */
const MONEY_IN_FIRST = { in: 0, move: 1, out: 2 };
const MAX_RUNS = 4000; // the rest follows the next time the app opens

/* Adds everything that has become due, oldest day first. What an account can't cover is not added, stops
   repeating and goes to db.stopped. Returns how many records changed, so the caller knows to save. */
function runSchedule() {
  const now = today();
  let marked = 0;
  const waiting = []; // saved with a future date that has now come

  db.tx.forEach(t => {
    if (t.gone) return;
    if (t.date > now) {
      if (!t.plan) marked++;
      t.plan = 1;
    } else if (t.plan) {
      t.gone = 1; // left out of the balances until its turn
      waiting.push(t);
    }
  });

  const queue = waiting.map(t => ({ date: t.date, type: t.type, saved: t }));
  const addNextRepeat = t => {
    const date = t.rep && nextRepeatDate(t.date, t.rep, t.rd);
    if (date && date <= now) queue.push({ date, type: t.type, from: t.id });
  };
  db.tx.filter(t => t.rep && !t.gone).forEach(addNextRepeat);

  let runs = 0;

  while (queue.length && runs < MAX_RUNS) {
    runs++;
    const next = queue.reduce((a, b) =>
      (b.date < a.date || (b.date === a.date && MONEY_IN_FIRST[b.type] < MONEY_IN_FIRST[a.type]) ? b : a));
    queue.splice(queue.indexOf(next), 1);
    const from = next.saved || findItem('tx', next.from);
    const sid = from.sid || from.id;
    const t = next.saved
      ? { ...from, gone: 0, plan: 0 }
      : { ...from, id: (sid + '-' + next.date.replace(/-/g, '')).slice(-64), sid, date: next.date };

    if (!next.saved) putItem('tx', { id: from.id, rep: '' });

    if (isCovered(t)) {
      putItem('tx', t);
      addNextRepeat(t);
    } else {
      if (next.saved) putItem('tx', { id: t.id, gone: 1, plan: 0 });
      db.stopped = [...(db.stopped || []), { id: newId(), tx: t }];
    }
  }
  queue.forEach(x => x.saved && delete x.saved.gone);
  return runs + marked;
}

/* ---------- Stopped records ---------- */
const stoppedRecords = () => db.stopped || [];

const removeStopped = id => {
  db.stopped = stoppedRecords().filter(x => x.id !== id);
  if (!db.stopped.length) delete db.stopped;
};

const stoppedNote = () => {
  const n = stoppedRecords().length;

  return n
    ? html`
        <div class="infobox notice" role="status">
          <b>
            ${T(n === 1 ? 'A scheduled record stopped' : n + ' scheduled records stopped', n + ' transaksi terjadwal berhenti')}
          </b>
          ${
            T(
              'There wasn’t enough money in the account on the day.',
              'Saldo akunnya tidak cukup di hari itu.',
            )
          }
          <div class="notice-actions">
            <button class="ch" data-a="stoppedList">${T('See what stopped', 'Lihat')}</button>
          </div>
        </div>
      `
    : '';
};

const stoppedSection = () =>
  stoppedRecords().length
    ? html`
        <div class="hd"><h2>${T('Stopped', 'Berhenti')}</h2></div>
        <div class="hls">
          ${
            stoppedRecords()
              .map(({ id, tx }) => highlightRow(
                'x',
                'warn',
                esc(upcomingName(tx)),
                `${upcomingDate(tx.date)}, ${T('not enough in', 'saldo kurang di')} ${esc(accountName(tx.acc))}`,
                shortAmount(tx.amt) + iconSvg('r'),
                `data-a="stopped" data-v="${id}"`,
              ))
              .join('')
          }
        </div>
      `
    : '';

function stoppedSheet(id) {
  const { tx } = stoppedRecords().find(x => x.id === id);
  const date = upcomingDate(tx.date);

  openSheet(mainSheet, esc(upcomingName(tx)), html`
    <div class="db">
      <p class="wl">${formatRupiah(tx.amt)}, ${esc(accountName(tx.acc))}, ${date}, ${upcomingKind(tx)}</p>
      <button class="row" data-a="stoppedAdd" data-v="${id}">
        <span class="av">${iconSvg('plus')}</span>
        <span class="t">
          <b>${T('Add it now', 'Tambahkan sekarang')}</b>
          <small style="white-space:normal">
            ${
              tx.rep
                ? T(`Dated ${date}, and it repeats again`, `Tanggal ${date}, dan berulang lagi`)
                : T(`Dated ${date}`, `Tanggal ${date}`)
            }
          </small>
        </span>
      </button>
      <button class="row danger" data-a="stoppedRemove" data-v="${id}">
        <span class="av">${iconSvg('trash')}</span>
        <span class="t">
          <b>${T('Remove from this list', 'Hapus dari daftar ini')}</b>
          <small style="white-space:normal">
            ${T('It stays stopped. Past records stay', 'Tetap berhenti. Catatan lama tetap ada')}
          </small>
        </span>
      </button>
    </div>
  `);
}

function addStopped(id) {
  const { tx } = stoppedRecords().find(x => x.id === id);

  if (!itemName('acc', tx.acc) || (tx.type === 'move' && !itemName('acc', tx.to))) {
    return tellUser({
      title: T('Its account is gone', 'Akunnya sudah dihapus'),
      text: T('Add a new record with another account instead.', 'Buat transaksi baru dengan akun lain.'),
    });
  }
  const problem = balanceProblem(tx);
  if (problem) {
    return tellUser({ title: balanceProblemTitle(problem), text: balanceProblemText(tx, problem) });
  }
  rememberForUndo();
  putItem('tx', { ...tx, gone: 0 });
  removeStopped(id);
  runSchedule();
  finishChange(T('Record added', 'Transaksi ditambahkan'));
}

function dropStopped(id) {
  rememberForUndo();
  removeStopped(id);
  finishChange(T('Removed from the list', 'Dihapus dari daftar'));
}
