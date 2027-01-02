/* Start here: page rendering, navigation, and what each button does. */

fillDefaultCategories();
if (runSchedule()) saveDb();

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && runSchedule()) {
    saveDb();
    render();
  }
});

const TAB_PAGES = { dash: insightsPage, rec: recordsPage, acc: accountsPage, set: settingsPage };
const appEl = $('#app');

const renderNav = () =>
  $('#n1').innerHTML = [
    ['rec', 'list', 'Records'],
    ['acc', 'wallet', 'Accounts'],
    0,
    ['dash', 'pie', 'Insights'],
    ['set', 'more', 'Settings'],
  ]
    .map(x =>
      x
        ? html`
            <button data-a="tab" data-v="${x[0]}">
              ${iconSvg(x[1])}
              ${iconSvg(x[1] + '_f', 'fi')}
              <span>${tr(x[2])}</span>
            </button>
          `
        : html`
            <button class="add" data-a="add" aria-label="${T('Add record', 'Tambah transaksi')}">
              ${iconSvg('plus')}
              <span>${T('Add record', 'Tambah transaksi')}</span>
            </button>
          `)
    .join('');

renderNav();

function render() {
  appEl.innerHTML = TAB_PAGES[state.tab]();
  document
    .querySelectorAll('nav [data-a=tab]')
    .forEach(b =>
      b.dataset.v === state.tab
        ? b.setAttribute('aria-current', 'page')
        : b.removeAttribute('aria-current'));
  if (state.tab === 'dash') drawPlot();
  if (state.tab === 'acc') setupCarousel();
  measureHeader();
}

function measureHeader() {
  const f = $('.fix');
  document.documentElement.style.setProperty(
    '--fh',
    (f && getComputedStyle(f).position === 'sticky' ? f.offsetHeight : 0) + 'px',
  );
}

const resizeWatcher = new ResizeObserver(() => {
  measureHeader();
  state.tab === 'dash' && drawPlot();
});

resizeWatcher.observe(appEl);
appEl.addEventListener('pointermove', e => e.target.closest('#plot') && scrubPlot(e));
appEl.addEventListener('pointerdown', e => e.target.closest('#plot') && scrubPlot(e));

appEl.addEventListener('pointerout', e => {
  if (e.target.closest('#plot') && !e.relatedTarget?.closest?.('#plot')) resetPlot();
});

appEl.addEventListener('pointerdown', e => {
  const bar = e.target.closest('.az');
  if (!bar || e.button) return;
  bar.setPointerCapture(e.pointerId);
  slideLetters(e);
});

appEl.addEventListener('pointermove', e => {
  if (e.target.matches('.az') && e.target.hasPointerCapture(e.pointerId)) slideLetters(e);
});

function timeframeSheet() {
  const o = [
    ['week', T('Week', 'Minggu')],
    ['month', T('Month', 'Bulan')],
    ['quarter', T('Quarter', 'Kuartal')],
    ['year', T('Year', 'Tahun')],
    ['all', T('All time', 'Semua waktu')],
  ];

  openSheet(mainSheet, T('Timeframe', 'Rentang waktu'), html`
    <div class="db">
      <div class="opt">
        ${
          o.map(([k, n]) => {
            const r = currentRange(k, today());
            return html`
              <button data-a="tfk" data-v="${k}" aria-pressed="${state.timeframe === k}">
                <b>${n}</b>
                <small>
                  ${
                    k === 'all'
                      ? T('Since ', 'Sejak ') + shortDate(r.a) + ' ' + r.a.slice(0, 4)
                      : r.l
                  }
                </small>
              </button>
            `;
          })
            .join('')
        }
        <button data-a="last30" aria-pressed="false">
          <b>${T('Last 30 days', '30 hari terakhir')}</b>
          <small>${shortDate(addDays(today(), -29))} – ${shortDate(today())}</small>
        </button>
      </div>
      <h2 style="margin-top:26px;font-size:17px">${T('Custom range', 'Pilih tanggal sendiri')}</h2>
      <div class="two">
        ${
          [
            [
              'cf',
              T('From', 'Dari'),
              state.timeframe === 'custom' ? state.customFrom : currentRange().a,
            ],
            [
              'ct',
              T('To', 'Sampai'),
              state.timeframe === 'custom' ? state.customTo : currentRange().b,
            ],
          ]
            .map(([k, l, d]) => html`
              <div>
                <span class="lb">${l}</span>
                <input type="hidden" id="${k}" value="${d}">
                <button
                  class="inp dbt"
                  data-a="rd"
                  data-v="${k}"
                  aria-label="${T(l + ' date', 'Tanggal ' + l.toLowerCase())}">
                  ${iconSvg('cale')}
                  <span id="${k}b">${shortDate(d)} ${d.slice(0, 4)}</span>
                </button>
              </div>
            `)
            .join('')
        }
      </div>
      <p id="er" class="rd" role="alert" style="font-size:14px"></p>
      <button class="btn" data-a="cus">${T('Show this range', 'Tampilkan')}</button>
    </div>
  `);
}

