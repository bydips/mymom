/* Settings pages: categories, payees, preferences, preset, about, terms and contact. */

const managerTitle = k => k === 'pay' ? T('Payees', 'Merchant') : T('Categories', 'Kategori');

const managerItems = () =>
  state.subpage === 'pay'
    ? listItems('pay')
    : listItems('cat').filter(c => c.type === state.subpage);

const CONTACT_ENDPOINT = 'https://usebasin.com/f/53960b8e9ba6';

const settingsSubpage = (title, h) => html`
  <div class="fix">
    <div class="pad">
      <div class="bar">
        <div>
          <button
            class="ib"
            style="margin-left:-12px"
            data-a="sub"
            data-v=""
            aria-label="${T('Back to settings', 'Kembali ke Pengaturan')}">
            ${iconSvg('l')}
          </button>
          <h1 style="font-size:21px">${title}</h1>
        </div>
      </div>
    </div>
  </div>
  <div class="pad">${h}</div>
`;

const preferencesPage = () => settingsSubpage(T('Preferences', 'Preferensi'), html`
  <section class="sec">
    <h2 style="padding-bottom:6px">${T('Interface', 'Tampilan')}</h2>
    <div class="gp">
      <div class="row lrow">
        <span class="av" aria-hidden="true">
          <svg class="i" viewBox="0 0 24 24">
            <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>
          </svg>
        </span>
        <span class="t"><b>${T('Theme', 'Tema')}</b></span>
        <span class="lsw" role="group" aria-label="${T('Theme', 'Tema')}">
          ${
            [['light', T('Light', 'Terang')], ['dark', T('Dark', 'Gelap')], ['auto', 'Auto']]
              .map(([k, n]) => html`
                <button
                  data-a="theme"
                  data-v="${k}"
                  aria-pressed="${themeChoice === k}"
                  style="padding:0 10px">
                  ${n}
                </button>
              `)
              .join('')
          }
        </span>
      </div>
      <div class="row lrow">
        <span class="av" aria-hidden="true" style="font-size:15px;font-weight:700">Aa</span>
        <span class="t"><b>${T('Language', 'Bahasa')}</b></span>
        <span class="lsw" role="group" aria-label="${T('Language', 'Bahasa')}">
          ${
            [['en', 'EN', 'English'], ['id', 'ID', 'Bahasa Indonesia']]
              .map(([k, n, l]) => html`
                <button
                  data-a="lang"
                  data-v="${k}"
                  aria-label="${l}"
                  aria-pressed="${isIndonesian === (k === 'id')}">
                  ${n}
                </button>
              `)
              .join('')
          }
        </span>
      </div>
      <button class="row" data-a="hide" role="switch" aria-checked="${amountsHidden}">
        <span class="av">${iconSvg(amountsHidden ? 'eyeoff' : 'eye')}</span>
        <span class="t">
          <b>${T('Hide amounts', 'Sembunyikan nominal')}</b>
          <small style="white-space:normal">
            ${
              T(
                'Covers rupiah figures on screen. Exports and backups keep them',
                'Nominal disembunyikan di layar. File export tetap lengkap',
              )
            }
          </small>
        </span>
        <span class="sw2" aria-hidden="true"></span>
      </button>
    </div>
  </section>
  ${securitySection()}
`);

function confirmWipe() {
  const n = k => listItems(k).length;

  openSheet(mainSheet, T('Wipe data', 'Hapus semua data'), html`
    <div class="db">
      <p class="wl">
        ${T('This erases from this device:', 'Ini akan menghapus dari perangkat ini:')}
      </p>
      <ul class="wc4">
        ${
          [
            ['tx', T('records', 'transaksi')],
            ['acc', T('accounts and pockets', 'akun dan kantong')],
            ['pay', T('payees', 'merchant')],
            ['cat', T('categories', 'kategori')],
          ]
            .map(([k, l]) => `<li><b>${n(k)}</b> ${l}</li>`)
            .join('')
        }
        ${
          damagedKeys().length
            ? `<li>${T('the damaged copy, which Undo can’t bring back', 'data yang rusak, ini tidak bisa dikembalikan')}</li>`
            : ''
        }
      </ul>
      <button class="bk" data-a="exp">
        ${iconSvg('cloud')}
        <span>
          <b>${T('Back up first', 'Backup dulu')}</b>
          <small>${T('So you can restore it later', 'Supaya bisa dipulihkan nanti')}</small>
        </span>
      </button>
      <label class="ck">
        <input type="checkbox" id="wok">
        <span>${T('I understand my data will be erased', 'Saya paham datanya akan dihapus')}</span>
      </label>
      <button class="btn warnb" id="wgo" data-a="wipe" disabled>
        ${T('Wipe everything', 'Hapus semuanya')}
      </button>
    </div>
  `);
}

