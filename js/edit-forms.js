/* Forms for accounts, pockets, payees and categories, plus the date and repeat pickers. */

/* ---------- Form building blocks ---------- */
const textField = (id, l, v, x = '') => html`
  <label class="lb" for="${id}">${l}</label>
  <input class="inp" id="${id}" value="${esc(v)}" autocomplete="off" ${x}>
`;

const selectField = (id, l, o, v) => html`
  <label class="lb" for="${id}">${l}</label>
  <select class="inp" id="${id}">
    ${
      o.map(x => html`
        <option value="${esc(x)}" ${x === v ? 'selected' : ''}>${esc(tr(x))}</option>
      `)
        .join('')
    }
  </select>
`;

let formSubmit = null;

const openForm = (t, b, fn) => {
  formSubmit = fn;

  openSheet(
    topSheet,
    t,
    html`
      <div class="db">
        ${b}
        <p id="er" class="rd" role="alert" style="font-size:14px;min-height:20px;padding-top:8px"></p>
        <button class="btn" data-a="fm" style="margin-top:4px">${T('Save', 'Simpan')}</button>
    `
      + (fn.del
        ? fn.del.used
            ? html`
                <button class="btn q" disabled>${T('Delete', 'Hapus')}</button>
                <p class="lock">
                  ${T('Can’t delete: used by', 'Tidak bisa dihapus, masih dipakai di')} ${
                    fn.del.used
                  }. ${tr(DELETE_HELP[fn.del.k])}
                </p>
              `
            : `<button class="btn q" data-a="fd">${T('Delete', 'Hapus')}</button>`
        : '')
      + '</div>',
  );
};

/* The opening balance to save from the account form. What you owe on a credit card is stored as a minus.
   Pockets ask for the amount saved so far, so their opening balance is worked out from that. */
function typedStartBalance(a) {
  const amount = +$('#f3').value.replace(/\D/g, '') || 0;
  const kind = $('#f2').value;
  const shown = a ? (kind === 'Pocket' ? accountBalance(a) : a.open) : 0;
  if (a && kind === a.kind && amount === Math.abs(Math.round(shown))) return a.open; // not changed
  const signed = kind === 'Credit' || (shown < 0 && kind === a.kind) ? -amount : amount;
  return a && kind === 'Pocket' ? a.open + signed - shown : signed;
}