const showError = m => {
  if (m) $('#er').textContent = m;
};

const applyTimeframe = () => {
  state.listLimit = FEED_STEP;
  mainSheet.open && mainSheet.close();
  render();
};

/* "then" runs afterwards. */
const replaceAllData = (title, makeData, message, then) => askFirst({
  title,
  text: listItems('tx').length && !ownRecords().length
    ? T(
        'The dummy records will be replaced, along with any accounts, payees or categories you added or changed.',
        'Data contoh akan diganti, termasuk akun, merchant, atau kategori yang sudah kamu tambah atau ubah.',
      )
    : listItems('tx').length
    ? T(
        `This replaces everything here, including your ${formatNumber(listItems('tx').length)} records. Back up first if you want to keep them.`,
        `Semua data di sini akan diganti, termasuk ${formatNumber(listItems('tx').length)} transaksi. Backup dulu kalau masih mau disimpan.`,
      )
    : T(
        'This replaces the accounts, payees and categories here.',
        'Akun, merchant, dan kategori di sini akan diganti.',
      ),
  button: T('Replace', 'Ganti'),
  run: () => {
    rememberForUndo();
    db = makeData();
    fillDefaultCategories();
    state.accountId = '';
    finishChange(message);
    then?.();
  },
});

/* What each button does. A button with data-a="tab" data-v="rec" calls ACTIONS.tab('rec', button). */
const ACTIONS = {
  theme: v => {
    themeChoice = v;
    try {
      localStorage.setItem('saku-theme', v);
    } catch (e) {}
    applyTheme();
    render();
  },
  lang: v => {
    isIndonesian = v === 'id';
    try {
      localStorage.setItem('saku-lang', v);
    } catch (e) {}
    loadDateNames();
    document.getElementById('warn')?.remove();
    renderNav();
    render();
  },
  tab: v => {
    state.tab = v;
    state.subpage = '';
    state.addingUnder = '';
    state.cardsOpen = false;
    state.accountId = '';
    state.chart = '';
    state.insightsTab = 'report';
    state.budgetMonth = '';
    state.listLimit = FEED_STEP;
    render();
    scrollTo(0, 0);
  },
  accs: () => {
    state.cardsOpen = false;
    state.accountId = '';
    render();
    scrollTo(0, 0);
  },
  card: v => {
    if (!state.cardsOpen) {
      state.accountId = v;
      state.cardsOpen = true;
      state.listLimit = FEED_STEP;
      render();
      scrollTo(0, 0);
      return;
    }
    const c = $('#car');
    const k = [...c.children];
    const i = k.findIndex(x => x.dataset.id === v);
    if (c.scrollWidth > c.clientWidth + 2) {
      c.scrollTo({
        left: k[i].offsetLeft - k[0].offsetLeft,
        behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth',
      });
    }
    selectCard(v);
  },
  sub: v => {
    state.subpage = v;
    if (state.contactStatus === 'ok') state.contactStatus = ''; // show a fresh form next time
    state.managerSearch = '';
    state.addingUnder = '';
    // only payees can be sorted by category
    if (v === 'out' && state.managerSort === 'cat') state.managerSort = 'az';
    render();
    scrollTo(0, 0);
  },
  exp: backUpEverything,
  backupLater: remindLater,
  damagedOptions: damagedSheet,
  damagedSave: saveDamagedCopies,
  damagedRemove: confirmRemoveDamaged,
  imp: restoreSheet,
  rst: restoreBackup,
  step: v => {
    state.anchorDate = shiftPeriod(+v);
    if (state.anchorDate > latestDate()) state.anchorDate = latestDate();
    applyTimeframe();
  },
  tf: timeframeSheet,
  tfk: v => {
    state.timeframe = v;
    state.anchorDate = today();
    applyTimeframe();
  },
  last30: () => {
    state.timeframe = 'custom';
    state.customFrom = addDays(today(), -29);
    state.customTo = today();
    applyTimeframe();
  },
  cus: () => {
    const a = $('#cf').value;
    const b = $('#ct').value;
    if (!a || !b || a > b) {
      return showError(
        T(
          'Pick a start date that comes before the end date.',
          'Tanggal mulai harus sebelum tanggal akhir.',
        ),
      );
    }
    state.timeframe = 'custom';
    state.customFrom = a;
    state.customTo = b;
    applyTimeframe();
  },
  hide: () => {
    amountsHidden = !amountsHidden;
    try {
      localStorage.setItem('saku-hide', amountsHidden ? '1' : '0');
    } catch (e) {}
    document.body.classList.toggle('hide', amountsHidden);
    render();
  },
  det: v => {
    if (v) state.savedScroll = scrollY;
    state.chart = v;
    render();
    scrollTo(0, v ? 0 : state.savedScroll);
  },
  type: v => {
    state.typeFilter = v;
    state.listLimit = FEED_STEP;
    render();
    scrollTo(0, 0);
  },
  clr: v => {
    const i = $('#' + v);
    i.value = '';
    i.dispatchEvent(new Event('input', { bubbles: true }));
    i.focus();
  },
  bm: v => {
    state.breakdownBy = v;
    render();
  },
  bs: v => {
    state.managerSort = v;
    render();
  },
  jump: jumpToLetter,
  new: (v, b) => (state.subpage === 'pay' ? payeeForm : categoryForm)(
    '',
    b.dataset.n ? state.managerSearch.trim() : '',
  ),
  ent: (v, b) => v && detailSheet(b.dataset.k, v),
  ePay: v => payeeForm(v),
  eCat: v => categoryForm(v),
  ksub: v => {
    document.querySelectorAll('dialog[open]').forEach(d => d.close());
    state.addingUnder = '';
    state.managerSearch = '';
    ACTIONS.kin(v);
  },
  kin: v => {
    state.addingUnder = state.addingUnder === v ? '' : v;
    $('#lst').innerHTML = managerListHtml();
    const i = $('#kin');
    if (i) {
      i.focus({ preventScroll: true });
      i.scrollIntoView({ block: 'center' });
    }
  },
  kok: () => saveSubcategory(),
  eAcc: v => accountForm(v),
  epk: () => accountForm('', true),
  mga: manageAccountsSheet,
  fm: () => showError(formSubmit()),
  fd: () => formSubmit.del(),
  tx: v => {
    const t = findItem('tx', v);
    draft = { ...t, x: String(t.amt), note: t.note || '' };
    recordSheet();
  },
  insightsTab: v => {
    state.insightsTab = v;
    render();
    scrollTo(0, 0);
  },
  budget: budgetForm,
  budgetStep: v => stepBudgetMonth(+v),
  stoppedList: () => {
    ACTIONS.tab('dash');
    ACTIONS.insightsTab('upcoming');
  },
  stopped: stoppedSheet,
  stoppedAdd: addStopped,
  stoppedRemove: dropStopped,
  upcoming: upcomingSheet,
  upcomingStop: stopUpcoming,
  add: v => newRecord(v || 'out'),
  ety: v => {
    draft.type = v;
    if (draft.pay && v !== 'move' && !fitsDraftType(findItem('pay', draft.pay))) {
      draft.pay = '';
      draft.cat = '';
    }
    if (v !== 'move' && (!findItem('cat', draft.cat) || findItem('cat', draft.cat).type !== v)) {
      draft.cat = '';
    }
    draft.auto = 0;
    recordSheet();
  },
  epy: togglePayees,
  payPick: id => id === draft.pay ? togglePayees() : choosePayee(id),
  payNew: () => choosePayee(putItem('pay', { name: $('#payq').value.trim(), type: draft.type })),
  payFocus: () => $('#payq').focus(),
  eca: pickCategory,
  eac: () => openPicker(
    draft.type === 'move' ? T('From', 'Dari') : T('Account', 'Akun'),
    accountOptions(draft.type === 'move' ? draft.to : ''),
    id => {
      draft.acc = id;
      draft.accSet = 1;
      recordSheet();
    },
  ),
  eto: () => openPicker(T('To', 'Ke'), accountOptions(draft.acc), id => {
    draft.to = id;
    recordSheet();
  }),
  key: pressKey,
  save: saveRecord,
  edt: () => openDatePicker(draft.date || today(), d => {
    draft.date = d;
    recordSheet();
  }, '', true),
  quickDate: date => {
    topSheet.close();
    datePicker.cb(date);
  },
  whl: (v, b) => b.parentElement.scrollTo({ top: v * 44, behavior: 'smooth' }),
  dpd: () => {
    let d = toDateString(
      new Date(datePicker.y0 + wheelIndex('wy'), wheelIndex('wm'), wheelIndex('wd') + 1),
    );
    if (datePicker.max && d > datePicker.max) d = datePicker.max;
    const f = datePicker.cb;
    topSheet.close();
    f(d);
  },
  rd: v => openDatePicker($('#' + v).value, d => {
    $('#' + v).value = d;
    $('#' + v + 'b').textContent = shortDate(d) + ' ' + d.slice(0, 4);
  }),
  acl: v => {
    $('#fcol').value = v;
    previewAccount();
  },
  erep: repeatSheet,
  ekp: () => toggleKeypad(1),
  srep: v => {
    draft.rep = v;
    topSheet.close();
    recordSheet();
  },
  ctab: v => {
    state.subpage = v;
    render();
    scrollTo(0, 0);
  },
  dtx: confirmDeleteRecord,
  confirm: () => confirmed(),
  pk: v => {
    const f = picker.on;
    topSheet.close();
    f(v);
  },
  pkf: () => $('#pq').focus(),
  pkn: () => {
    const f = picker.mk;
    const n = $('#pq').value.trim();
    topSheet.close();
    f(n);
  },
  refresh: refreshApp,
  practice: () => startPractice(),
  practiceSkip: skipPractice,
  practiceFinish: finishPractice,
  shut: (v, b) => b.closest('dialog').close(),
  undo: () => {
    if (!undoCopy) return;
    db = JSON.parse(undoCopy);
    undoCopy = null;
    $('#toast').classList.remove('on');
    saveDb();
    render();
    toast(T('Undone', 'Dikembalikan'));
  },
  install: installApp,
  csv: exportCsv,
  xls: exportExcel,
  pdf: exportPdf,
  templateLoad: () => replaceAllData(
    T('Load the template?', 'Isi dengan template?'),
    templateData,
    T('Template loaded', 'Template dimuat'),
    offerPractice,
  ),
  dummyLoad: () => replaceAllData(
    T('Load the dummy data?', 'Isi dengan data contoh?'),
    sampleData,
    T('Dummy data loaded', 'Data contoh dimuat'),
  ),
  security: chooseSecurity,
  bioAdd: (v, b) => addBiometrics(b),
  pinChange: changePin,
  pinKey: pressPinKey,
  pinBio: () => unlockWithBiometrics(),
  pinCancel: closePinScreen,
  pinForgot: showForgotPin,
  pinBack: () => {
    pinScreen.forgot = false;
    drawPinScreen();
  },
  pinWipe: wipeForgottenPin,
  wask: confirmWipe,
  csend: sendContact,
  ccopy: copyContact,
  ctk: v => {
    state.contactTopic = v;
    document
      .querySelectorAll('[data-a=ctk]')
      .forEach(x => x.setAttribute('aria-pressed', x.dataset.v === v));
  },
  wipe: () => {
    if (!$('#wok')?.checked) return;
    rememberForUndo();
    db = emptyDb();
    removeDamagedCopies();
    state.accountId = '';
    finishChange(T('Everything cleared', 'Semua data dihapus'));
  },
};