document.addEventListener('change', e => {
  if (e.target.id === 'wok') $('#wgo').disabled = !e.target.checked;
});

/* A settings row that does its job right away, so it has no arrow. */
const actionRow = (action, icon, title, text) => html`
  <button class="row" data-a="${action}">
    <span class="av">${iconSvg(icon)}</span>
    <span class="t"><b>${title}</b><small style="white-space:normal">${text}</small></span>
  </button>
`;

const exportPage = () => settingsSubpage('Export', html`
  <section class="sec">
    <div class="gp">
      ${actionRow('csv', 'list', 'CSV', T('For Sheets and other apps', 'Untuk Sheets dan aplikasi lain'))}
      ${actionRow('xls', 'grid', 'Excel', T('An .xlsx workbook', 'File .xlsx'))}
      ${actionRow('pdf', 'doc', 'PDF', T('A list to print or share', 'Daftar untuk dicetak atau dibagikan'))}
    </div>
  </section>
`);

const presetPage = () => settingsSubpage(T('Preset', 'Preset'), html`
  <p class="infobox">
    <b>${T('Ready to make your own records?', 'Siap mencatat keuanganmu sendiri?')}</b>
    ${
      T(
        'Load the template for a quick start, or wipe the data to start empty. Loading either one replaces everything here, including your own records.',
        'Isi template supaya cepat mulai, atau hapus semua data untuk mulai dari kosong. Mengisi template atau data contoh akan mengganti semua data di sini, termasuk catatanmu sendiri.',
      )
    }
  </p>
  <section class="sec">
    <div class="gp">
      ${
        actionRow(
          'templateLoad',
          'list',
          T('Load template', 'Isi template'),
          T(
            'Accounts, payees and categories, all at zero with no records',
            'Akun, merchant, dan kategori, semua nol tanpa transaksi',
          ),
        )
      }
      ${
        actionRow(
          'dummyLoad',
          'spin',
          T('Load dummy data', 'Isi data contoh'),
          T(
            'Sample accounts with two years of made-up records to explore',
            'Akun contoh dengan transaksi dua tahun untuk dicoba',
          ),
        )
      }
    </div>
  </section>
  <section class="sec">
    <div class="gp">
      <button class="row danger" data-a="wask">
        <span class="av">${iconSvg('trash')}</span>
        <span class="t">
          <b>${T('Wipe data', 'Hapus semua data')}</b>
          <small style="white-space:normal">
            ${T('Erase everything on this device', 'Hapus semua yang ada di perangkat ini')}
          </small>
        </span>
        ${iconSvg('r')}
      </button>
    </div>
  </section>
`);

