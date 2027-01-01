/* Add to home screen: the shortcut in the page header, and the steps for browsers without an install prompt. */

/* Chrome, Edge and Samsung Internet hand us their install prompt. Safari and Firefox never do. */
let installPrompt = null;

addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  installPrompt = e;
});

addEventListener('appinstalled', () => {
  installPrompt = null;
  document.querySelectorAll('.install').forEach(b => b.remove());
  toast(T('Added to your home screen', 'Sudah ada di layar utama'));
});

/* True when My MOM was opened from the home screen. */
const isInstalled = () =>
  matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

/* iPads report themselves as Macs, but only iPads have a touch screen. */
const isAppleMobile = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent)
    || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

const installButton = () => isInstalled() ? '' : html`
  <button
    class="install"
    data-a="install"
    aria-label="${T('Install, add to home screen', 'Pasang di layar utama')}">
    ${iconSvg('phone')}
    ${T('Install', 'Pasang')}
  </button>
`;

async function installApp() {
  if (!installPrompt) {
    installSheet();
    return;
  }
  const prompt = installPrompt;
  installPrompt = null; // the browser lets each prompt be used only once
  await prompt.prompt();
}

function installSheet() {
  const apple = isAppleMobile();
  const steps = apple
    ? [
        T(
          'Tap the Share button. If you don’t see it, open the ••• menu first.',
          'Ketuk tombol Bagikan. Kalau tidak terlihat, buka menu ••• dulu.',
        ),
        T('Choose “Add to Home Screen”.', 'Pilih “Tambah ke Layar Utama”.'),
        T('Tap “Add”.', 'Ketuk “Tambah”.'),
      ]
    : [
        T('Open your browser’s menu (⋮ or ☰).', 'Buka menu browser (⋮ atau ☰).'),
        T(
          'Choose “Add to Home screen” or “Install app”.',
          'Pilih “Tambahkan ke layar utama” atau “Instal aplikasi”.',
        ),
        T('Confirm to finish.', 'Konfirmasi untuk menyelesaikan.'),
      ];

  openSheet(mainSheet, T('Add to home screen', 'Tambah ke layar utama'), html`
    <div class="db">
      <p class="hint">
        ${T('Keep My MOM one tap away, like an app.', 'My MOM selalu dekat, cukup sekali ketuk.')}
      </p>
      <ol class="steps">${steps.map(s => `<li>${s}</li>`).join('')}</ol>
      ${
        apple
          ? html`
              <figure class="steps-picture">
                <figcaption>
                  ${
                    T(
                      'Where to find it: tap the arrow (1️⃣) to see more, then “Add to Home Screen” (2️⃣).',
                      'Letaknya di sini: ketuk panah (1️⃣) untuk melihat semua, lalu “Add to Home Screen” (2️⃣).',
                    )
                  }
                </figcaption>
                <img
                  src="images/add-to-home-screen.jpg"
                  width="900"
                  height="824"
                  alt="${T('The Share menu on iPhone', 'Menu Bagikan di iPhone')}">
              </figure>
            `
          : ''
      }
    </div>
  `);
}
