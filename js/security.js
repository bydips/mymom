/* Security: 6-digit PIN, biometric unlock and the lock screen.

   This keeps people who pick up the phone out of the app. It does not encrypt the saved records.
   Saved under "saku-lock": mode (pin or bio), salt, hash, cred (biometric key id), fails, until. */

const LOCK_KEY = 'saku-lock';
const PIN_LENGTH = 6;
const AWAY_LIMIT = 60 * 1000;
const FREE_TRIES = 3;
const WAIT_SECONDS = [30, 60, 300, 900, 3600]; // after the 3rd wrong try, 4th, 5th and so on

const pinDialog = $('#lock');

/* What the PIN dialog shows, or null when it is closed. "locked" means it can't be closed without unlocking. */
let pinScreen = null;

/* ---------- Saved lock ---------- */
const readLock = () => {
  try {
    return JSON.parse(localStorage.getItem(LOCK_KEY));
  } catch (e) {
    return null;
  }
};

const saveLock = lock => {
  try {
    lock ? localStorage.setItem(LOCK_KEY, JSON.stringify(lock)) : localStorage.removeItem(LOCK_KEY);
    return true;
  } catch (e) {
    return false;
  }
};

const securityMode = () => readLock()?.mode || 'off';
const randomBytes = n => crypto.getRandomValues(new Uint8Array(n));
const toBase64 = buffer => btoa(String.fromCharCode(...new Uint8Array(buffer)));
const fromBase64 = text => Uint8Array.from(atob(text), c => c.charCodeAt(0));

/* The PIN itself is never saved, only this slow one-way hash of it. */
async function hashPin(pin, salt) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(pin),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromBase64(salt), iterations: 300000 },
    key,
    256,
  );
  return toBase64(bits);
}

/* ---------- Wrong tries ---------- */
const waitAfter = fails =>
  fails < FREE_TRIES
    ? 0
    : WAIT_SECONDS[Math.min(fails - FREE_TRIES, WAIT_SECONDS.length - 1)] * 1000;

/* Milliseconds until the next try is allowed. */
function waitLeft() {
  const lock = readLock();
  if (!lock || !lock.until) return 0;
  const longest = waitAfter(lock.fails);
  if (lock.until - Date.now() > longest) {
    lock.until = Date.now() + longest; // the phone's clock was set back
    saveLock(lock);
  }
  return Math.max(0, lock.until - Date.now());
}

function clearFails() {
  const lock = readLock();
  if (lock) saveLock({ ...lock, fails: 0, until: 0 });
}

async function isCorrectPin(pin) {
  const lock = readLock();
  if (!lock || waitLeft()) return false;

  /* count the try before checking it, so reloading the page can't skip the count */
  const fails = (lock.fails || 0) + 1;
  const wait = waitAfter(fails);
  saveLock({ ...lock, fails, until: wait ? Date.now() + wait : 0 });

  if (await hashPin(pin, lock.salt) !== lock.hash) return false;
  clearFails();
  return true;
}

/* ---------- PIN dialog ---------- */
/* onPin runs when 6 digits are in. It returns a message to show and try again, or nothing when done. */
function showPinScreen(screen) {
  pinScreen = { typed: '', message: '', busy: false, asksCurrentPin: false, ...screen };
  drawPinScreen();
  if (!pinDialog.open) pinDialog.showModal();
  pinDialog.focus({ preventScroll: true });
}

function closePinScreen() {
  pinScreen = null;
  if (pinDialog.open) pinDialog.close();
}

function drawPinScreen() {
  const { title, note, locked, asksCurrentPin } = pinScreen;
  const withBiometrics = locked && securityMode() === 'bio';

  const key = k => {
    if (k === 'bio') {
      return withBiometrics
        ? html`
            <button
              class="plain"
              data-a="pinBio"
              aria-label="${T('Unlock with biometrics', 'Buka dengan biometrik')}">
              ${iconSvg('face')}
            </button>
          `
        : '<span></span>';
    }
    if (k === 'del') {
      return html`
        <button
          class="plain"
          data-a="pinKey"
          data-v="del"
          aria-label="${T('Delete digit', 'Hapus angka')}">
          ${iconSvg('del')}
        </button>
      `;
    }
    return `<button data-a="pinKey" data-v="${k}">${k}</button>`;
  };

  pinDialog.innerHTML = html`
    ${
      locked
        ? ''
        : html`
            <button class="ib pin-x" data-a="pinCancel" aria-label="${T('Cancel', 'Batal')}">
              ${iconSvg('x')}
            </button>
          `
    }
    <div class="pin-top">
      <span class="av" aria-hidden="true">${iconSvg('lock')}</span>
      <h2>${title}</h2>
      ${note ? `<p>${note}</p>` : ''}
      <div class="pin-dots" role="img"></div>
      <p class="pin-msg" role="alert"></p>
    </div>
    <div class="pin-keys">
      ${['1', '2', '3', '4', '5', '6', '7', '8', '9', 'bio', '0', 'del'].map(key).join('')}
    </div>
    ${
      asksCurrentPin
        ? html`
            <button class="pin-link" data-a="pinForgot">${T('Forgot PIN?', 'Lupa PIN?')}</button>
          `
        : ''
    }
  `;
  drawPinStatus();
}