const termsPage = () => settingsSubpage(
  T('Terms & privacy', 'Ketentuan & privasi'),
  html`
    <div class="hero-p">
      <span aria-hidden="true">🔒</span>
      <h2>
        ${T('You keep your own data', 'Datamu, kamu yang pegang')}
      </h2>
      <p>
        ${
          T(
            'Everything you record stays on your device. My MoM doesn’t send it to me or to anyone else. That also makes you the one who keeps it safe.',
            'Semua yang kamu catat tetap di perangkatmu. My MoM tidak mengirimnya ke saya atau siapa pun. Artinya, kamu juga yang menjaganya.',
          )
        }
      </p>
    </div>
    <div class="chips">
      ${
        [
          T('No sign-up', 'Tanpa daftar'),
          T('No ads', 'Tanpa iklan'),
          T('My MoM isn’t tracking you', 'My MoM tidak melacakmu'),
        ]
          .map(x => `<span>${x}</span>`)
          .join('')
      }
    </div>
    ${
      [
        [
          T('Where your data lives', 'Di mana datamu disimpan'),
          T(
            'In this browser, on this device. It doesn’t sync to other devices.',
            'Di browser ini, di perangkat ini. Tidak tersinkron ke perangkat lain.',
          ),
        ],
        [
          T('Keeping it safe is up to you', 'Keamanannya di tanganmu'),
          T(
            'Clearing browser data or losing your phone erases your records, and I can’t recover them. Back up regularly. Backup and export files are not encrypted, so keep them somewhere private.',
            'Kalau data browser dihapus atau HP hilang, catatanmu ikut hilang dan saya tidak bisa memulihkannya. Backup secara rutin. File backup dan export tidak dienkripsi, jadi simpan di tempat yang aman.',
          ),
        ],
        [
          T('PIN and biometrics', 'PIN dan biometrik'),
          T(
            'You can turn on a PIN or biometrics in Preferences, so not everyone gets to see My MoM. It locks the app but doesn’t encrypt your records. I can’t reset a forgotten PIN. Your device checks your face or fingerprint, and My MoM never sees it.',
            'Kamu bisa menyalakan PIN atau biometrik di Preferensi, jadi tidak semua orang bisa ketemu My MoM. Aplikasinya terkunci, tapi catatanmu tidak dienkripsi. Saya tidak bisa mengganti PIN yang lupa. Wajah atau sidik jarimu diperiksa oleh perangkat, dan My MoM tidak pernah melihatnya.',
          ),
        ],
        [
          T('Outside services', 'Layanan luar'),
          T(
            'The app itself loads nothing from other services. The site that hosts My MoM has its own privacy policy.',
            'Aplikasi ini tidak memuat apa pun dari layanan lain. Situs yang meng-host My MoM punya kebijakan privasi sendiri.',
          ),
        ],
        [
          T('If you contact me', 'Kalau kamu menghubungi saya'),
          T(
            'Your message reaches me through a form service, and I only use it to reply and fix things. My MoM won’t tell me anything about your money.',
            'Pesanmu sampai ke saya lewat layanan formulir, dan hanya saya pakai untuk membalas dan memperbaiki masalah. My MoM tidak akan cerita apa pun soal uangmu.',
          ),
        ],
        [
          T('Terms of use', 'Ketentuan penggunaan'),
          T(
            'My MoM is a personal tracking tool, provided as is. It is not financial, tax or investment advice. Check important figures against your bank.',
            'My MoM adalah alat pencatatan pribadi, disediakan apa adanya. Bukan saran keuangan, pajak, atau investasi. Cocokkan angka penting dengan data bankmu.',
          ),
        ],
      ]
        .map(([h, t]) => `<section class="tp"><h3>${h}</h3><p>${t}</p></section>`)
        .join('')
    }
    <p class="upd">${T('Last updated 31 December 2026', 'Terakhir diperbarui 31 Desember 2026')}</p>
  `,
);

const contactTopics = () => [
  ['Bug', T('Bug', 'Masalah')],
  ['Idea', T('Idea', 'Ide')],
  ['Feedback', T('Feedback', 'Masukan')],
];

