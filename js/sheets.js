/* Sheets that slide up from the bottom, and the short message (toast). */

const mainSheet = $('#d1');
const topSheet = $('#d2');
const confirmSheet = $('#ask');

function openSheet(d, t, b, c = '', x = '') {
  d.className = 'sheet ' + c;
  d.innerHTML = html`
    <div class="dh">
      <h2>${t}</h2>
      ${x}
      <button class="ib" data-a="shut" aria-label="${T('Close', 'Tutup')}">${iconSvg('x')}</button>
    </div>
    ${b}
  `;
  d.classList.toggle('page', !!d.querySelector(TEXT_FIELDS + ',.kp'));
  if (!d.open) {
    d.tabIndex = -1;
    d.showModal();
    if (!d.contains(document.activeElement) || document.activeElement.matches('button')) {
      d.focus({ preventScroll: true });
    }
  }
}

mainSheet.addEventListener(
  'click',
  e => {
    mainSheet._kp = 0;
    if (draft && draft.kp && e.target === mainSheet && mainSheet.querySelector('.kp')) {
      mainSheet._kp = 1;
    }
    if (draft && draft.kp && mainSheet.querySelector('.kp') && !e.target.closest('.kp,.am')) {
      toggleKeypad(0);
    }
  },
  true,
);

/* A small pop-up on top of everything: a title, a line of text and buttons. */
let confirmed = null;
let popupClosed = null;

function openPopup({ title, text, buttons, run, onClose }) {
  const openedAt = Date.now();
  popupClosed = onClose;
  confirmed = () => {
    if (Date.now() - openedAt < 350) return; // the second half of a double tap
    confirmSheet.close();
    run();
  };
  confirmSheet.innerHTML = html`
    <div class="ask">
      <h2 id="askTitle">${esc(title)}</h2>
      <p>${esc(text)}</p>
      <div class="ask-buttons">${buttons}</div>
    </div>
  `;
  confirmSheet.tabIndex = -1;
  confirmSheet.showModal();
  confirmSheet.focus({ preventScroll: true });
}

const popupButton = (action, look, text) =>
  `<button class="btn ${look}" data-a="${action}">${text}</button>`;

/* Asks before something is deleted or replaced. Nothing happens unless the red button is pressed. */
const askFirst = ({ title, text, button, run }) => openPopup({
  title,
  text,
  run,
  buttons: popupButton('shut', 'alt', T('Cancel', 'Batal')) + popupButton('confirm', 'warnb', button),
});

/* Says why something can't be done. */
const tellUser = ({ title, text }) =>
  openPopup({ title, text, buttons: popupButton('shut', '', T('OK', 'Oke')) });

confirmSheet.addEventListener('close', () => {
  if (confirmSheet.open) return; // another pop-up opened right away
  const done = popupClosed;
  popupClosed = null;
  done?.();
});

[mainSheet, topSheet, confirmSheet].forEach(d => {
  let down;
  d.addEventListener('pointerdown', e => down = e.target);

  d.addEventListener('click', e => {
    if (e.target === d && down === d) {
      if (d === mainSheet && d._kp) {
        d._kp = 0;
        return;
      }
      d.close();
    }
  });

  d.addEventListener('close', () => {
    if (d === mainSheet) draft = null;
  });
});

const isTouch = () => matchMedia('(pointer:coarse)').matches;
const TEXT_FIELDS = 'input:not([type=hidden]):not([type=file]):not([type=color]):not([type=radio]),textarea';

document.addEventListener('focusin', e => {
  const t = e.target;
  const d = t.closest && t.closest('dialog');
  if (!d || !isTouch() || !t.matches(TEXT_FIELDS)) return;
  setTimeout(
    () => {
      if (document.activeElement !== t) return;
      if (t.id === 'enote') d.classList.add('kb');
      setTimeout(() => t.scrollIntoView({ block: 'nearest' }), 60);
    },
    320,
  );
});

document.addEventListener('focusout', e => {
  if (e.target.id === 'enote') {
    setTimeout(
      () => {
        if (document.activeElement?.id !== 'enote') mainSheet.classList.remove('kb');
      },
      150,
    );
  }
});

document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.id === 'enote') e.target.blur();
});

let toastTimer;

function toast(t, u) {
  if (practice) return;
  const e = $('#toast');
  e.innerHTML = html`
    <span style="padding-right:10px">${esc(t)}</span>
    ${u ? `<button data-a="undo">${T('Undo', 'Urungkan')}</button>` : ''}
  `;
  e.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => e.classList.remove('on'), u ? 6000 : 2200);
}

const finishChange = (t, u = true) => {
  const ok = saveDb();
  const mg = mainSheet.open && topSheet.open && mainSheet.classList.contains('mga');
  topSheet.open && topSheet.close();
  if (!mg) mainSheet.open && mainSheet.close();
  render();
  if (mg) manageAccountsSheet();
  toast(ok ? t : T('Change not saved', 'Gagal menyimpan'), u);
  if (ok) askToKeepData();
};