function accountForm(id, pk) {
  const a = id && findItem('acc', id);
  const P2 = pk || a?.kind === 'Pocket';
  const col = a ? accountColor(id) : ACCOUNT_GRADIENTS[listItems('acc').length % 10][0];

  const f = () => {
    const nme = $('#f1').value.trim();
    if (!nme) {
      return (
        P2
          ? T('Give the pocket a name.', 'Isi nama kantongnya dulu.')
          : T('Give the account a name.', 'Isi nama akunnya dulu.')
      );
    }
    const tg = P2 ? +$('#f4').value.replace(/\D/g, '') : 0;
    if (P2 && !tg) return T('Set a target amount.', 'Isi nominal targetnya.');
    rememberForUndo();
    putItem('acc', {
      ...(id ? { id } : {}),
      name: nme,
      kind: $('#f2').value,
      col: $('#fcol').value,
      ...(P2 ? { target: tg } : {}),
      open: typedStartBalance(a),
    });
    finishChange(P2 ? T('Pocket saved', 'Kantong tersimpan') : T('Account saved', 'Akun tersimpan'));
  };

  if (id) f.del = deleteHandler('acc', id);

  openForm(
    P2
      ? (id ? T('Edit pocket', 'Edit kantong') : T('New pocket', 'Kantong baru'))
      : id
      ? T('Edit account', 'Edit akun')
      : T('New account', 'Akun baru'),
    html`
      <div class="al prv" id="apv" style="${gradientVars(col)}" aria-hidden="true">
        <span class="av" id="ape"></span>
        <span class="t"><b id="apn"></b><small id="apk"></small></span>
      </div>
    `
      + textField('f1', T('Name', 'Nama'), a ? a.name : '')
      + (P2
        ? html`
            <input type="hidden" id="f2" value="Pocket">
            <label class="lb" for="f4">${T('Target', 'Target')}</label>
            <div class="bl">
              <span aria-hidden="true">Rp</span>
              <input
                id="f4"
                value="${a && a.target ? formatNumber(a.target) : ''}"
                inputmode="numeric"
                pattern="[0-9.]*"
                autocomplete="off"
                placeholder="0">
            </div>
          `
        : selectField(
            'f2',
            T('Type', 'Jenis'),
            Object.keys(ACCOUNT_ICONS).filter(k => k !== 'Pocket'),
            a && a.kind,
          ))
      + html`
        <label class="lb" for="f3">
          ${P2 ? T('Saved so far', 'Sudah terkumpul') : T('Start balance', 'Saldo awal')}
        </label>
        <div class="bl">
          <span aria-hidden="true">Rp</span>
          <input
            id="f3"
            value="${a && (P2 ? accountBalance(a) : a.open) ? formatNumber(P2 ? accountBalance(a) : a.open) : ''}"
            inputmode="numeric"
            pattern="[0-9.]*"
            autocomplete="off"
            placeholder="0">
        </div>
      `
      + (P2
        ? html`
            <p class="hint">
              ${
                T(
                  'If this money already sits in another account, leave 0 and use Transfer, so it isn’t counted twice.',
                  'Kalau uangnya sudah ada di akun lain, isi 0 lalu pakai Transfer, supaya tidak terhitung dua kali.',
                )
              }
            </p>
          `
        : `<p class="hint" id="balanceNow" data-id="${id || ''}"></p>`)
      + html`
        <span class="lb">${T('Card color', 'Warna kartu')}</span>
        <input type="hidden" id="fcol" value="${col}">
        <div class="sws" role="group" aria-label="${T('Card color', 'Warna kartu')}">
          <label class="swb any" title="${T('Any colour', 'Warna bebas')}">
            <input
              type="color"
              id="acx"
              value="${col}"
              aria-label="${T('Pick any colour', 'Pilih warna bebas')}">
          </label>
          ${
            ACCOUNT_GRADIENTS
              .map((p, i) => html`
                <button
                  class="swb grd"
                  data-a="acl"
                  data-v="${p[0]}"
                  style="--a:${p[0]};--b:${p[1]}"
                  aria-label="${T('Colour', 'Warna')} ${i + 1}"></button>
              `)
              .join('')
          }
        </div>
      `,
    f,
  );
  previewAccount();
}

function previewAccount() {
  const p = $('#apv');
  if (!p) return;
  const c = $('#fcol').value;
  p.setAttribute('style', gradientVars(c));
  $('#ape').textContent = ACCOUNT_EMOJI[$('#f2').value];
  $('#apn').textContent = $('#f1').value.trim() || T('Account name', 'Nama akun');
  $('#apk').textContent = tr($('#f2').value);
  previewBalance();
  topSheet
    .querySelectorAll('.swb.grd')
    .forEach(b => b.setAttribute('aria-pressed', b.dataset.v === c));
}

/* Under the start balance: what the account holds today with its records added. */
function previewBalance() {
  const el = $('#balanceNow');
  if (!el) return;
  const a = el.dataset.id && findItem('acc', el.dataset.id);
  el.textContent = a
    ? T('Balance today: ', 'Saldo hari ini: ')
      + formatRupiah(accountBalance({ ...a, open: typedStartBalance(a) }))
    : T(
        'What the account held before your first record here.',
        'Isi akun ini sebelum transaksi pertamamu di sini.',
      );
}

/* The icon field holds one character: what you type replaces what was there. */
['input', 'compositionend', 'focusout'].forEach(n => document.addEventListener(n, e => {
  const t = e.target;
  if (t.id !== 'fem' || !t.value) return;
  const before = t.value.slice(0, t.selectionStart || t.value.length);
  const g =
    window.Intl && Intl.Segmenter
      ? [...new Intl.Segmenter().segment(before)].map(x => x.segment)
      : [...before];
  const last = g[g.length - 1];
  if (t.value !== last) t.value = last;
}));

document.addEventListener('focusin', e => {
  if (e.target.id === 'fem') e.target.select();
});

document.addEventListener('input', e => {
  const t = e.target;
  if (t.id !== 'f3' && t.id !== 'f4') return;
  const d = t.value.replace(/\D/g, '').slice(0, 13);
  t.value = d ? formatNumber(+d) : '';
});

/* the icon tile wears the picked colour, like the record list */
['input', 'change'].forEach(n => document.addEventListener(n, e => {
  if (e.target.id === 'fcol') $('#fem')?.style.setProperty('--c', e.target.value);
}));

