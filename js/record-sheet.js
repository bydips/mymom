/* Add or edit a record: keypad, payee, category and account pickers. */

let picker = null;

/* mk creates a new item from a typed name. help tells first-timers how: { title, text, add }. */
function openPicker(t, items, on, mk, help) {
  picker = { items, on, mk, help };

  openSheet(
    topSheet,
    t,
    html`
      <div style="padding:0 20px;flex:none">
        ${
          items.length > 7 || mk
            ? searchBox(
                'pq',
                '',
                T('Search', 'Cari') + (mk ? T(' or type a new name', ' atau ketik nama baru') : ''),
              )
            : ''
        }
      </div>
      <div class="db" id="pl"></div>
    `,
    items.length > 7 || mk ? 'tall' : '',
  );
  renderPicker('');
}

function renderPicker(q) {
  const s = q.trim().toLowerCase();
  const l = picker.items.filter(x => x.name.toLowerCase().includes(s));

  const row = (x, flat) => html`
    <button class="row${flat ? '' : childClass(x)}" data-a="pk" data-v="${esc(x.id)}">
      ${
        x.dot
          ? colorDot(x.dot)
          : x.aid
          ? accountTile(x.aid)
          : x.em
          ? emojiTile(x)
          : html`
              <span class="av">${x.icon ? iconSvg(x.icon) : initials(x.name)}</span>
            `
      }
      <span class="t">
        <b>${esc(x.name)}</b>
        ${
          x.sub
            ? `<small>${esc(x.sub)}</small>`
            : flat && x.in
            ? `<small>${T('in', 'di')} ${esc(x.in)}</small>`
            : ''
        }
      </span>
    </button>
  `;

  let h = '';
  let c = '';
  if (picker.mk && s && !l.some(x => x.name.toLowerCase() === s)) {
    h += html`
      <button class="row" data-a="pkn">
        <span class="av">${iconSvg('plus')}</span>
        <span class="t"><b>${T('Create', 'Buat')} “${esc(q.trim())}”</b></span>
      </button>
    `;
  }

  if (!s && picker.help && !picker.items.length) {
    h += html`
      <div class="empty">
        <b>${picker.help.title}</b>
        ${picker.help.text}
        <button class="btn" data-a="pkf">${picker.help.add}</button>
      </div>
    `;
  }

  /* While the list is still short, a row reminds you that you can add more */
  if (!s && picker.help && picker.items.length && picker.items.length <= 10) {
    h += html`
      <button class="row" data-a="pkf">
        <span class="av">${iconSvg('plus')}</span>
        <span class="t">
          <b>${picker.help.add}</b>
          <small>${T('Type its name in the search box', 'Ketik namanya di kotak pencarian')}</small>
        </span>
      </button>
    `;
  }

  if (!s) {
    const m = picker.items.filter(x => x.n).sort((a, b) => b.n - a.n).slice(0, 5);
    if (m.length && picker.items.length > 10) {
      h +=
        html`
          <div class="day">${T('Used most lately', 'Sering dipakai belakangan ini')}</div>
        `
          + m.map(x => row(x, 1)).join('');
    }
  }
  l.forEach(x => {
    const k = x.g || '';
    if (!s && k !== c) {
      c = k;
      h += `<div class="day">${esc(k)}</div>`;
    }
    h += row(x, !!s);
  });
  $('#pl').innerHTML = h || `<div class="empty">${T('No match.', 'Tidak ditemukan.')}</div>`;
}

const accountOptions = no => listItems('acc')
  .filter(a => a.id !== no)
  .map(a => ({
    id: a.id,
    name: a.name,
    icon: ACCOUNT_ICONS[a.kind],
    aid: a.id,
    sub: formatRupiah(accountBalance(a)),
  }));

const recentUse = k => {
  const f = addDays(today(), -60);
  const o = {};
  listItems('tx').forEach(t => {
    if (t.date >= f && t[k]) o[t[k]] = (o[t[k]] || 0) + 1;
  });
  return o;
};