const contactPage = () => {
  const busy = state.contactStatus === 'busy';

  if (state.contactStatus === 'ok') {
    return settingsSubpage(T('Contact My MoM', 'Hubungi My MoM'), html`
      <div class="empty" id="cok" role="status" tabindex="-1">
        <b>${T('Message sent', 'Pesan terkirim')}</b>
        ${
          T(
            'Thank you. If you left an email, I can reply there.',
            'Terima kasih. Kalau kamu mengisi email, saya bisa membalas ke sana.',
          )
        }
        <button class="btn alt" data-a="sub" data-v="">${T('Back', 'Kembali')}</button>
      </div>
    `);
  }

  return settingsSubpage(T('Contact My MoM', 'Hubungi My MoM'), html`
    <fieldset class="cform" ${busy ? 'disabled' : ''}>
      <span class="lb">${T('What is it about?', 'Tentang apa?')}</span>
      <div class="seg" role="group">
        ${
          contactTopics()
            .map(([k, n]) => html`
              <button data-a="ctk" data-v="${k}" aria-pressed="${state.contactTopic === k}">
                ${n}
              </button>
            `)
            .join('')
        }
      </div>
      <label class="lb" for="cname">${T('Name', 'Nama')} *</label>
      <input
        class="inp cf-i"
        id="cname"
        required
        placeholder="${T('What should I call you?', 'Mau dipanggil siapa?')}"
        maxlength="60"
        autocomplete="name"
        value="${esc(state.contactName)}">
      <label class="lb" for="cmail">${T('Email (optional)', 'Email (opsional)')}</label>
      <input
        class="inp cf-i"
        id="cmail"
        type="email"
        inputmode="email"
        maxlength="80"
        autocomplete="email"
        autocapitalize="none"
        placeholder="${T('So I can reply', 'Supaya saya bisa membalas')}"
        value="${esc(state.contactEmail)}">
      <label class="lb" for="cmsg">${T('Message', 'Pesan')} *</label>
      <textarea
        class="inp ta"
        id="cmsg"
        required
        rows="6"
        maxlength="1500"
        placeholder="${
          T(
            'Tell me what happened or what you wish My MoM did',
            'Ceritakan yang terjadi atau yang kamu harapkan dari My MoM',
          )
        }">
        ${esc(state.contactMessage)}
      </textarea>
      <input
        class="trap"
        id="ctrap"
        name="_gotcha"
        tabindex="-1"
        autocomplete="off"
        aria-hidden="true">
      <p class="hint">
        ${
          T(
            'Sent through a form service. Your records are not attached.',
            'Dikirim lewat layanan formulir. Catatanmu tidak dilampirkan.',
          )
        }
      </p>
      ${
        state.contactStatus === 'err'
          ? html`
              <p class="cerr" role="alert">
                ${
                  T(
                    'Your message may not have been sent. It’s still here, so you can try again or copy it.',
                    'Pesanmu mungkin belum terkirim. Pesannya masih ada, coba lagi atau salin.',
                  )
                }
              </p>
            `
          : ''
      }
      <button class="btn" data-a="csend" style="margin-top:16px">
        ${
          busy
            ? T('Sending…', 'Mengirim…')
            : state.contactStatus === 'err'
            ? T('Try again', 'Coba lagi')
            : T('Send', 'Kirim')
        }
      </button>
      ${
        state.contactStatus === 'err'
          ? html`
              <button class="btn q" data-a="ccopy">${T('Copy message', 'Salin pesan')}</button>
            `
          : ''
      }
    </fieldset>
  `);
};

document.addEventListener('input', e => {
  const k = { cmsg: 'contactMessage', cname: 'contactName', cmail: 'contactEmail' }[e.target.id];
  if (k) state[k] = e.target.value;
});

const contactSubject = () => 'My MoM: ' + state.contactTopic;

const setContactStatus = v => {
  state.contactStatus = v;
  if (state.tab === 'set' && state.subpage === 'contact') {
    render();
    if (v === 'ok') {
      scrollTo(0, 0);
      $('#cok').focus({ preventScroll: true });
    }
  }
};

async function sendContact() {
  if (state.contactStatus === 'busy') return;
  const m = state.contactMessage.trim();
  const em = state.contactEmail.trim();
  if (!state.contactName.trim()) {
    toast(T('Enter your name first', 'Isi namamu dulu'));
    $('#cname').focus();
    return;
  }
  if (!m) {
    toast(T('Write a message first', 'Tulis pesannya dulu'));
    $('#cmsg').focus();
    return;
  }
  if (em && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) {
    toast(T('Check your email address', 'Cek lagi alamat emailmu'));
    $('#cmail').focus();
    return;
  }
  const f = new FormData();
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 20000);

  Object.entries({
    subject: contactSubject(),
    topic: state.contactTopic,
    name: state.contactName.trim(),
    email: em,
    message: m,
    _gotcha: $('#ctrap').value,
  })
    .forEach(([k, v]) => f.append(k, v));
  setContactStatus('busy');
  let sent = false;

  /* only a JSON reply without an error counts as sent; a web page back (a captcha, for example) does not */
  try {
    const r = await fetch(CONTACT_ENDPOINT, {
      method: 'POST',
      body: f,
      headers: { Accept: 'application/json' },
      signal: stop.signal,
    });
    const j = await r.json();
    sent = r.ok && !!j && j.success !== false && !j.error && !j.errors;
  } catch (e) {}
  clearTimeout(timer);
  if (sent) state.contactMessage = '';
  setContactStatus(sent ? 'ok' : 'err');
}