document.addEventListener('input', e => {
  if (e.target.id === 'acx') $('#fcol').value = e.target.value;
  if (topSheet.open && $('#apv')) previewAccount();
});

function saveSubcategory() {
  const i = $('#kin');
  const p = findItem('cat', state.addingUnder);
  if (!i || !p) return;
  const n = i.value.trim();
  if (!n) {
    i.focus();
    return;
  }
  if (listItems('cat').some(o => o.type === p.type && o.name.toLowerCase() === n.toLowerCase())) {
    toast(T(`${n} already exists.`, `${n} sudah ada.`));
    i.focus();
    return;
  }
  rememberForUndo();

  putItem('cat', {
    name: n,
    type: p.type,
    par: p.id,
    grp: p.grp || 'Personal',
    icon: 'tag',
    col: categoryLook(p).col,
    em: '',
  });
  state.addingUnder = '';
  finishChange(n + T(' added', ' ditambahkan'));
}

document.addEventListener('keydown', e => {
  if (e.target.id !== 'kin') return;
  if (e.key === 'Enter' && !e.isComposing) {
    e.preventDefault();
    saveSubcategory();
  }
  if (e.key === 'Escape') ACTIONS.kin(state.addingUnder);
});

function saveNamedItem(k, id, x) {
  const n = $('#f1').value.trim();
  if (!n) return T('Enter a name.', 'Isi namanya dulu.');
  const same = listItems(k).find(o =>
    o.id !== id && o.name.toLowerCase() === n.toLowerCase() && (k === 'pay' || o.type === x.type));
  rememberForUndo();

  if (same) {
    if (!id) return T(`${n} already exists.`, `${n} sudah ada.`);
    listItems('tx').filter(t => t[k] === id).forEach(t => putItem('tx', { ...t, [k]: same.id }));

    if (k === 'cat') {
      listItems('pay').filter(p => p.def === id).forEach(p => putItem('pay', {
        id: p.id,
        def: same.id,
      }));
      const up = parentOf(same);
      const to = up && up.id !== id ? up.id : same.id;
      if (up && up.id === id) putItem('cat', { id: same.id, par: '' });
      const { bud } = findItem('cat', id);
      if (bud && !same.bud) putItem('cat', { id: same.id, bud });
      listItems('cat')
        .filter(x => x.par === id && x.id !== same.id)
        .forEach(x => putItem('cat', { id: x.id, par: to }));
    }
    removeItem(k, id);
    return finishChange(T(`Merged into ${same.name}`, `Digabung ke ${same.name}`));
  }
  putItem(k, { ...(id ? { id } : {}), name: n, ...x });
  finishChange(T('Saved', 'Tersimpan'));
}

const usageText = (k, id) => {
  const n = listItems('tx').filter(t => k === 'acc' ? t.acc === id || t.to === id : t[k] === id).length;
  const p = k === 'cat' ? listItems('pay').filter(x => x.def === id).length : 0;
  const w = (v, t, i) => v ? `${v} ${T(t + (v > 1 ? 's' : ''), i)}` : '';
  const c = k === 'cat' ? childrenOf(id).length : 0;
  return [
    w(n, 'record', 'catatan'),
    w(p, 'payee', 'penerima'),
    c ? `${c} ${T('subcategor' + (c > 1 ? 'ies' : 'y'), 'subkategori')}` : '',
  ]
    .filter(Boolean)
    .join(T(' and ', ' dan '));
};

const deleteHandler = (k, id) => {
  const u = usageText(k, id);

  const f = () => {
    if (usageText(k, id)) return;

    const o = findItem(k, id);

    askFirst({
      title: T(`Delete ${o.name}?`, `Hapus ${o.name}?`),
      text:
        k === 'acc'
          ? T('Its balance won’t count in your net worth anymore.', 'Saldonya tidak dihitung lagi di total saldo.')
          : T('No records use it, so they all stay the same.', 'Tidak ada transaksi yang memakainya, jadi semuanya tetap sama.')
            + (o.bud ? T(' Its budget is deleted too.', ' Budget-nya ikut dihapus.') : ''),
      button: T('Delete', 'Hapus'),
      run: () => {
        rememberForUndo();
        removeItem(k, id);
        if (k === 'acc') {
          state.accountId = '';
          state.cardsOpen = false;
        }
        finishChange(o.name + T(' deleted', ' dihapus'));
      },
    });
  };

  f.used = u;
  f.k = k;
  return f;
};