/* Dots, message and the countdown, without redrawing the keys under the user's finger. */
function drawPinStatus() {
  const dots = pinDialog.querySelector('.pin-dots');
  if (!pinScreen || !dots) return;
  const { typed, busy, asksCurrentPin } = pinScreen;
  const wait = asksCurrentPin ? Math.ceil(waitLeft() / 1000) : 0;

  dots.innerHTML = [...Array(PIN_LENGTH)]
    .map((_, i) => `<i class="${i < typed.length ? 'on' : ''}"></i>`)
    .join('');
  dots.setAttribute(
    'aria-label',
    T(typed.length + ' of 6 digits entered', typed.length + ' dari 6 angka terisi'),
  );

  if (wait) {
    const time = wait < 60 ? wait : Math.floor(wait / 60) + ':' + pad2(wait % 60);
    const text = wait < 60
      ? T('Too many tries. Wait ' + time + ' seconds.', 'Terlalu banyak salah. Tunggu ' + time + ' detik.')
      : T('Too many tries. Wait ' + time + ' minutes.', 'Terlalu banyak salah. Tunggu ' + time + ' menit.');
    pinDialog.querySelector('.pin-msg').textContent = text;
    pinScreen.message = '';
    clearTimeout(pinScreen.timer);
    pinScreen.timer = setTimeout(drawPinStatus, 1000);
  } else {
    pinDialog.querySelector('.pin-msg').textContent = pinScreen.message;
  }
  pinDialog.querySelectorAll('[data-a=pinKey]').forEach(b => b.disabled = busy || wait > 0);
}

async function pressPinKey(k) {
  const screen = pinScreen;
  if (!screen || screen.busy || screen.forgot || (screen.asksCurrentPin && waitLeft())) return;

  if (k === 'del') {
    screen.typed = screen.typed.slice(0, -1);
  } else if (screen.typed.length < PIN_LENGTH) {
    screen.typed += k;
    screen.message = '';
  }
  screen.busy = screen.typed.length === PIN_LENGTH;
  drawPinStatus();
  if (!screen.busy) return;

  let message;
  try {
    message = await screen.onPin(screen.typed, () => pinScreen === screen);
  } catch (e) {
    message = T('Something went wrong. Try again.', 'Ada masalah. Coba lagi.');
  }
  if (pinScreen !== screen) return;
  Object.assign(screen, { typed: '', busy: false, message: message || '' });
  drawPinStatus();
}

const wrongPin = () => T('Wrong PIN. Try again.', 'PIN salah. Coba lagi.');

/* The browser can close a dialog with Escape or the back button. A lock screen comes straight back. */
pinDialog.addEventListener('cancel', e => {
  if (pinScreen?.locked) e.preventDefault();
});

pinDialog.addEventListener('close', () => {
  if (pinDialog.open) return;
  if (pinScreen?.locked) pinDialog.showModal();
  else pinScreen = null;
});

/* Physical keyboard. Nothing typed here may reach the page behind. */
addEventListener(
  'keydown',
  e => {
    if (!pinScreen) return;
    if (e.key === 'Tab') return;
    e.stopImmediatePropagation();
    if (e.key === 'Escape' && pinScreen.locked) e.preventDefault();
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^\d$/.test(e.key)) pressPinKey(e.key);
    if (e.key === 'Backspace') pressPinKey('del');
  },
  true,
);

/* ---------- Lock and unlock ---------- */
function lockApp() {
  if (pinScreen?.locked || securityMode() === 'off') return;

  showPinScreen({
    locked: true,
    asksCurrentPin: true,
    title: T('Enter your PIN', 'Masukkan PIN'),
    note: T('My MOM wants to know it’s you.', 'My MOM mau memastikan ini kamu.'),
    onPin: async (pin, stillOpen) => {
      if (!await isCorrectPin(pin)) return wrongPin();
      if (stillOpen()) unlockApp();
    },
  });
  if (securityMode() === 'bio') unlockWithBiometrics(true);
}

