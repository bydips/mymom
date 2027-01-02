/* The copy of the app that is kept on the device, so it opens without internet.
   Used by sw.js, which opens the app from it, and by the Refresh button in js/version.js.
   Each version is saved as one complete set. The page is saved last, so a set with the page in it is whole.
   The person's records are not in here: they are in the browser's storage (js/store.js). */

const COPY_NAME = 'mymom-app-';
const APP_PAGE = './';

/* Files that index.html doesn't mention. Its own scripts, styles and icons are found by themselves. */
const OTHER_FILES = [
  'fonts/inter.woff2',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'images/add-to-home-screen.jpg',
];

const fileDate = answer => new Date(answer.headers.get('Last-Modified') || NaN).getTime();

async function getAppFile(file) {
  const answer = await fetch(file, { cache: 'reload', signal: AbortSignal.timeout?.(30000) });
  if (!answer.ok) throw Error('Could not get ' + file);
  await answer.clone().arrayBuffer(); // wait until all of it has arrived
  return answer;
}

/* Every file of the newest version, as [file, answer] pairs with the page last. */
async function downloadApp() {
  const page = await getAppFile(APP_PAGE);
  const text = await page.clone().text();
  const named = [...text.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="([^":]+)"/g)].map(m => m[1]);
  const files = [...new Set([...named, ...OTHER_FILES])];
  const answers = await Promise.all(files.map(getAppFile));

  /* A push dates all files within a few seconds. Dates further apart mean it is still going online. */
  const dates = [page, ...answers].map(fileDate);
  if (Math.max(...dates) - Math.min(...dates) > 60000) throw Error('Old and new files mixed');

  return [...files.map((f, i) => [f, answers[i]]), [APP_PAGE, page]];
}

/* Names of the complete sets, oldest first. */
async function savedCopies() {
  const found = [];
  for (const name of await caches.keys()) {
    if (!name.startsWith(COPY_NAME)) continue;
    if (await (await caches.open(name)).match(APP_PAGE)) found.push(name);
  }
  const number = name => +name.slice(COPY_NAME.length);
  return found.sort((a, b) => number(a) - number(b));
}

async function saveCopy(files) {
  const last = (await savedCopies()).pop();
  const number = Math.max(Date.now(), last ? +last.slice(COPY_NAME.length) + 1 : 0);
  const name = COPY_NAME + number;
  try {
    const copy = await caches.open(name);
    for (const [file, answer] of files) await copy.put(file, answer);
  } catch (e) {
    await caches.delete(name);
    throw e;
  }
}

/* Removes every copy except the one given. */
async function removeCopies(except) {
  for (const name of await caches.keys()) {
    if (name.startsWith(COPY_NAME) && name !== except) await caches.delete(name);
  }
}
