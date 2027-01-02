/* Opens the app from the copy on the device, with or without internet, and gets new versions in the
   background. A new version is used the next time the app opens, so files never change while it's open.
   Nothing here needs changing for a new version of the app. */

importScripts('js/offline-copy.js');

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(downloadApp().then(saveCopy));
});

self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

const appPages = [APP_PAGE, 'index.html'].map(p => new URL(p, self.location).pathname);

self.addEventListener('fetch', e => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    if (!appPages.includes(url.pathname)) return;
    e.respondWith(openApp(request));
    e.waitUntil(getNewVersion().catch(() => {})); // no connection: tried again next time
  } else if (request.cache !== 'no-store' && request.cache !== 'reload') {
    e.respondWith(openFile(request));
  }
});

/* The page, from the newest copy. The older ones are no longer needed. */
async function openApp(request) {
  try {
    const newest = (await savedCopies()).pop();
    const page = newest && (await (await caches.open(newest)).match(APP_PAGE));
    if (page) {
      await removeCopies(newest);
      return page;
    }
  } catch (e) {}
  return fetch(request);
}

/* A file of the page that is open: from the oldest copy, as a newer one waits for the next time. */
async function openFile(request) {
  try {
    const [inUse] = await savedCopies();
    const file = inUse && (await (await caches.open(inUse)).match(request, { ignoreSearch: true }));
    if (file) return file;
  } catch (e) {}
  return fetch(request);
}

async function getNewVersion() {
  const online = await fetch(APP_PAGE, { method: 'HEAD', cache: 'no-store' });
  if (!online.ok) return;
  const newest = (await savedCopies()).pop();
  const page = newest && (await (await caches.open(newest)).match(APP_PAGE));
  if (page && !(fileDate(online) > fileDate(page))) return;
  await saveCopy(await downloadApp());
}