async function copyContact() {
  const full = [
    contactSubject(),
    state.contactMessage.trim(),
    [state.contactName.trim(), state.contactEmail.trim()].filter(Boolean).join('\n'),
  ]
    .filter(Boolean)
    .join('\n\n');
  try {
    await navigator.clipboard.writeText(full);
    toast(T('Message copied', 'Pesan disalin'));
  } catch (e) {
    $('#cmsg').select();
    toast(T('Select and copy the text', 'Pilih lalu salin teksnya'));
  }
}

const aboutPage = () => settingsSubpage(T('About My MoM', 'Tentang My MoM'), html`
  <div class="hero-p">
    <h2 style="margin-top:0">${T('Meet My MoM', 'Kenalan dengan My MoM')}</h2>
    <p>
      ${
        T(
          'Short for My Money Manager. Like any mom, it just wants to know one thing: where did the money go?',
          'Singkatan dari My Money Manager. Seperti ibu pada umumnya, cuma mau tahu satu hal: uangnya ke mana?',
        )
      }
    </p>
  </div>
  ${
    [
      [
        T('The idea', 'Idenya'),
        T(
          'Mom helps you remember the little things. My MoM does the same with your money: the coffee, the ride, the snack you forgot about.',
          'Ibu bantu kamu ingat hal-hal kecil. My MoM juga, tapi soal uang: kopi, ojek, jajan yang sudah kamu lupa.',
        ),
      ],
      [
        T('Keep it simple', 'Yang penting simpel'),
        T(
          'No finance terms to learn, no perfect budget to make first. Write down one thing today and another tomorrow.',
          'Tidak perlu paham istilah keuangan atau bikin anggaran sempurna dulu. Catat satu hari ini, satu lagi besok.',
        ),
      ],
      [
        T('My MoM can keep a secret', 'My MoM bisa jaga rahasia'),
        T(
          'Your records stay on your device. I can’t see them, so I can’t bring them back if they’re lost either. Back up regularly.',
          'Catatanmu tersimpan di perangkatmu. Saya tidak bisa melihatnya, jadi tidak bisa mengembalikannya juga kalau hilang. Backup secara rutin, ya.',
        ),
      ],
      [
        T('Hi, Dips here', 'Hai, Dips di sini'),
        T(
          'I run a creative studio that turns useful ideas into digital things. See what else I’m working on at',
          'Saya menjalankan studio kreatif yang mengubah ide berguna jadi produk digital. Lihat karya saya yang lain di',
        )
          + ' <a class="link" href="https://bydips.com" target="_blank" rel="noopener">bydips.com</a>.',
      ],
    ]
      .map(([h, t]) => `<section class="tp"><h3>${h}</h3><p>${t}</p></section>`)
      .join('')
  }
`);

const SETTINGS_PAGES = {
  export: exportPage,
  prefs: preferencesPage,
  preset: presetPage,
  terms: termsPage,
  contact: contactPage,
  about: aboutPage,
};