function unlockApp() {
  biometricRequest?.abort();
  closePinScreen();
}

let hiddenAt = 0;

document.addEventListener('visibilitychange', () => {
  const root = document.documentElement;
  if (document.hidden) {
    hiddenAt = Date.now();
    root.classList.toggle('away', securityMode() !== 'off'); // covers the page in the app switcher
    return;
  }
  const away = Date.now() - hiddenAt;
  if (away >= AWAY_LIMIT || away < 0) lockApp();
  root.classList.remove('away');
});

/* Security turned off or data wiped in another tab: start again from what is saved now. */
addEventListener('storage', e => {
  if (e.key === LOCK_KEY && !e.newValue) location.reload();
});

/* ---------- Forgot PIN ---------- */
function showForgotPin() {
  pinScreen.forgot = true;
  clearTimeout(pinScreen.timer);

  pinDialog.innerHTML = html`
    <div class="pin-top">
      <span class="av" aria-hidden="true">${iconSvg('lock')}</span>
      <h2>${T('Forgot your PIN?', 'Lupa PIN?')}</h2>
      <p>
        ${
          T(
            'Nobody can recover or reset it, not even me. You can only wipe the data on this device and start over.',
            'Tidak ada yang bisa memulihkan atau mengganti PIN ini, termasuk saya. Kamu hanya bisa menghapus semua data di perangkat ini dan mulai dari awal.',
          )
        }
      </p>
      <p>
        ${
          T(
            'If you saved a backup file before, you can restore it from Settings after wiping.',
            'Kalau kamu pernah menyimpan file backup, pulihkan lewat Pengaturan setelah data dihapus.',
          )
        }
      </p>
    </div>
    <div class="pin-wipe">
      <label class="ck">
        <input type="checkbox" id="fok">
        <span>
          ${
            T(
              'I understand all my records here will be erased for good',
              'Saya paham semua catatan di sini akan dihapus permanen',
            )
          }
        </span>
      </label>
      <button class="btn warnb" id="fgo" data-a="pinWipe" disabled>
        ${T('Wipe and start over', 'Hapus dan mulai dari awal')}
      </button>
      <button class="btn alt" data-a="pinBack">${T('Back', 'Kembali')}</button>
    </div>
  `;
}

document.addEventListener('change', e => {
  if (e.target.id === 'fok') $('#fgo').disabled = !e.target.checked;
});

function wipeForgottenPin() {
  if (!$('#fok')?.checked) return;

  if (practice) endPractice();

  /* No undo here, or anyone could use it to get past the lock. The data goes before the lock does. */
  undoCopy = null;
  db = emptyDb();
  try {
    removeDamagedCopies();
    localStorage.removeItem(SAFETY_KEY);
    localStorage.removeItem(STORAGE_KEY);
  } catch (e) {}
  saveDb();
  saveLock(null);

  [confirmSheet, topSheet, mainSheet].forEach(d => d.open && d.close());
  draft = null;
  Object.assign(state, {
    tab: 'set',
    subpage: '',
    chart: '',
    accountId: '',
    cardsOpen: false,
    search: '',
    managerSearch: '',
    contactName: '',
    contactEmail: '',
    contactMessage: '',
  });
  unlockApp();
  render();
  scrollTo(0, 0);
  toast(T('Everything wiped. PIN removed.', 'Semua data dihapus. PIN dimatikan.'));
}

/* ---------- Biometrics: the device checks the face or finger and only tells us yes or no ---------- */
let biometricStatus = 'checking'; // then ok, none (nothing set up on this device) or unsupported
let biometricRequest = null;
let biometricPrompt = null; // settles once the device's own prompt has closed

const canUsePin = () => !!(window.isSecureContext && crypto.subtle);

(async () => {
  try {
    biometricStatus = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
      ? 'ok'
      : 'none';
  } catch (e) {
    biometricStatus = 'unsupported';
  }
  if (state.tab === 'set' && state.subpage === 'prefs') render();
})();

async function createBiometricKey() {
  const key = await navigator.credentials.create({
    publicKey: {
      challenge: randomBytes(32),
      rp: { name: 'My MOM' },
      user: { id: randomBytes(16), name: 'My MOM', displayName: 'My MOM' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        residentKey: 'discouraged',
        userVerification: 'required',
      },
      timeout: 60000,
    },
  });
  return toBase64(key.rawId);
}

