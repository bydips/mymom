/* Keeps records from getting lost: damaged data is put aside, backups are remembered, and the browser
   is asked not to clear this site. */

const emptyDb = () => ({ acc: [], pay: [], tx: [], cat: [] });
const DAY = 864e5;

/* ---------- Damaged data: kept apart instead of being written over ---------- */
const DAMAGED_KEY = 'saku-damaged-'; // followed by the time it was found

/* True while a damaged copy could not be put aside. Nothing is saved then, or it would be lost. */
let savingBlocked = false;

const isReadableDb = o =>
  ['acc', 'cat', 'pay', 'tx'].every(k =>
    Array.isArray(o?.[k])
      && o[k].every(x => x && x.id && typeof (k === 'tx' ? x.date : x.name) === 'string'));

function putDamagedAside(text) {
  try {
    localStorage.setItem(DAMAGED_KEY + Date.now(), text);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(emptyDb()));
  } catch (e) {
    savingBlocked = true;
  }
}

const damagedKeys = () => {
  try {
    return savingBlocked
      ? [STORAGE_KEY]
      : Object.keys(localStorage).filter(k => k.startsWith(DAMAGED_KEY)).sort();
  } catch (e) {
    return [];
  }
};

function removeDamagedCopies() {
  damagedKeys().forEach(k => localStorage.removeItem(k));
  savingBlocked = false;
}

function saveDamagedCopies() {
  const text = damagedKeys().map(k => localStorage.getItem(k)).join('\n\n');
  downloadFile('my-mom-damaged-' + today() + '.txt', text);
}

const damagedNote = () =>
  damagedKeys().length
    ? html`
        <div class="infobox notice" role="status">
          <b>${T('Your saved data was damaged', 'Data tersimpanmu rusak')}</b>
          ${
            T(
              'My MOM couldn’t read it, so it was put aside and you’re starting empty. Nothing was thrown away. If you have a backup file, restore it.',
              'My MOM tidak bisa membacanya, jadi datanya dipisahkan dan kamu mulai dari kosong. Tidak ada yang dibuang. Kalau punya file backup, pulihkan saja.',
            )
          }
          <div class="notice-actions">
            <button class="ch" data-a="imp">${T('Restore a backup', 'Pulihkan backup')}</button>
            <button class="ch" data-a="damagedOptions">${T('Damaged copy', 'Data yang rusak')}</button>
          </div>
        </div>
      `
    : '';

function damagedSheet() {
  openSheet(mainSheet, T('Damaged copy', 'Data yang rusak'), html`
    <div class="db">
      <div class="gp">
        <button class="row" data-a="damagedSave">
          <span class="av">${iconSvg('cloud')}</span>
          <span class="t">
            <b>${T('Save it as a file', 'Simpan sebagai file')}</b>
            <small style="white-space:normal">
              ${
                T(
                  'Some records may still be readable in it. Keep it private',
                  'Mungkin sebagian catatan masih bisa dibaca. Simpan di tempat aman',
                )
              }
            </small>
          </span>
        </button>
        <button class="row danger" data-a="damagedRemove">
          <span class="av">${iconSvg('trash')}</span>
          <span class="t">
            <b>${T('Remove it', 'Hapus')}</b>
            <small style="white-space:normal">
              ${T('This can’t be undone', 'Tidak bisa dibatalkan')}
            </small>
          </span>
        </button>
      </div>
    </div>
  `);
}

const confirmRemoveDamaged = () => askFirst({
  title: T('Remove the damaged copy?', 'Hapus data yang rusak?'),
  text: T('This can’t be undone.', 'Ini tidak bisa dibatalkan.'),
  button: T('Remove', 'Hapus'),
  run: () => {
    removeDamagedCopies();
    finishChange(T('Damaged copy removed', 'Data yang rusak dihapus'), false);
  },
});

/* ---------- Backup reminder ---------- */
const SAFETY_KEY = 'saku-backup'; // times: at (last backup), later (reminder put off), asked (see below)
const REMIND_AFTER = 30 * DAY;
const REMIND_AGAIN = 7 * DAY;

const readSafety = () => {
  try {
    return JSON.parse(localStorage.getItem(SAFETY_KEY)) || {};
  } catch (e) {
    return {};
  }
};

const saveSafety = changes => {
  try {
    localStorage.setItem(SAFETY_KEY, JSON.stringify({ ...readSafety(), ...changes }));
  } catch (e) {}
};

const ownRecords = () => listItems('tx').filter(t => !isDummyRecord(t));

function backUpEverything() {
  if (!downloadFile('my-mom-backup-' + today() + '.json', JSON.stringify(db))) return;
  saveSafety({ at: Date.now() });
  render();
}

function lastBackupText() {
  const { at } = readSafety();
  if (!at) return T('No backup yet', 'Belum pernah backup');
  const days = Math.max(0, daysBetween(toDateString(new Date(at)), today()));
  const when =
    days === 0
      ? T('today', 'hari ini')
      : days === 1
      ? T('yesterday', 'kemarin')
      : T(days + ' days ago', days + ' hari lalu');
  return T('Last backup: ', 'Backup terakhir: ') + when;
}

/* Due 30 days after the last backup, or after your first record, if anything changed since. */
function isBackupDue() {
  const own = ownRecords();
  if (!own.length) return false;
  const { at = 0, later = 0 } = readSafety();
  const first = own.reduce((t, x) => Math.min(t, x.updated || 0), Infinity);
  const changed = ['tx', 'acc', 'cat', 'pay'].some(k => db[k].some(x => x.updated > at));
  return changed && Date.now() - Math.max(at, first) >= REMIND_AFTER && Date.now() - later >= REMIND_AGAIN;
}

const backupNote = () =>
  isBackupDue()
    ? html`
        <div class="infobox notice">
          <b>${T('Time for a backup', 'Waktunya backup')}</b>
          ${
            T(
              'Your records only live on this device. Save a copy in case it gets lost.',
              'Catatanmu hanya ada di perangkat ini. Simpan salinannya untuk jaga-jaga.',
            )
          }
          <div class="notice-actions">
            <button class="ch" data-a="exp">${T('Back up now', 'Backup sekarang')}</button>
            <button class="ch" data-a="backupLater">${T('Later', 'Nanti')}</button>
          </div>
        </div>
      `
    : '';

function remindLater() {
  saveSafety({ later: Date.now() });
  render();
}

/* ---------- Ask the browser to keep the data ----------
   It may say no, and some browsers ask the user, so this waits for a first own record and then asks
   at most once a week. */
async function askToKeepData() {
  try {
    if (practice || !navigator.storage?.persist || !ownRecords().length) return;
    if (Date.now() - (readSafety().asked || 0) < REMIND_AGAIN) return;
    saveSafety({ asked: Date.now() });
    if (!await navigator.storage.persisted()) await navigator.storage.persist();
  } catch (e) {}
}