function settingsPage() {
  if (SETTINGS_PAGES[state.subpage]) return SETTINGS_PAGES[state.subpage]();
  if (state.subpage) return managerPage();
  checkForUpdate();

  const R = (a, ico, t, s, v = '', q = '') => html`
    <button class="row" data-a="${a}" data-v="${v}">
      <span class="av">${iconSvg(ico)}</span>
      <span class="t"><b>${t}</b><small style="white-space:normal">${s}</small></span>
      ${q ? `<span class="n">${q}</span>` : ''}
      ${iconSvg('r')}
    </button>
  `;

  const sec = (t, b) => html`
    <section class="sec">
      <h2 style="padding-bottom:6px">${t}</h2>
      <div class="gp">${b}</div>
    </section>
  `;

  return (
    stickyHeader(html`
      <div class="pad" style="padding-bottom:6px">${pageHeader(tr('Settings'), installButton())}</div>
    `)
      + html`
        <div class="pad">${startBanner()}${damagedNote()}</div>
        <div class="pad cols">
          ${
            sec(
              T('Manage', 'Kelola'),
              R(
                'sub',
                'bag',
                T('Categories', 'Kategori'),
                T('Expense and income', 'Pengeluaran dan pemasukan'),
                'out',
                listItems('cat').length,
              )
                + R(
                  'sub',
                  'tag',
                  T('Payees', 'Merchant'),
                  T('Search, merge, category', 'Cari, gabungkan, atur kategori'),
                  'pay',
                  listItems('pay').length,
                ),
            )
          }
          ${
            sec(
              'Data',
              R(
                'exp',
                'cloud',
                T('Back up everything', 'Backup semua'),
                lastBackupText(),
              )
                + R(
                  'imp',
                  'swap',
                  T('Restore a backup', 'Pulihkan dari backup'),
                  T('Replaces what is here now', 'Data saat ini akan diganti'),
                )
                + R(
                  'sub',
                  'doc',
                  'Export',
                  T('Your records as CSV, Excel or PDF', 'Transaksimu dalam CSV, Excel, atau PDF'),
                  'export',
                ),
            )
          }
          ${
            sec(
              T('Others', 'Lainnya'),
              R(
                'sub',
                'edit',
                T('Preferences', 'Preferensi'),
                T(
                  'Theme, language, hidden amounts, security',
                  'Tema, bahasa, sembunyikan nominal, keamanan',
                ),
                'prefs',
              )
                + R(
                  'sub',
                  'spin',
                  T('Preset', 'Preset'),
                  T('Load a template or examples, wipe data', 'Isi template atau contoh, hapus data'),
                  'preset',
                )
                + R(
                  'sub',
                  'doc',
                  T('Terms & privacy', 'Ketentuan & privasi'),
                  T(
                    'You keep your own data',
                    'Datamu, kamu yang pegang',
                  ),
                  'terms',
                )
                + (canPractice()
                  ? R(
                      'practice',
                      'play',
                      T('Ask My MoM', 'Tanya My MoM'),
                      T('My MoM will show you how it’s done', 'Biar My MoM tunjukkan caranya'),
                    )
                  : '')
                + R(
                  'sub',
                  'heart',
                  T('About My MoM', 'Tentang My MoM'),
                  T('The idea behind My MoM', 'Ide di balik My MoM'),
                  'about',
                )
                + R(
                  'sub',
                  'mail',
                  T('Contact My MoM', 'Hubungi My MoM'),
                  T('Report a bug or share an idea', 'Laporkan masalah atau kirim ide'),
                  'contact',
                ),
            )
          }
        </div>
        <div class="pad">
          <section class="sec"><div class="gp">${refreshRow()}</div></section>
          ${versionLine()}
        </div>
      `
  );
}

/* Small Expense or Income label shown before a payee's category */
const typeBadge = type => html`
  <i class="type-badge ${type}">${tr(type === 'in' ? 'Income' : 'Expense')}</i>
`;

/* Payees under a heading per category: expense first, then income, then the ones without a category */
function payeesByCategory(payees, row) {
  const byName = (a, b) => a.name.localeCompare(b.name);
  const categories = ['out', 'in'].flatMap(type =>
    categoryTree(listItems('cat').filter(c => c.type === type), byName).map(x => x.c));

  const group = (title, list) =>
    list.length
      ? `<div class="grp"><div class="day">${title}</div><div class="box">${list.map(p => row(p)).join('')}</div></div>`
      : '';

  return categories
    .map(c => {
      const parent = parentOf(c);
      const title = (parent ? esc(parent.name) + ' › ' : '') + esc(c.name);
      return group(title, payees.filter(p => p.def === c.id));
    })
    .join('')
    + group(
      T('No category yet', 'Belum ada kategori'),
      payees.filter(p => !itemName('cat', p.def)),
    );
}