document.addEventListener(
  'keydown',
  e => {
    if (e.key === 'Tab' || e.key.startsWith('Arrow')) {
      document.documentElement.classList.add('kbd');
    }
  },
  true,
);

document.addEventListener(
  'pointerdown',
  () => document.documentElement.classList.remove('kbd'),
  true,
);

document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (b && !b.disabled) ACTIONS[b.dataset.a]?.(b.dataset.v, b);
});

document.addEventListener('input', e => {
  const i = e.target;
  const c = i.parentElement.querySelector('[data-a=clr]');
  if (c) c.hidden = !i.value;
  if (i.id === 'q') {
    state.search = i.value;
    state.listLimit = FEED_STEP;
    $('#lst').innerHTML = recordsListHtml();
  }
  if (i.id === 'bq') {
    state.managerSearch = i.value;
    $('#lst').innerHTML = managerListHtml();
  }
  if (i.id === 'pq') renderPicker(i.value);
  if (i.id === 'payq') searchPayees(i.value);
  if (i.id === 'enote') draft.note = i.value;
});

document.addEventListener('keydown', e => {
  if (!draft || topSheet.open || confirmSheet.open || /INPUT|SELECT/.test(e.target.tagName)) return;
  if (/^[\d+\-\/]$/.test(e.key)) {
    e.preventDefault();
    pressKey(e.key);
  } else if (e.key === 'Backspace') {
    pressKey('del');
  } else if (e.key === 'Enter' && !e.target.closest('[data-a]')) saveRecord();
});

afterRefresh();
lockApp(); // before the first render, so nothing shows behind the lock
render();
