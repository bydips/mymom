/* Practice: a short guided try-out with pretend money. It puts Rp 100.000 in GoPay and records a GoFood
   order of Rp 20.000. It runs on its own data, and saveDb() saves nothing until it is over, so the
   person's own data can't be touched, not even when the app is closed halfway. */

const PRACTICE_BALANCE = 1e5;
const PRACTICE_SPENT = 2e4;
const canPractice = () => 'showPopover' in HTMLElement.prototype;

/* While practising: what to put back afterwards, and the step being shown. Otherwise null. */
let practice = null;

const practiceAccount = () => listItems('acc').find(a => a.name === 'GoPay');
const practicePayee = () => listItems('pay').find(p => p.name === 'GoFood');

function practiceData() {
  const data = templateData();
  data.acc.forEach((a, i) => a.ord = a.name === 'GoPay' ? 0 : i + 1); // first, so new records use it
  return data;
}

/* ---------- Steps. "spots" are the parts left bright. The bubble points at the last one, which is the
   one to tap. "typing" lets numbers be typed in any of them. The next step starts when "done" is true. ---------- */
const PRACTICE_STEPS = [
  {
    part: 1,
    text: () => T('Your accounts live here. Tap Manage.', 'Semua akunmu ada di sini. Ketuk Kelola.'),
    spots: () => ['#app [data-a=mga]'],
    done: () => mainSheet.open && mainSheet.querySelector('#mgl'),
  },
  {
    part: 1,
    text: () => T('Tap GoPay.', 'Ketuk GoPay.'),
    spots: () => [`#mgl [data-a=eAcc][data-v="${practiceAccount().id}"]`],
    done: () => topSheet.open && topSheet.querySelector('#f3'),
  },
  {
    part: 1,
    typing: true,
    text: () => T(
      'Let’s say you have Rp 100.000 in GoPay. Type 100000.',
      'Misalnya saldo GoPay kamu Rp 100.000. Ketik 100000.',
    ),
    spots: () => ['#d2 .bl:has(#f3)'],
    done: () => +$('#f3')?.value.replace(/\D/g, '') === PRACTICE_BALANCE,
  },
  {
    part: 1,
    text: () => T('Now save it.', 'Sekarang simpan.'),
    spots: () => ['#d2 [data-a=fm]'],
    done: () => practiceAccount().open === PRACTICE_BALANCE,
    after: () => mainSheet.open && mainSheet.close(),
  },
  {
    part: 2,
    text: () => T('Time to order GoFood. Tap + to record it.', 'Waktunya pesan GoFood. Ketuk + untuk mencatat.'),
    spots: () => ['nav [data-a=add]'],
    done: () => draft && mainSheet.open,
  },
  {
    part: 2,
    text: () => T('Who did you pay? Tap Payee.', 'Bayar ke siapa? Ketuk Merchant.'),
    spots: () => ['#d1 [data-a=epy]'],
    done: () => topSheet.open && topSheet.querySelector('#pl'),
  },
  {
    part: 2,
    text: () => T('Tap GoFood. Its category comes along.', 'Ketuk GoFood. Kategorinya ikut terisi.'),
    spots: () => [`#pl [data-v="${practicePayee().id}"]`],
    done: () => draft?.pay === practicePayee().id,
  },
  {
    part: 2,
    typing: true,
    text: () => T('The order was Rp 20.000. Type 20000.', 'Pesanannya Rp 20.000. Ketik 20000.'),
    spots: () => ['#am', '#d1 .kp'],
    done: () => draft && evaluateAmount(draft.x) === PRACTICE_SPENT,
  },
  {
    part: 2,
    text: () => T('It’s paid with GoPay. Tap the check to save.', 'Dibayar pakai GoPay. Ketuk centang untuk simpan.'),
    spots: () => ['#am', '#d1 [data-a=eac]', '#go'],
    done: () => listItems('tx').length,
  },
  {
    part: 2,
    last: true,
    text: () => T(
      'Rp 100.000 minus Rp 20.000 leaves Rp 80.000. Your balance follows every record.',
      'Rp 100.000 dikurangi Rp 20.000, sisa Rp 80.000. Saldomu mengikuti setiap transaksi.',
    ),
    spots: () => [`#app .al[data-v="${practiceAccount().id}"]`],
    done: () => false,
  },
];

/* ---------- Start and stop ---------- */
function startPractice(from = '') {
  if (practice || !canPractice()) return;
  const layer = document.createElement('div');
  layer.className = 'practice';
  layer.popover = 'manual';
  layer.innerHTML = html`
    <div class="practice-dim"></div>
    <div class="practice-bubble" role="status"></div>
    <button class="practice-skip" data-a="practiceSkip">${T('Skip', 'Lewati')}</button>
  `; // Skip stays away from the bubble, or people tap it instead of the bright part

  practice = { from, layer, step: -1, db, undoCopy, amountsHidden, state: { ...state }, scroll: scrollY };
  db = practiceData();
  amountsHidden = false;
  document.body.classList.remove('hide');
  $('#toast').classList.remove('on');
  ACTIONS.tab('acc');
  showPracticeStep(0);
  requestAnimationFrame(followPractice);
}