/* The spread keeps an emoji at the start of a name in one piece. */
const firstLetter = x => [...x.name][0].toUpperCase();

/* ---------- A to Z bar beside the payees: tap a letter, or slide along the bar ---------- */
let letterTimer;

function jumpToLetter(letter) {
  const group = document.getElementById('L-' + letter);
  const button = document.querySelector(`.az [data-v="${CSS.escape(letter)}"]`);
  if (!group || !button) return;
  clearLetter();
  group.scrollIntoView({ block: 'start' });
  group.classList.add('here');
  button.classList.add('on');
  letterTimer = setTimeout(clearLetter, 900);
}

function clearLetter() {
  clearTimeout(letterTimer);
  document.querySelectorAll('.grp.here, .az .on').forEach(x => x.classList.remove('here', 'on'));
}

function slideLetters(e) {
  const bar = $('.az');
  const letters = [...bar.children];
  const from = letters[0].getBoundingClientRect().top;
  const step = letters[0].offsetHeight;
  const i = Math.max(0, Math.min(letters.length - 1, Math.floor((e.clientY - from) / step)));
  if (!letters[i].classList.contains('on')) jumpToLetter(letters[i].dataset.v);
}

function managerListHtml() {
  const q = state.managerSearch.trim().toLowerCase();
  const n = {};
  const last = {};
  const k = state.subpage === 'pay' ? 'pay' : 'cat';
  listItems('tx').forEach(t => {
    const i = t[k];
    if (!i) return;
    n[i] = (n[i] || 0) + 1;
    if (!last[i] || t.date > last[i].date) last[i] = t;
  });
  const l = managerItems()
    .filter(x => x.name.toLowerCase().includes(q))
    .sort((a, b) =>
      state.managerSort === 'n'
        ? (n[b.id] || 0) - (n[a.id] || 0) || a.name.localeCompare(b.name)
        : a.name.localeCompare(b.name));

  if (!l.length) {
    return html`
      <div class="empty">
        <b>
          ${
            q
              ? T(
                  `No match for “${esc(state.managerSearch)}”`,
                  `“${esc(state.managerSearch)}” tidak ditemukan`,
                )
              : T('Nothing here yet', 'Belum ada data')
          }
        </b>
        <button class="lk" data-a="new" data-n="1">
          ${q ? T('Create it', 'Buat baru') : T('Add the first one', 'Tambah sekarang')}
        </button>
      </div>
    `;
  }

  const row = (x, extra = '') => html`
    <button class="row${extra}" data-a="${k === 'pay' ? 'ePay' : 'eCat'}" data-v="${x.id}">
      ${k === 'pay' ? emojiTile(payeeLook(x)) : colorDot(categoryLook(x).col)}
      <span class="t">
        <b>${esc(x.name)}</b>
        ${
          k === 'pay'
            ? html`
                <small>
                  ${
                    itemName('cat', x.def)
                      ? typeBadge(findItem('cat', x.def).type) + esc(itemName('cat', x.def))
                      : T('No category yet', 'Belum ada kategori')
                  }
                </small>
              `
            : ''
        }
      </span>
      <span class="n">
        <small>${n[x.id] || 0} ${T('record' + (n[x.id] === 1 ? '' : 's'), 'transaksi')}</small>
      </span>
    </button>
  `;

  if (k === 'cat') {
    const all = managerItems();
    const ids = new Set(l.map(x => x.id));
    l.forEach(x => {
      const p = parentOf(x);
      if (p) {
        ids.add(p.id);
      } else if (q) {
        childrenOf(x.id).forEach(c => ids.add(c.id));
      }
    });
    const by =
      state.managerSort === 'n'
        ? (a, b) => (n[b.id] || 0) - (n[a.id] || 0) || a.name.localeCompare(b.name)
        : (a, b) => a.name.localeCompare(b.name);
    let h = '';
    let open = '';

    const end = () => {
      if (!h) return;

      if (open) {
        const p = findItem('cat', open);

        h += html`
          <div class="row kid last kin">
            ${colorDot(categoryLook(p).col)}
            <input
              id="kin"
              maxlength="30"
              enterkeyhint="done"
              autocomplete="off"
              autocapitalize="words"
              placeholder="${T('New subcategory', 'Subkategori baru')}"
              aria-label="${T('Subcategory of ', 'Subkategori dari ') + esc(p.name)}">
            <button class="kok" data-a="kok" aria-label="${T('Save', 'Simpan')}">
              <svg
                class="i"
                viewBox="0 0 24 24"
                style="fill:none;stroke:currentColor;stroke-width:2.4">
                <path d="M5 12.5l4.5 4.5L19 7.5"/>
              </svg>
            </button>
          </div>
        `;
      }
      h += '</div>';
    };

    categoryTree(all.filter(x => ids.has(x.id)), by).forEach(x => {
      if (x.kid) {
        h += row(x.c, open && state.addingUnder === topCategoryId(x.c.id) ? ' kid' : childClass(x));
        return;
      }
      end();
      open = state.addingUnder === x.c.id ? x.c.id : '';
      const on = !!open;

      h += html`
        <div class="fam box">
          ${row(x.c, ' top')}
          <button
            class="kadd"
            data-a="kin"
            data-v="${x.c.id}"
            aria-expanded="${on}"
            aria-label="${T('Add subcategory to ', 'Tambah subkategori ke ') + esc(x.c.name)}">
            ${iconSvg('plus')}
          </button>
      `;
    });
    end();
    return h;
  }
  if (state.managerSort === 'cat') return payeesByCategory(l, row);
  if (state.managerSort === 'n') return `<div class="box">${l.map(x => row(x)).join('')}</div>`;
  const ls = [...new Set(l.map(firstLetter))];

  return (
    (ls.length > 7
      ? html`
          <div class="az" aria-label="${T('Jump to letter', 'Lompat ke huruf')}">
            ${ls.map(c => `<button data-a="jump" data-v="${esc(c)}">${esc(c)}</button>`).join('')}
          </div>
        `
      : '')
      + html`
        <div class="${ls.length > 7 ? 'has-az' : ''}">
          ${
            ls.map(c =>
              `<div class="grp" id="L-${esc(c)}"><div class="day">${esc(c)}</div><div class="box">`
                + l.filter(x => firstLetter(x) === c).map(x => row(x)).join('')
                + '</div></div>')
              .join('')
          }
        </div>
      `
  );
}