/* "automatic" is the prompt that opens with the lock screen; closing it is not an error. */
async function unlockWithBiometrics(automatic = false) {
  const screen = pinScreen;
  const { cred } = readLock() || {};
  if (!screen?.locked || !cred) return;
  biometricRequest?.abort();
  const request = biometricRequest = new AbortController();

  try {
    await biometricPrompt; // iPhone refuses a new prompt while the old one is still closing
    if (request.signal.aborted || pinScreen !== screen) return;
    const prompt = navigator.credentials.get({
      signal: request.signal,
      publicKey: {
        challenge: randomBytes(32),
        allowCredentials: [{ type: 'public-key', id: fromBase64(cred), transports: ['internal'] }],
        userVerification: 'required',
        timeout: 60000,
      },
    });
    biometricPrompt = prompt.then(() => {}, () => {});
    const answer = await prompt;
    const userVerified = new Uint8Array(answer.response.authenticatorData)[32] & 4;
    if (!userVerified) throw new Error('not verified');
    if (pinScreen !== screen) return;
    clearFails();
    unlockApp();
  } catch (e) {
    if (request.signal.aborted || pinScreen !== screen || screen.forgot) return;
    if (automatic && (screen.typed || screen.message)) return; // already using the PIN
    screen.message = automatic
      ? T('Tap the face icon, or enter your PIN.', 'Ketuk ikon wajah, atau masukkan PIN.')
      : T('Not recognised. Try again or use your PIN.', 'Tidak dikenali. Coba lagi atau pakai PIN.');
    drawPinStatus();
  }
}

/* ---------- Preferences ---------- */
const securitySaved = (ok, message) => {
  render();
  toast(ok ? message : T('Change not saved', 'Gagal menyimpan'));
};

/* Asks for the current PIN, then runs "next". */
const askCurrentPin = (title, next) => showPinScreen({
  title,
  asksCurrentPin: true,
  note: T('Enter your current PIN', 'Masukkan PIN saat ini'),
  onPin: async (pin, stillOpen) => {
    if (!await isCorrectPin(pin)) return wrongPin();
    if (stillOpen()) next();
  },
});

/* Asks for a new PIN twice and saves it, then runs "next" with whether it was saved. */
function createPin(next, message = '') {
  showPinScreen({
    message,
    title: T('Create a 6-digit PIN', 'Buat PIN 6 angka'),
    note: T(
      'If you forget it, the only way back in is to wipe everything.',
      'Kalau lupa, satu-satunya jalan adalah menghapus semua data.',
    ),
    onPin: first => showPinScreen({
      title: T('Enter it again', 'Masukkan sekali lagi'),
      onPin: async (second, stillOpen) => {
        if (first !== second) {
          createPin(next, T('The PINs didn’t match. Start again.', 'PIN tidak sama. Ulangi dari awal.'));
          return;
        }
        const salt = toBase64(randomBytes(16));
        const hash = await hashPin(first, salt);
        if (!stillOpen()) return;
        const ok = saveLock({ mode: 'pin', ...readLock(), salt, hash, fails: 0, until: 0 });
        closePinScreen();
        next(ok);
      },
    }),
  });
}

function chooseSecurity(mode) {
  const current = securityMode();
  if (mode === current) return;

  if (mode === 'off') {
    askCurrentPin(T('Turn off security', 'Matikan keamanan'), () => {
      closePinScreen();
      securitySaved(saveLock(null), T('Security turned off', 'Keamanan dimatikan'));
    });
  } else if (mode === 'pin' && current === 'off') {
    createPin(ok => securitySaved(ok, T('PIN turned on', 'PIN aktif')));
  } else if (mode === 'pin') {
    askCurrentPin(T('Use PIN only', 'Pakai PIN saja'), () => {
      const { cred, ...lock } = readLock();
      closePinScreen();
      securitySaved(saveLock({ ...lock, mode: 'pin' }), T('PIN turned on', 'PIN aktif'));
    });
  } else if (current === 'off') {
    createPin(ok => {
      securitySaved(ok, T('PIN turned on', 'PIN aktif'));
      if (ok) biometricSheet();
    });
  } else {
    askCurrentPin(T('Add biometrics', 'Tambah biometrik'), () => {
      closePinScreen();
      biometricSheet();
    });
  }
}

const changePin = () => askCurrentPin(
  T('Change PIN', 'Ganti PIN'),
  () => createPin(ok => securitySaved(ok, T('PIN changed', 'PIN diganti'))),
);

