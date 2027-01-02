/* The Refresh button and the version, at the bottom of Settings.
   Every push gives all files on the site a new date, so the date shown and the check for something
   newer need no work. Only the number below is changed by hand. */

const APP_VERSION = '1.5.3';

/* When the page being used was put online. */
const versionDate = () => new Date(document.lastModified);

/* '' (not checked yet, or the check failed), latest or newer */
let updateStatus = '';
let lastUpdateCheck = 0;

/* Asks the site for the date of its newest page, at most once a minute. */
async function checkForUpdate() {
  if (!navigator.onLine) return;
  if (Date.now() - lastUpdateCheck < 60000) return;
  lastUpdateCheck = Date.now();

  try {
    const page = await fetch(location.pathname, { method: 'HEAD', cache: 'no-store' });
    const newest = new Date(page.headers.get('Last-Modified') || NaN);
    if (!page.ok || isNaN(newest)) return;
    updateStatus = newest - versionDate() > 1000 ? 'newer' : 'latest';
  } catch (e) {
    return;
  }
  showRefreshRow();
}

const showRefreshRow = () => {
  const row = $('#refreshRow');
  if (row && !row.disabled) row.outerHTML = refreshRow();
};

addEventListener('offline', showRefreshRow);
addEventListener('online', () => {
  showRefreshRow();
  lastUpdateCheck = 0;
  if ($('#refreshRow')) checkForUpdate();
});

/* Title and caption of the Refresh button */
const refreshTexts = () => {
  if (!navigator.onLine) {
    return [
      T('Offline mode', 'Mode offline'),
      T('Go online to get the latest version', 'Sambungkan internet untuk ambil versi terbaru'),
    ];
  }
  return {
    '': [T('Refresh', 'Muat ulang'), T('Get the latest version', 'Ambil versi terbaru')],
    latest: [
      T('Up to date', 'Sudah terbaru'),
      T('You have the latest version', 'Kamu pakai versi paling baru'),
    ],
    newer: [
      T('New version available', 'Ada versi baru'),
      T('Tap to update. Your records won’t change.', 'Ketuk untuk memperbarui. Catatanmu tetap aman.'),
    ],
  }[updateStatus];
};

const refreshRow = () => {
  const [title, caption] = refreshTexts();
  const newer = navigator.onLine && updateStatus === 'newer';
  return html`
    <button class="row refresh${newer ? ' newer' : ''}" id="refreshRow" data-a="refresh">
      <span class="av">${iconSvg('fresh')}</span>
      <span class="t">
        <b>${title}</b>
        <small style="white-space:normal">${caption}</small>
      </span>
    </button>
  `;
};

const versionLine = () => {
  const d = versionDate();
  return html`
    <p class="version">
      My MoM ${T('version', 'versi')} ${APP_VERSION} · ${d.getDate()} ${monthNames[d.getMonth()]} ${d.getFullYear()}
    </p>
  `;
};

/* Downloads every file of the app again, past the browser's saved copies, then opens the new version.
   It also replaces the copy that opens without internet (js/offline-copy.js).
   The person's records are kept in the browser's storage, which this doesn't touch. */
const REFRESHED_KEY = 'saku-refreshed';

async function refreshApp() {
  if (document.body.classList.contains('unsaved')) {
    return tellUser({
      title: T('Back up first', 'Backup dulu'),
      text: T(
        'Your last changes couldn’t be saved on this device, and refreshing would lose them.',
        'Perubahan terakhirmu belum tersimpan di perangkat ini, dan akan hilang kalau dimuat ulang.',
      ),
    });
  }
  const row = $('#refreshRow');
  if (row) row.disabled = true;
  row?.classList.add('busy');

  try {
    const files = await downloadApp();
    if (navigator.serviceWorker?.controller) await saveCopy(files).catch(() => removeCopies());
  } catch (e) {
    if (row) row.disabled = false;
    showRefreshRow();
    return toast(
      navigator.onLine
        ? T('Couldn’t update. Try again later.', 'Belum bisa diperbarui. Coba lagi nanti.')
        : T('No connection. Try again later.', 'Tidak ada koneksi. Coba lagi nanti.'),
    );
  }
  try {
    sessionStorage.setItem(REFRESHED_KEY, '1');
  } catch (e) {}
  location.reload();
}

/* After a refresh: back on Settings, with a short message. */
function afterRefresh() {
  try {
    if (!sessionStorage.getItem(REFRESHED_KEY)) return;
    sessionStorage.removeItem(REFRESHED_KEY);
  } catch (e) {
    return;
  }
  state.tab = 'set';
  toast(T('You’re up to date', 'Sudah versi terbaru'));
}

/* Keeps a copy of the app on the device, so it opens without internet (sw.js).
   Not on your own computer, where changed files should show right away. */
if (navigator.serviceWorker && !['localhost', '127.0.0.1'].includes(location.hostname)) {
  addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
  });
}