const DELETE_HELP = {
  acc: 'Move or delete those records first.',
  cat: 'Move those to another category first, or rename this one to match another to merge them.',
  pay: 'Edit those records first, or rename this payee to match another to merge them.',
};

const firstEmoji = v => {
  v = v.trim();
  return (
    v
      ? window.Intl && Intl.Segmenter
          ? [...new Intl.Segmenter().segment(v)][0].segment
          : [...v].slice(0, 2).join('')
      : ''
  );
};

const lookFields = (o, base, l, n) =>
  l === 'Category'
    ? html`
        <div class="r3 noi">
          <label>
            <span class="lb">
              ${T(l + ' name', 'Nama ' + (l === 'Payee' ? 'merchant' : 'kategori'))}
            </span>
            <input
              class="inp"
              id="f1"
              value="${esc(n)}"
              placeholder="${T('e.g., Subscriptions', 'contoh: Langganan')}"
              autocomplete="off">
          </label>
          <label>
            <span class="lb">${T('Color', 'Warna')}</span>
            <input
              type="color"
              class="inp coli"
              id="fcol"
              value="${o && o.col || base.col}"
              data-def="${base.col}">
          </label>
        </div>
      `
    : html`
        <div class="r3">
          <label>
            <span class="lb">${T('Icon', 'Ikon')}</span>
            <input
              class="inp emi"
              style="--c:${o && o.col || base.col}"
              id="fem"
              value="${esc(o && o.em || base.em)}"
              data-def="${esc(base.em)}"
              autocomplete="off"
              aria-label="${T('Icon, type an emoji', 'Ikon, ketik emoji')}">
          </label>
          <label>
            <span class="lb">
              ${T(l + ' name', 'Nama ' + (l === 'Payee' ? 'merchant' : 'kategori'))}
            </span>
            <input
              class="inp"
              id="f1"
              value="${esc(n)}"
              placeholder="${
                l === 'Payee'
                  ? T('e.g., Alfamart', 'contoh: Alfamart')
                  : T('e.g., Subscriptions', 'contoh: Langganan')
              }"
              autocomplete="off">
          </label>
          <label>
            <span class="lb">${T('Color', 'Warna')}</span>
            <input
              type="color"
              class="inp coli"
              id="fcol"
              value="${o && o.col || base.col}"
              data-def="${base.col}">
          </label>
        </div>
      `;

const pickedLook = () => {
  const e = $('#fem');
  const c = $('#fcol');
  const o = { col: c.value === c.dataset.def ? '' : c.value };
  if (e) {
    const v = firstEmoji(e.value);
    o.em = v === e.dataset.def ? '' : v;
  }
  return o;
};

let datePicker = null;

/* "shortcuts" adds buttons for the last few days, which pick the date right away. */
function openDatePicker(v, cb, max, shortcuts) {
  v = v || today();
  const [y, m, d] = v.split('-').map(Number);
  const now = +today().slice(0, 4);
  const y0 = Math.min(y, now - 10);
  const y1 = max ? +max.slice(0, 4) : Math.max(y, now + 10);
  datePicker = { cb, max, y0 };

  const col = (id, l, a) => html`
    <div class="wc" id="w${id}" role="listbox" aria-label="${l}" tabindex="0">
      ${a.map((t, i) => `<div role="option" data-a="whl" data-v="${i}">${t}</div>`).join('')}
    </div>
  `;

  openSheet(topSheet, T('Choose date', 'Pilih tanggal'), html`
    <div class="whs" tabindex="-1" autofocus>
      ${
        shortcuts
          ? html`
              <div class="quick-dates">
                ${
                  [
                    [addDays(today(), -2), T('2 days ago', '2 hari lalu')],
                    [addDays(today(), -1), T('Yesterday', 'Kemarin')],
                    [today(), T('Today', 'Hari ini')],
                  ]
                    .map(([date, name]) => html`
                      <button class="ch" data-a="quickDate" data-v="${date}" aria-pressed="${date === v}">
                        ${name}
                      </button>
                    `)
                    .join('')
                }
              </div>
            `
          : ''
      }
      <div class="wh">
        ${col('d', T('Day', 'Tanggal'), [...Array(31)].map((_, i) => i + 1))}
        ${col('m', T('Month', 'Bulan'), monthNames)}
        ${col('y', T('Year', 'Tahun'), [...Array(y1 - y0 + 1)].map((_, i) => y0 + i))}
      </div>
      <button class="svb" data-a="dpd">${T('Done', 'Selesai')}</button>
    </div>
  `);

  [['wd', d - 1], ['wm', m - 1], ['wy', y - y0]].forEach(([id, i]) => {
    const c = $('#' + id);
    c.scrollTop = i * 44;
    c.addEventListener('scroll', updateWheels, { passive: true });
  });
  updateWheels();
}