const defaultCategory = p => p && itemName('cat', p.def) ? findItem('cat', p.def) : null;
const fitsDraftType = p => [draft.type, undefined].includes(defaultCategory(p)?.type || p.type);

function pickPayee() {
  const u = recentUse('pay');

  const l = listItems('pay')
    .filter(fitsDraftType)
    .map(p => ({
      id: p.id,
      name: p.name,
      n: u[p.id],
      sub: defaultCategory(p) ? defaultCategory(p).name : '',
      ...payeeLook(p),
      g: p.name[0].toUpperCase(),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const income = draft.type === 'in';
  openPicker(
    T('Payee', 'Merchant'),
    l,
    choosePayee,
    n => choosePayee(putItem('pay', { name: n, type: draft.type })),
    {
      title: income ? T('Who paid you?', 'Siapa yang bayar kamu?') : T('Who did you pay?', 'Kamu bayar ke siapa?'),
      text: income
        ? T(
            'Type a name in the box above to create it, like your office or a client.',
            'Ketik nama di kotak atas untuk membuatnya, misalnya kantor atau klien.',
          )
        : T(
            'Type a name in the box above to create it, like a shop, an app or a person.',
            'Ketik nama di kotak atas untuk membuatnya, misalnya toko, aplikasi atau orang.',
          ),
      add: T('New payee', 'Merchant baru'),
    },
  );
}

/* account used most in the last 10 records for this payee; a tie goes to the latest one */
function usualAccount(pay, type) {
  const n = {};

  const l = listItems('tx')
    .filter(t =>
      t.pay === pay
        && t.type === type
        && t.date <= today()
        && findItem('acc', t.acc)
        && !findItem('acc', t.acc).gone)
    .sort(newestFirst)
    .slice(0, 10);
  l.forEach(t => n[t.acc] = (n[t.acc] || 0) + 1);
  let best = '';
  l.forEach(t => {
    if (!best || n[t.acc] > n[best]) best = t.acc;
  });
  return best;
}

function choosePayee(id) {
  draft.pay = id;
  if (id) draft.kp = 1;
  draft.cat = '';
  draft.auto = 0;

  if (id) {
    const a = usualAccount(id, draft.type);
    const c = defaultCategory(findItem('pay', id));
    if (c) draft.cat = c.id;
    if (a && !draft.id && !draft.accSet) {
      draft.acc = a;
      draft.auto = 1;
    }
  }
  recordSheet();
  if (id && !draft.cat) pickCategory();
}

const pickCategory = () => {
  const u = recentUse('cat');

  openPicker(
    T('Category', 'Kategori'),
    categoryTree(
      listItems('cat').filter(c => c.type === draft.type),
      (a, b) => a.name.localeCompare(b.name),
    ).map(({ c, kid, last }) => ({
      id: c.id,
      name: c.name,
      dot: categoryLook(c).col,
      n: u[c.id],
      g: T('All categories', 'Semua kategori'),
      kid,
      last,
      in: parentOf(c)?.name,
    })),
    id => {
      draft.cat = id;
      recordSheet();
    },
    n => {
      draft.cat = putItem('cat', {
        name: n,
        icon: 'tag',
        grp: draft.type === 'in' ? 'Income' : 'Personal',
        type: draft.type,
      });
      recordSheet();
    },
    {
      title: T('What was it for?', 'Ini untuk apa?'),
      text: draft.type === 'in'
        ? T(
            'Type a category in the box above to create it, like Salary or Bonus.',
            'Ketik kategori di kotak atas untuk membuatnya, misalnya Gaji atau Bonus.',
          )
        : T(
            'Type a category in the box above to create it, like Food, Transport or Bills.',
            'Ketik kategori di kotak atas untuk membuatnya, misalnya Makan, Transport atau Tagihan.',
          ),
      add: T('New category', 'Kategori baru'),
    },
  );
};

/* ---------- Record sheet ---------- */
const evaluateAmount = s => (s.match(/[+-]?[\d\/]+/g) || []).reduce(
  (a, t) => {
    const p = t.replace(/^[+-]/, '').split('/');
    const v = p.slice(1).reduce((x, d) => +d ? x / +d : x, +p[0] || 0);
    return a + Math.round(t[0] === '-' ? -v : v);
  },
  0,
);

const draftIsComplete = () =>
  evaluateAmount(draft.x) > 0
    && draft.acc
    && (draft.type === 'move' ? draft.to && draft.to !== draft.acc : draft.cat);

function newRecord(ty = 'out') {
  if (!listItems('acc').length) {
    accountForm();
    return;
  }
  const l = listItems('tx').slice().sort((a, b) =>
    b.updated - a.updated || b.date.localeCompare(a.date))[0];
  const a =
    state.tab === 'acc' && state.cardsOpen && state.accountId
      ? state.accountId
      : l && itemName('acc', l.acc)
      ? l.acc
      : listItems('acc')[0].id;
  draft = { type: ty, x: '', pay: '', cat: '', acc: a, to: '', date: null, note: '' };
  recordSheet();
}

const amountHtml = () => html`
  <div class="big c-${draft.type}">
    ${
      !amountsHidden
        ? bigAmountHtml(evaluateAmount(draft.x))
        : draft.id && !draft.kp
        ? `<i>Rp</i>${HIDDEN_AMOUNT}`
        : `<i>Rp</i>${formatNumber(evaluateAmount(draft.x))}`
    }
  </div>
  <small>
    ${
      /\d[+\-\/]/.test(draft.x)
        ? draft.x
            .replace(/\d+/g, n => formatNumber(+n))
            .replace(/\+/g, ' + ')
            .replace(/-/g, ' − ')
            .replace(/\//g, ' / ')
        : ''
    }
  </small>
`;

function recordSheet() {
  const mv = draft.type === 'move';
  const day = draft.date || today();
  const lock =
    draft.pay && defaultCategory(findItem('pay', draft.pay)) && itemName('cat', draft.cat);

  const H = (a, l, id) => html`
    <button class="hf" data-a="${a}">
      <i class="ai none" aria-hidden="true">
        ${findItem('acc', id) ? iconSvg(ACCOUNT_ICONS[findItem('acc', id).kind]) : iconSvg('plus')}
      </i>
      <span>${l}</span>
      <b class="${id ? '' : 'ph'}">${esc(accountName(id) || T('Choose', 'Pilih'))}</b>
    </button>
  `;

  const DT = html`
    <button class="hf" data-a="edt">
      <i class="ai none" aria-hidden="true">${iconSvg('cale')}</i>
      <span>${T('Date', 'Tanggal')}</span>
      <b>${longDate(day)}</b>
    </button>
  `;
  const cb =
    draft.cat && itemName('cat', draft.cat)
      ? html`
          <em class="bdg" style="--c:${categoryLook(findItem('cat', draft.cat)).col}">
            ${esc(itemName('cat', draft.cat))}
          </em>
        `
      : '';

  const PR = html`
    <div class="pr">
      <button class="f pf" data-a="epy">
        <span>${T('Payee', 'Merchant')}</span>
        <b class="${draft.pay ? '' : 'ph'}">
          ${esc(itemName('pay', draft.pay) || T('Who was it?', 'Pilih merchant'))}
        </b>
        ${lock || !draft.pay ? cb : ''}
        ${iconSvg('r')}
      </button>
      ${
        draft.pay && !lock
          ? html`
              <button
                class="cbt"
                data-a="eca"
                aria-label="${T('Choose category', 'Pilih kategori')}">
                ${cb || `<em class="bdg">+ ${T('Category', 'Kategori')}</em>`}
              </button>
            `
          : ''
      }
    </div>
  `;
  const u = recentUse('pay');
  const top5 = listItems('pay')
    .filter(p => u[p.id] && defaultCategory(p) && fitsDraftType(p))
    .sort((a, b) => u[b.id] - u[a.id])
    .slice(0, 6);

  openSheet(
    mainSheet,
    draft.id ? T('Edit record', 'Edit transaksi') : T('New record', 'Transaksi baru'),
    html`
      <div class="ty-${draft.type}" style="padding:4px 20px 0;flex:none">
        <div class="seg">
          ${
            [['out', 'Expense'], ['in', 'Income'], ['move', 'Transfer']]
              .map(([k, n]) => html`
                <button data-a="ety" data-v="${k}" aria-pressed="${draft.type === k}">
                  ${tr(n)}
                </button>
              `)
              .join('')
          }
        </div>
      </div>
      <div class="amr">
        <div
          class="am"
          id="am"
          data-a="ekp"
          role="button"
          tabindex="0"
          aria-label="${T('Enter amount', 'Isi nominal')}">
          ${amountHtml()}
        </div>
        <button
          class="rpt"
          data-a="erep"
          aria-label="${T('Repeat', 'Ulangi')}: ${tr(REPEAT_NAMES[draft.rep] || 'Never')}"
          aria-pressed="${!!draft.rep}">
          ${iconSvg('rep')}
          ${tr(REPEAT_NAMES[draft.rep] || '')}
        </button>
      </div>
      <div class="db" style="padding-bottom:12px">
        ${
          mv
            ? html`
                <div class="two">
                  ${H('eac', T('From', 'Dari'), draft.acc)}
                  ${H('eto', T('To', 'Ke'), draft.to)}
                </div>
                <div class="two">${DT}<span></span></div>
                <label class="f">
                  <span>${T('Note', 'Catatan')}</span>
                  <input
                    id="enote"
                    value="${esc(draft.note)}"
                    placeholder="${T('Optional', 'Opsional')}"
                    maxlength="80"
                    autocomplete="off">
                </label>
              `
            : PR
                + (top5.length && !draft.pay
                  ? html`
                      <div
                        class="fl"
                        role="group"
                        aria-label="${T('Most used payees', 'Merchant favorit')}">
                        ${
                          top5.map(p => html`
                            <button class="ch" data-a="quick" data-v="${p.id}">
                              <span aria-hidden="true">${esc(payeeLook(p).em)}</span>
                              ${esc(p.name)}
                            </button>
                          `)
                            .join('')
                        }
                      </div>
                    `
                  : '')
                + html`
                  <div class="two">${H('eac', T('Account', 'Akun'), draft.acc)}${DT}</div>
                  <label class="f">
                    <span>${T('Note', 'Catatan')}</span>
                    <input
                      id="enote"
                      value="${esc(draft.note)}"
                      placeholder="${T('Optional', 'Opsional')}"
                      maxlength="80"
                      autocomplete="off">
                  </label>
                `
        }
      </div>
      <div class="sv${!draft.kp && (draft.id || evaluateAmount(draft.x) > 0) ? '' : ' off'}">
        ${
          draft.id
            ? html`
                <button
                  class="delic"
                  data-a="dtx"
                  aria-label="${T('Delete record', 'Hapus transaksi')}">
                  ${iconSvg('trash')}
                </button>
              `
            : ''
        }
        <button class="svb" data-a="save" ${draftIsComplete() ? '' : 'disabled'}>
          ${T('Save', 'Simpan')}
        </button>
      </div>
      <div class="kp ty-${draft.type}${draft.kp ? '' : ' off'}">
        ${
          [
            '+', '-', '/', 'c', '7', '8', '9', '4', '5', '6', 'go', '1', '2', '3', '000', '0',
            'del',
          ]
            .map(k =>
              k === 'go'
                ? html`
                    <button
                      class="go"
                      id="go"
                      data-a="save"
                      aria-label="${T('Save', 'Simpan')}" ${draftIsComplete() ? '' : 'disabled'}>
                      ${iconSvg('chk')}
                    </button>
                  `
                : html`
                    <button
                      class="${/^[+\-\/]$/.test(k) ? 'op' : k === 'c' ? 'clr' : ''}"
                      data-a="key"
                      data-v="${k}"
                      aria-label="${
                        {
                          del: 'Delete digit',
                          '+': 'Plus',
                          '-': 'Minus',
                          '/': 'Divide',
                          c: 'Clear',
                        }[k]
                          || k
                      }">
                      ${k === 'del' ? iconSvg('del') : k === '-' ? '−' : k === 'c' ? 'C' : k}
                    </button>
                  `)
            .join('')
        }
      </div>
    `,
    'tall',
  );
}

function confirmDeleteRecord() {
  const t = findItem('tx', draft.id);

  askFirst({
    title: T('Delete this record?', 'Hapus transaksi ini?'),
    text: `${upcomingName(t)}, ${formatRupiah(t.amt)}, ${upcomingDate(t.date)}.`
      + (t.rep ? T(' It also stops repeating.', ' Pengulangannya juga berhenti.') : ''),
    button: T('Delete', 'Hapus'),
    run: () => {
      rememberForUndo();
      removeItem('tx', t.id);
      finishChange(T('Record deleted', 'Transaksi dihapus'));
    },
  });
}

function toggleKeypad(v) {
  draft.kp = v;
  mainSheet.querySelector('.kp')?.classList.toggle('off', !v);
  if (amountsHidden && mainSheet.querySelector('#am')) {
    mainSheet.querySelector('#am').innerHTML = amountHtml();
  }
  const f = mainSheet.querySelector('.sv');
  if (f) {
    f.classList.toggle('off', !!v || !(draft.id || evaluateAmount(draft.x) > 0));
    f.querySelector('.svb').disabled = !draftIsComplete();
  }
}

function pressKey(k) {
  if (!draft.kp) toggleKeypad(1);
  let e = draft.x;

  if (k === 'c') {
    e = '';
  } else if (k === 'del') {
    e = e.slice(0, -1);
  } else if (k === '+' || k === '-' || k === '/') {
    if (!e) return;
    e = e.replace(/[+\-\/]$/, '') + k;
  } else {
    const l = e.match(/\d*$/)[0];
    if ((!l && k[0] === '0') || l.length + k.length > 12) return;
    e += k;
  }
  draft.x = e;
  $('#am').innerHTML = amountHtml();
  $('#go').disabled = !draftIsComplete();
}

function saveRecord() {
  if (!draft || !draftIsComplete()) return;
  const mv = draft.type === 'move';

  const o = {
    type: draft.type,
    amt: evaluateAmount(draft.x),
    acc: draft.acc,
    to: mv ? draft.to : '',
    cat: mv ? '' : draft.cat,
    pay: mv ? '' : draft.pay,
    date: draft.date || today(),
    note: draft.note.trim(),
  };
  if (draft.id) o.id = draft.id;
  const was = draft.id && findItem('tx', draft.id);
  const problem = balanceProblem(o, was);
  if (problem) {
    return tellUser({ title: balanceProblemTitle(problem), text: balanceProblemText(o, problem) });
  }
  rememberForUndo();
  const n =
    draft.id ? T('Changes saved', 'Perubahan tersimpan') : T('Record saved', 'Transaksi tersimpan');
  if (o.pay && !defaultCategory(findItem('pay', o.pay))) {
    putItem('pay', { id: o.pay, def: o.cat });
  }
  o.rep = draft.rep || '';
  if (o.date > today()) o.plan = 1; // checked again on the day, see runSchedule
  else if (was && was.plan) o.plan = 0;
  o.rd = o.rep ? (was && was.date === o.date && was.rd) || parseDate(o.date).getDate() : 0;
  putItem('tx', o);
  runSchedule();
  finishChange(n, !!was);
}