/* A separate step, because browsers only open the biometric prompt right after a tap. */
const biometricSheet = () => openSheet(mainSheet, T('Add biometrics', 'Tambah biometrik'), html`
  <div class="db">
    <p class="wl">
      ${
        T(
          'Your PIN is on. Next, your device will ask for your face, fingerprint or screen lock. It may call this a passkey.',
          'PIN sudah aktif. Berikutnya, perangkatmu akan meminta wajah, sidik jari, atau kunci layar. Mungkin disebut passkey atau kunci sandi.',
        )
      }
    </p>
    <p class="hint">
      ${
        T(
          'My MOM never sees your face or fingerprint. Your PIN still works.',
          'My MOM tidak pernah melihat wajah atau sidik jarimu. PIN tetap bisa dipakai.',
        )
      }
    </p>
    <p id="er" class="rd" role="alert" style="font-size:14px;padding-top:8px"></p>
    <button class="btn" data-a="bioAdd">${T('Continue', 'Lanjut')}</button>
    <button class="btn alt" data-a="shut" style="margin-top:8px">
      ${T('Use PIN only', 'Pakai PIN saja')}
    </button>
  </div>
`);

async function addBiometrics(button) {
  button.disabled = true;
  try {
    const cred = await createBiometricKey();
    const lock = readLock();
    if (!lock || !mainSheet.open) return;
    const ok = saveLock({ ...lock, mode: 'bio', cred });
    mainSheet.close();
    securitySaved(ok, T('Biometric unlock turned on', 'Buka dengan biometrik aktif'));
  } catch (e) {
    button.disabled = false;
    showError(
      T(
        'Biometrics weren’t added. On iPhone, turn on Face ID and iCloud Passwords in Settings first. Your PIN still works.',
        'Biometrik belum ditambahkan. Di iPhone, aktifkan dulu Face ID dan Kata Sandi iCloud di Pengaturan. PIN tetap bisa dipakai.',
      ),
    );
  }
}

const securitySection = () => {
  const mode = securityMode();

  const pinProblem = canUsePin()
    ? ''
    : T('Needs a secure (https) connection', 'Butuh koneksi aman (https)');

  const biometricProblem = pinProblem || {
    ok: '',
    checking: T('Checking this device…', 'Memeriksa perangkat…'),
    none: T(
      'Not available: no Face ID, fingerprint or similar is set up for this browser',
      'Tidak tersedia: belum ada Face ID, sidik jari, atau sejenisnya untuk browser ini',
    ),
    unsupported: T('Not available: this browser doesn’t support it', 'Tidak tersedia: browser ini belum mendukung'),
  }[biometricStatus];

  const option = (value, name, text, problem = '') => html`
    <button
      class="row pick"
      data-a="security"
      data-v="${value}"
      role="radio"
      aria-checked="${mode === value}" ${problem && mode !== value ? 'disabled' : ''}>
      <span class="t">
        <b>${name}</b>
        <small style="white-space:normal">${mode === value ? text : problem || text}</small>
      </span>
      <span class="radio" aria-hidden="true"></span>
    </button>
  `;

  return html`
    <section class="sec">
      <h2 style="padding-bottom:6px" id="sech">${T('Security', 'Keamanan')}</h2>
      <div class="gp" role="radiogroup" aria-labelledby="sech">
        ${option('off', T('Off', 'Mati'), T('Opens without asking', 'Langsung terbuka'))}
        ${
          option(
            'pin',
            T('6-digit PIN', 'PIN 6 angka'),
            T(
              'Asked when you want to see My MOM, or return after 1 minute away',
              'Diminta saat mau ketemu My MOM, atau kembali setelah 1 menit',
            ),
            pinProblem,
          )
        }
        ${
          option(
            'bio',
            T('Biometric', 'Biometrik'),
            T(
              'Face ID, fingerprint or similar, with your PIN as backup',
              'Face ID, sidik jari, atau sejenisnya, dengan PIN sebagai cadangan',
            ),
            biometricProblem,
          )
        }
      </div>
      ${
        mode === 'off'
          ? ''
          : html`
              <div class="gp" style="margin-top:12px">
                <button class="row" data-a="pinChange">
                  <span class="t"><b>${T('Change PIN', 'Ganti PIN')}</b></span>
                  ${iconSvg('r')}
                </button>
              </div>
            `
      }
      <p class="hint">
        ${
          T(
            'Not everyone should get to see My MOM. This locks the app, but doesn’t encrypt your records.',
            'Tidak semua orang boleh ketemu My MOM. Aplikasinya terkunci, tapi catatanmu tidak dienkripsi.',
          )
        }
      </p>
    </section>
  `;
};