const wheelIndex = id => {
  const c = $('#' + id);
  return Math.max(
    0,
    Math.min(
      c.children.length - [...c.children].filter(x => x.hidden).length - 1,
      Math.round(c.scrollTop / 44),
    ),
  );
};

function updateWheels() {
  const y = datePicker.y0 + wheelIndex('wy');
  const m = wheelIndex('wm');
  const n = new Date(y, m + 1, 0).getDate();
  const dc = $('#wd');
  [...dc.children].forEach((x, i) => x.hidden = i >= n);
  ['wd', 'wm', 'wy'].forEach(id => {
    const c = $('#' + id);
    const k = wheelIndex(id);
    [...c.children].forEach((x, i) => x.setAttribute('aria-selected', i === k));
  });
  const date = toDateString(new Date(y, m, wheelIndex('wd') + 1));
  topSheet
    .querySelectorAll('.quick-dates button')
    .forEach(b => b.setAttribute('aria-pressed', b.dataset.v === date));
}

function repeatSheet() {
  openSheet(
    topSheet,
    T('Repeat', 'Ulangi'),
    html`
      <div class="db reps">
        ${
          [['', 'Never'], ...Object.entries(REPEAT_NAMES)]
            .map(([k, n]) => html`
              <button
                class="row"
                data-a="srep"
                data-v="${k}"
                aria-pressed="${(draft.rep || '') === k}">
                <span class="t"><b>${tr(n)}</b></span>
                ${(draft.rep || '') === k ? `<span class="tick">${iconSvg('chk')}</span>` : ''}
              </button>
            `)
            .join('')
        }
      </div>
    `,
    'tall',
  );
  topSheet.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' });
}

/* Is this payee for expense or income? Its records decide, then its category, then what was picked
   when it was made. '' when nothing tells. */
function payeeType(p) {
  let balance = 0;
  listItems('tx').forEach(t => {
    if (t.pay === p.id) balance += t.type === 'in' ? 1 : t.type === 'out' ? -1 : 0;
  });
  if (balance) return balance > 0 ? 'in' : 'out';
  return defaultCategory(p)?.type || p.type || '';
}

/* Every payee has a category. The first line only asks for it, and goes away once there is one. */
function payeeCategoryOptions(type, chosen) {
  const categories = listItems('cat').filter(c => c.type === type);
  const hint = !type
    ? T('Choose expense or income first', 'Pilih jenisnya dulu')
    : categories.length
    ? T('Choose a category', 'Pilih kategori')
    : T('No categories yet', 'Belum ada kategori');

  return (categories.some(c => c.id === chosen) ? '' : `<option value="">${hint}</option>`)
    + categoryTree(categories, (a, b) => a.name.localeCompare(b.name))
      .map(({ c, kid }) => html`
        <option value="${c.id}" ${chosen === c.id ? 'selected' : ''}>
          ${kid ? '└ ' : ''}
          ${esc(c.name)}
        </option>
      `)
      .join('');
}