const managerPage = () => html`
  <div class="fix">
    <div class="pad">
      <div class="bar">
        <div>
          <button
            class="ib"
            style="margin-left:-12px"
            data-a="sub"
            data-v=""
            aria-label="${T('Back to settings', 'Kembali ke Pengaturan')}">
            ${iconSvg('l')}
          </button>
          <h1 style="font-size:21px">${managerTitle(state.subpage)}</h1>
        </div>
        <button class="ch" data-a="new">${iconSvg('plus')}${T('New', 'Baru')}</button>
      </div>
      ${
        state.subpage === 'pay'
          ? ''
          : html`
              <div class="seg tabs m-${state.subpage}" style="margin-bottom:8px">
                ${
                  [['out', 'Expense'], ['in', 'Income']]
                    .map(([k, n]) => html`
                      <button data-a="ctab" data-v="${k}" aria-pressed="${state.subpage === k}">
                        ${tr(n)}
                      </button>
                    `)
                    .join('')
                }
              </div>
            `
      }
      ${
        searchBox(
          'bq',
          state.managerSearch,
          state.subpage === 'pay'
            ? T('Find a payee', 'Cari merchant')
            : T('Find a category', 'Cari kategori'),
        )
      }
    </div>
    <div class="fl pad">
      ${
        [
          ['az', T('A to Z', 'A ke Z')],
          ['n', T('Most used', 'Sering dipakai')],
          ...(state.subpage === 'pay' ? [['cat', T('Category', 'Kategori')]] : []),
        ]
          .map(([k, n]) => html`
            <button class="ch" data-a="bs" data-v="${k}" aria-pressed="${state.managerSort === k}">
              ${n}
            </button>
          `)
          .join('')
      }
    </div>
  </div>
  <div class="pad" id="lst">${managerListHtml()}</div>
`;