/* Puts the person's own data and page back. */
function endPractice() {
  const was = practice;
  practice = null;
  was.layer.remove();
  db = was.db;
  undoCopy = was.undoCopy;
  amountsHidden = was.amountsHidden;
  document.body.classList.toggle('hide', amountsHidden);
  Object.assign(state, was.state);
  [topSheet, mainSheet].forEach(d => d.open && d.close());
  draft = null;
  return was;
}

const templateLoadedToast = () => toast(T('Template loaded', 'Template dimuat'), true);

function skipPractice() {
  const { from, scroll } = endPractice();
  if (from === 'template') {
    ACTIONS.tab('acc');
    templateLoadedToast();
    return;
  }
  render();
  scrollTo(0, scroll);
  toast(T('Example stopped. Nothing was saved.', 'Contoh dihentikan. Tidak ada yang disimpan.'));
}

function finishPractice() {
  const { from, scroll } = endPractice();
  render();
  scrollTo(0, scroll);

  const accounts = listItems('acc');
  if (accounts.some(a => a.open) || listItems('tx').length) {
    toast(T('Example cleared. Your data is unchanged.', 'Contoh dihapus. Datamu tidak berubah.'));
    return;
  }
  openPopup({
    title: T('Now with your real money', 'Sekarang pakai uangmu sendiri'),
    text: accounts.length
      ? T(
          'The example amounts are gone. In Accounts, tap Manage to fill in your balances, or to delete the accounts you don’t use.',
          'Angka contohnya sudah dihapus. Di Akun, ketuk Kelola untuk mengisi saldo, atau menghapus akun yang tidak kamu pakai.',
        )
      : T(
          'The example amounts are gone. In Accounts, tap Manage to add your first account.',
          'Angka contohnya sudah dihapus. Di Akun, ketuk Kelola untuk menambah akun pertamamu.',
        ),
    buttons: popupButton('shut', 'alt', T('Close', 'Tutup'))
      + popupButton('confirm', '', T('Go to accounts', 'Buka akun')),
    run: () => ACTIONS.tab('acc'),
    onClose: () => from === 'template' && templateLoadedToast(),
  });
}

/* Offered after loading the template. */
function offerPractice() {
  let accepted = false;
  const goToAccounts = () => {
    ACTIONS.tab('acc'); // the note about filling in balances is there
    templateLoadedToast();
  };
  if (!canPractice()) return goToAccounts();

  openPopup({
    title: T('Want to see how it works?', 'Mau lihat cara pakainya?'),
    text: T(
      'Add a balance and record a GoFood order. It’s just an example, so nothing is saved.',
      'Isi saldo, lalu catat pesanan GoFood. Ini cuma contoh, jadi tidak ada yang disimpan.',
    ),
    buttons: popupButton('shut', 'alt', T('Skip', 'Lewati'))
      + popupButton('confirm', '', T('Show me how', 'Tunjukkan')),
    run: () => {
      accepted = true;
      startPractice('template');
    },
    onClose: () => accepted || goToAccounts(),
  });
}

/* ---------- Showing a step ---------- */
function showPracticeStep(n) {
  const step = PRACTICE_STEPS[n];
  Object.assign(practice, { step: n, missingSince: 0, hiddenSince: 0, arrived: false });

  const [, bubble, skip] = practice.layer.children;
  skip.hidden = !!step.last;
  bubble.innerHTML = html`
    <small>${T('Example', 'Contoh')} · ${step.part}/2</small>
    <p>${step.text()}</p>
    ${
      step.last
        ? `<button class="practice-end" data-a="practiceFinish">${T('Finish', 'Selesai')}</button>`
        : ''
    }
  `;
}

const practiceSpots = () =>
  PRACTICE_STEPS[practice.step].spots().map(s => document.querySelector(s)).filter(Boolean);

function isInView(target) {
  const { top, bottom } = target.getBoundingClientRect();
  const around = (target.closest('.db') || document.documentElement).getBoundingClientRect();
  const middle = (top + bottom) / 2;
  return middle > Math.max(0, around.top) && middle < Math.min(innerHeight, around.bottom);
}

/* Runs on every frame: goes to the next step once this one is done, and keeps the bright parts in place
   while sheets slide, pages scroll and the phone's keyboard opens. */
