/* The Refresh button and the version, at the bottom of Settings.
   Every push gives all files on the site a new date, so the date shown and the check for something
   newer need no work. Only the number below is changed by hand. */

const APP_VERSION = '1.4.0';

/* When the page being used was put online. */
const versionDate = () => new Date(document.lastModified);

/* '' (not checked yet, or no connection), latest or newer */
let updateStatus = '';
let lastUpdateCheck = 0;

/* Asks the site for the date of its newest page, at most once a minute. */
async function checkForUpdate() {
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
  const row = $('#refreshRow');
  if (row) row.outerHTML = refreshRow();
}

const refreshRow = () => html`
  <button class="row refresh${updateStatus === 'newer' ? ' newer' : ''}" id="refreshRow" data-a="refresh">
    <span class="av">${iconSvg('fresh')}</span>
    <span class="t">
      <b>${T('Refresh', 'Muat ulang')}</b>
      <small style="white-space:normal">
        ${
          {
            '': T('Get the latest version', 'Ambil versi terbaru'),
            latest: T('You have the latest version', 'Kamu sudah pakai versi terbaru'),
            newer: T('A new version is ready', 'Versi baru sudah siap'),
          }[updateStatus]
        }
      </small>
    </span>
  </button>
`;

const versionLine = () => {
  const d = versionDate();
  return html`
    <p class="version">
      My MOM ${T('version', 'versi')} ${APP_VERSION} · ${d.getDate()} ${monthNames[d.getMonth()]} ${d.getFullYear()}
    </p>
  `;
};

/* Downloads every file of the app again, past the browser's saved copies, then opens the new version.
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

  const files = [...document.querySelectorAll('script[src], link[rel=stylesheet], link[rel=manifest]')]
    .map(f => f.src || f.href);

  try {
    const answers = await Promise.all(
      [location.pathname, ...files].map(f => fetch(f, { cache: 'reload', signal: AbortSignal.timeout?.(20000) })),
    );
    if (answers.some(a => !a.ok)) throw 0;
    await Promise.all(answers.map(a => a.arrayBuffer())); // wait for all of them to arrive
  } catch (e) {
    $('#refreshRow') && ($('#refreshRow').outerHTML = refreshRow());
    return toast(T('No connection. Try again later.', 'Tidak ada koneksi. Coba lagi nanti.'));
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
  toast(T('Refreshed', 'Sudah dimuat ulang'));
}