/* A new payee starts with expense or income. After that it stays fixed, so old records still match. */
function payeeForm(id, n) {
  const p = id && findItem('pay', id);
  const type = p ? payeeType(p) || 'out' : ''; // chosen once, when the payee is made

  const f = () => {
    const picked = $('[name=payType]:checked')?.value;
    const name = $('#f1').value.trim();
    if (name && !picked) return T('Choose expense or income.', 'Pilih pengeluaran atau pemasukan.');

    const same = listItems('pay').find(o =>
      o.id !== id && o.name.toLowerCase() === name.toLowerCase());
    if (id && same && ![picked, ''].includes(payeeType(same))) {
      return picked === 'in'
        ? T(`${same.name} is already used for expense.`, `${same.name} sudah dipakai untuk pengeluaran.`)
        : T(`${same.name} is already used for income.`, `${same.name} sudah dipakai untuk pemasukan.`);
    }
    if (name && !same && !$('#f2').value) {
      return listItems('cat').some(c => c.type === picked)
        ? T('Choose a category.', 'Pilih kategorinya dulu.')
        : T('Add a category first, in Settings > Categories.', 'Buat kategori dulu di Pengaturan > Kategori.');
    }
    return saveNamedItem('pay', id, { type: picked, def: $('#f2').value, ...pickedLook() });
  };
  if (id) f.del = deleteHandler('pay', id);

  openForm(
    id ? T('Edit payee', 'Edit merchant') : T('New payee', 'Merchant baru'),
    lookFields(p, categoryLook(defaultCategory(p)), 'Payee', p ? p.name : n || '')
      + html`
        <fieldset class="pay-type" ${p ? 'disabled' : ''}>
          <legend class="lb">${T('Used for', 'Dipakai untuk')}</legend>
          ${
            [['out', 'Expense'], ['in', 'Income']]
              .map(([v, label]) => html`
                <label>
                  <input type="radio" name="payType" value="${v}" ${type === v ? 'checked' : ''}>
                  ${tr(label)}
                </label>
              `)
              .join('')
          }
        </fieldset>
        <label class="lb" for="f2">${T('Category', 'Kategori')}</label>
        <select class="inp" id="f2" ${type ? '' : 'disabled'}>
          ${payeeCategoryOptions(type, p?.def)}
        </select>
      `,
    f,
  );
}

document.addEventListener('change', e => {
  if (e.target.name !== 'payType') return;
  $('#f2').disabled = false;
  $('#f2').innerHTML = payeeCategoryOptions(e.target.value);
  $('#er').textContent = '';
});

function categoryForm(id, n, par) {
  const c = id && findItem('cat', id);
  const ty = c ? c.type : par ? findItem('cat', par).type : state.subpage === 'in' ? 'in' : 'out';
  const has = c ? childrenOf(c.id).length : 0;
  const tops = t => listItems('cat')
    .filter(x => x.type === t && !parentOf(x) && x.id !== id)
    .sort((a, b) => a.name.localeCompare(b.name));
  const cur = c ? parentOf(c)?.id : par;

  const opts = t => tops(t)
    .map(x => html`
      <option value="${x.id}" ${cur === x.id ? 'selected' : ''}>${esc(x.name)}</option>
    `)
    .join('');

  const box =
    has
      ? html`
          <p class="lock">
            ${
              T(
                `Has ${has} subcategor${has === 1 ? 'y' : 'ies'}, so it stays at the top level.`,
                `Punya ${has} subkategori, jadi tetap di level utama.`,
              )
            }
          </p>
        `
      : html`
          <label class="lb" for="f4">${T('Parent category', 'Kategori induk')}</label>
          <select class="inp" id="f4">
            <option value="">${T('None, top level', 'Tidak ada (kategori utama)')}</option>
            ${opts(ty)}
          </select>
        `;

  const more =
    c && !parentOf(c)
      ? html`
          <button class="lk addsub" data-a="ksub" data-v="${c.id}">
            ${iconSvg('plus')}
            ${T('Add subcategory', 'Tambah subkategori')}
          </button>
        `
      : '';

  const f = () => {
    const up = $('#f4') ? findItem('cat', $('#f4').value) : null;
    return saveNamedItem('cat', id, {
      par: up ? up.id : '',
      type: ty,
      grp: c ? c.grp : 'Personal',
      icon: c ? c.icon : 'tag',
      ...pickedLook(),
    });
  };

  if (id) f.del = deleteHandler('cat', id);

  openForm(
    id
      ? T('Edit category', 'Edit kategori')
      : ty === 'in'
      ? T('New income category', 'Kategori pemasukan baru')
      : T('New expense category', 'Kategori pengeluaran baru'),
    (b => lookFields(c, b, 'Category', c ? c.name : n || ''))(
      c
        ? categoryLook({ ...c, em: '', col: '' })
        : { em: '🏷️', col: CATEGORY_COLORS[db.cat.length % 10] },
    )
      + box
      + more,
    f,
  );
}