function followPractice() {
  if (!practice) return;
  requestAnimationFrame(followPractice);
  const { layer } = practice;

  if (pinDialog.open) {
    if (layer.matches(':popover-open')) layer.hidePopover();
    return;
  }
  const step = PRACTICE_STEPS[practice.step];
  if (step.done()) {
    document.activeElement?.matches('input') && document.activeElement.blur(); // closes the phone's keyboard
    step.after?.();
    showPracticeStep(practice.step + 1);
  }

  const spots = practiceSpots();
  if (!spots.length) {
    practice.missingSince ||= performance.now();
    if (performance.now() - practice.missingSince > 2000) skipPractice();
    return;
  }
  practice.missingSince = 0;

  // Inside the open sheet, as everything outside it can't be tapped
  const place = [topSheet, mainSheet].find(d => d.open) || document.body;
  if (layer.parentNode !== place) place.append(layer);
  if (!layer.matches(':popover-open')) layer.showPopover();

  const target = spots.at(-1);
  if (!practice.arrived) {
    practice.arrived = true;
    target.scrollIntoView({ block: 'center' });
    if (target.matches('button')) target.focus({ preventScroll: true });
  }

  // Scrolled out of sight? Bring it back after a moment.
  if (isInView(target)) {
    practice.hiddenSince = 0;
  } else {
    practice.hiddenSince ||= performance.now();
    if (performance.now() - practice.hiddenSince > 500) target.scrollIntoView({ block: 'center' });
  }
  drawPractice(spots.map(s => s.getBoundingClientRect()));
}

function drawPractice(rects) {
  const [dim, bubble] = practice.layer.children;
  const view = visualViewport || { offsetTop: 0, height: innerHeight };
  const edge = 12;

  const hole = ({ left, top, width, height }) => {
    const x = left - 4;
    const y = top - 4;
    const w = width + 8;
    const h = height + 8;
    const r = Math.min(18, h / 2);
    const corner = (dx, dy) => `a${r} ${r} 0 0 1 ${dx * r} ${dy * r}`;
    return `M${x + r} ${y}h${w - 2 * r}${corner(1, 1)}v${h - 2 * r}${corner(-1, 1)}`
      + `h${2 * r - w}${corner(-1, -1)}v${2 * r - h}${corner(1, -1)}z`;
  };
  dim.style.clipPath =
    `path(evenodd, "M0 0h${innerWidth}v${innerHeight}h${-innerWidth}z${rects.map(hole).join('')}")`;

  const at = rects.at(-1);
  const below = at.bottom + 18;
  const above = at.top - 18 - bubble.offsetHeight;
  const fitsBelow = below + bubble.offsetHeight <= view.offsetTop + view.height - edge;
  const middle = at.left + at.width / 2;
  const left = Math.max(
    edge,
    Math.min(middle - bubble.offsetWidth / 2, innerWidth - bubble.offsetWidth - edge),
  );

  bubble.classList.toggle('above', !fitsBelow);
  bubble.style.left = left + 'px';
  const top = Math.min(fitsBelow ? below : above, view.offsetTop + view.height - edge - bubble.offsetHeight);
  bubble.style.top = Math.max(view.offsetTop + edge, top) + 'px'; // always on screen
  bubble.style.setProperty(
    '--arrow',
    Math.max(24, Math.min(middle - left, bubble.offsetWidth - 24)) + 'px',
  );
}

/* ---------- Only the part to tap, the bubble and Skip can be used ---------- */
function practiceAllows(t) {
  if (t.closest('.practice-bubble, .practice-skip')) return true;
  const spots = practiceSpots();
  return PRACTICE_STEPS[practice.step].typing
    ? spots.some(s => s.contains(t)) && !t.closest('[data-a=save]')
    : !PRACTICE_STEPS[practice.step].last && !!spots.at(-1)?.contains(t);
}

const stopEvent = e => {
  e.preventDefault();
  e.stopImmediatePropagation();
};

['click', 'pointerdown', 'mousedown'].forEach(name =>
  addEventListener(
    name,
    e => practice && !pinDialog.open && !practiceAllows(e.target) && stopEvent(e),
    true,
  ));

addEventListener(
  'keydown',
  e => {
    if (!practice || pinDialog.open || e.key === 'Tab') return;
    if (e.key === 'Escape') {
      stopEvent(e);
      skipPractice();
    } else if (PRACTICE_STEPS[practice.step].typing && !e.target.closest('.practice-skip')) {
      if (e.key === 'Enter' || (e.target.id !== 'f3' && !/^(\d|Backspace)$/.test(e.key))) stopEvent(e);
    } else if (!practiceAllows(e.target)) {
      stopEvent(e);
    }
  },
  true,
);

/* The phone's back button closes a sheet: here it stops the practice. */
addEventListener(
  'cancel',
  e => {
    if (!practice || pinDialog.open) return;
    e.preventDefault();
    skipPractice();
  },
  true,
);
