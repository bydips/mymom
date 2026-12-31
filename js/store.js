/* Saved data: read and write it in this browser, repeat records, and work out balances. */

/* ---------- Store: every record has id, updated and dirty, so a sync queue can read it later ---------- */
const STORAGE_KEY = 'saku-2';
let db;
let undoCopy = null;

const saveDb = () => {
  let ok = true;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch (e) {
    ok = false;
  }
  showUnsavedWarning(!ok);
  return ok;
};

function showUnsavedWarning(on) {
  let b = document.getElementById('warn');

  if (on && !b) {
    b = document.createElement('div');
    b.id = 'warn';
    b.setAttribute('role', 'alert');

    b.innerHTML = html`
      <span>
        <b>${T('Not saved on this device', 'Belum tersimpan di perangkat ini')}</b>
        <small>
          ${T('Back up now so you don\u2019t lose changes.', 'Backup sekarang agar datamu aman.')}
        </small>
      </span>
      <button data-a="exp">${T('Back up', 'Backup')}</button>
    `;
    document.body.appendChild(b);
  }
  if (b) b.hidden = !on;
  document.body.classList.toggle('unsaved', on);
}

const rememberForUndo = () => {
  undoCopy = JSON.stringify(db);
};

const putItem = (k, o) => {
  o.id = o.id || newId();
  o.updated = Date.now();
  o.dirty = 1;
  const i = db[k].findIndex(x => x.id === o.id);
  i < 0 ? db[k].push(o) : db[k][i] = { ...db[k][i], ...o };
  return o.id;
};

const removeItem = (k, id) => {
  const o = db[k].find(x => x.id === id);
  o.gone = 1;
  o.dirty = 1;
  o.updated = Date.now();
};

const listItems = k => {
  const l = db[k].filter(x => !x.gone);
  return k === 'acc' ? l.sort((a, b) => (a.ord ?? 1e9) - (b.ord ?? 1e9)) : l;
};

const findItem = (k, id) => db[k].find(x => x.id === id);

const itemName = (k, id) => {
  const o = id && findItem(k, id);
  return o && !o.gone ? o.name : '';
};

const loadDb = () => {
  try {
    const o = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (o && o.tx && o.acc && !(o.v !== 4 && isUntouchedSample(o))) return o;
  } catch (e) {}
  return sampleData();
};

db = loadDb();

/* ---------- Repeating records ---------- */
const REPEAT_NAMES = {
  day: 'Daily',
  week: 'Weekly',
  '2week': 'Every 2 Weeks',
  '3week': 'Every 3 Weeks',
  '4week': 'Every 4 Weeks',
  semi: 'Semimonthly',
  month: 'Monthly',
  '2month': 'Every 2 Months',
  '3month': 'Every 3 Months',
  '4month': 'Every 4 Months',
  '5month': 'Every 5 Months',
  '6month': 'Every 6 Months',
  year: 'Every Year',
};

const REPEAT_DAYS = { day: 1, week: 7, '2week': 14, '3week': 21, '4week': 28 };

const REPEAT_MONTHS = {
  month: 1,
  '2month': 2,
  '3month': 3,
  '4month': 4,
  '5month': 5,
  '6month': 6,
  year: 12,
};

function nextRepeatDate(date, rep, rd) {
  if (REPEAT_DAYS[rep]) return addDays(date, REPEAT_DAYS[rep]);
  const d = parseDate(date);
  const y = d.getFullYear();
  const m = d.getMonth();
  const on = (mo, day) => toDateString(
    new Date(y, mo, Math.min(day, new Date(y, mo + 1, 0).getDate())),
  );
  if (rep === 'semi') {
    const a = rd || d.getDate();
    const first = a > 15 ? a - 15 : a;
    const x = on(m, first);
    const z = on(m, first + 15);
    return date < x ? x : date < z ? z : on(m + 1, first);
  }
  return on(m + REPEAT_MONTHS[rep], rd || d.getDate());
}

function addDueRepeats() {
  let n = 0;

  db.tx
    .filter(t => t.rep && !t.gone)
    .forEach(t => {
      let cur = t;

      for (let i = 0; i < 400; i++) {
        const date = nextRepeatDate(cur.date, cur.rep, cur.rd);
        if (date > today()) break;
        const sid = cur.sid || cur.id;
        const id = (sid + '-' + date.replace(/-/g, '')).slice(-64);
        const old = cur.id;
        putItem('tx', { ...cur, id, sid, date, gone: 0 });
        putItem('tx', { id: old, rep: '' });
        cur = db.tx.find(x => x.id === id);
        n++;
      }
    });
  return n;
}

/* ---------- Balances and totals ---------- */
/* Amount as a plus or minus, seen from one account when "a" is given. */
const signedAmount = (t, a) =>
  a
    ? (t.type === 'move'
        ? (t.acc === a ? -t.amt : 0) + (t.to === a ? t.amt : 0)
        : t.acc === a
        ? (t.type === 'in' ? t.amt : -t.amt)
        : 0)
    : t.type === 'in'
    ? t.amt
    : t.type === 'out'
    ? -t.amt
    : 0;

const accountBalance = (a, upto = today()) =>
  a.open + listItems('tx').reduce((s, t) => t.date <= upto ? s + signedAmount(t, a.id) : s, 0);

const netWorth = u => listItems('acc').reduce((s, a) => s + accountBalance(a, u), 0);
const accountName = id => id && findItem('acc', id) ? findItem('acc', id).name : '';
const sumOfType = (l, ty) => l.reduce((s, t) => t.type === ty ? s + t.amt : s, 0);
const recordsBetween = (a, b) => listItems('tx').filter(t => t.date >= a && t.date <= b);
const newestFirst = (a, b) => b.date.localeCompare(a.date) || b.updated - a.updated;
