/* Settings pages: categories, payees, preferences, dummy data, about, terms and contact. */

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

const dummyDataPage = () => {
  const canClear = Object.values(clearableDummies()).some(l => l.length);

  return settingsSubpage(T('Dummy data', 'Data contoh'), html`
    <p class="infobox">
      ${
        canClear
          ? html`
              <b>${T('Ready to make your own records?', 'Siap mencatat keuanganmu sendiri?')}</b>
              ${
                T(
                  'Clear the dummy data first. Records you added yourself stay, with the accounts and payees they use. Categories stay too.',
                  'Hapus dulu data contohnya. Transaksi yang kamu buat sendiri tetap ada, beserta akun dan merchant yang dipakai. Kategori juga tetap ada.',
                )
              }
            `
          : html`
              <b>${T('No dummy data here', 'Tidak ada data contoh')}</b>
              ${
                T(
                  'You can start making your own records. To explore first, load made-up accounts, payees and records.',
                  'Kamu bisa mulai mencatat. Kalau mau coba-coba dulu, isi akun, merchant, dan transaksi contoh.',
                )
              }
            `
      }
    </p>
    <section class="sec">
      <div class="gp">
        ${
          canClear
            ? html`
                <button class="row danger" data-a="dummyClear">
                  <span class="av">${iconSvg('trash')}</span>
                  <span class="t">
                    <b>${T('Clear dummy data', 'Hapus data contoh')}</b>
                    <small style="white-space:normal">
                      ${T('Edited examples are removed too', 'Contoh yang sudah diedit ikut terhapus')}
                    </small>
                  </span>
                </button>
              `
            : ''
        }
        <button class="row" data-a="dummyLoad">
          <span class="av">${iconSvg('spin')}</span>
          <span class="t">
            <b>${T('Load dummy data', 'Isi data contoh')}</b>
            <small style="white-space:normal">
              ${
                T(
                  'Replaces everything here, including your own records',
                  'Mengganti semua data di sini, termasuk catatanmu sendiri',
                )
              }
            </small>
          </span>
        </button>
      </div>
    </section>
  `);
};

const termsPage = () => settingsSubpage(
  T('Terms & privacy', 'Ketentuan & privasi'),
  html`
    <div class="hero-p">
      <span aria-hidden="true">🔒</span>
      <h2>
        ${T('We don’t collect your money records', 'Kami tidak mengumpulkan catatan keuanganmu')}
      </h2>
      <p>
        ${
          T(
            'Your records, accounts and balances stay on your device. My MOM doesn’t send them to us or to anyone else.',
            'Transaksi, akun, dan saldomu tetap di perangkatmu. My MOM tidak mengirimnya ke kami atau siapa pun.',
          )
        }
      </p>
    </div>
    <div class="chips">
      ${
        [
          T('No sign-up', 'Tanpa daftar'),
          T('No ads', 'Tanpa iklan'),
          T('No tracking by My MOM', 'Tanpa pelacakan dari My MOM'),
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
            'Clearing browser data or losing your phone erases your records, and we can’t recover them. Back up regularly. Backup and export files are not encrypted, so keep them somewhere private.',
            'Kalau data browser dihapus atau HP hilang, catatanmu ikut hilang dan kami tidak bisa memulihkannya. Backup secara rutin. File backup dan export tidak dienkripsi, jadi simpan di tempat yang aman.',
          ),
        ],
        [
          T('Outside services', 'Layanan luar'),
          T(
            'The app itself loads nothing from other services. The site that hosts My MOM has its own privacy policy.',
            'Aplikasi ini tidak memuat apa pun dari layanan lain. Situs yang meng-host My MOM punya kebijakan privasi sendiri.',
          ),
        ],
        [
          T('If you contact us', 'Kalau kamu menghubungi kami'),
          T(
            'We get the topic, name, email and message you choose to send, and use them to reply and fix problems. Messages go through Basin (usebasin.com), a form service that stores them for us and may see technical details such as your IP address. Your money records are never attached.',
            'Kami menerima topik, nama, email, dan pesan yang kamu kirim, untuk membalas dan memperbaiki masalah. Pesan dikirim lewat Basin (usebasin.com), layanan formulir yang menyimpannya untuk kami dan mungkin melihat detail teknis seperti alamat IP-mu. Catatan keuanganmu tidak pernah dilampirkan.',
          ),
        ],
        [
          T('Terms of use', 'Ketentuan penggunaan'),
          T(
            'My MOM is a personal tracking tool, provided as is. It is not financial, tax or investment advice. Check important figures against your bank.',
            'My MOM adalah alat pencatatan pribadi, disediakan apa adanya. Bukan saran keuangan, pajak, atau investasi. Cocokkan angka penting dengan data bankmu.',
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
    return settingsSubpage(T('Contact us', 'Hubungi kami'), html`
      <div class="empty" id="cok" role="status" tabindex="-1">
        <b>${T('Message sent', 'Pesan terkirim')}</b>
        ${
          T(
            'Thank you. If you left an email, we can reply there.',
            'Terima kasih. Kalau kamu mengisi email, kami bisa membalas ke sana.',
          )
        }
        <button class="btn alt" data-a="sub" data-v="">${T('Back', 'Kembali')}</button>
      </div>
    `);
  }

  return settingsSubpage(T('Contact us', 'Hubungi kami'), html`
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
      <label class="lb" for="cname">${T('Name (optional)', 'Nama (opsional)')}</label>
      <input
        class="inp cf-i"
        id="cname"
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
        placeholder="${T('So we can reply', 'Supaya kami bisa membalas')}"
        value="${esc(state.contactEmail)}">
      <label class="lb" for="cmsg">${T('Message', 'Pesan')}</label>
      <textarea
        class="inp ta"
        id="cmsg"
        rows="6"
        maxlength="1500"
        placeholder="${
          T(
            'Tell us what happened or what you wish My MOM did',
            'Ceritakan yang terjadi atau yang kamu harapkan dari My MOM',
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
            'Sent through Basin, our form service. Your records are not attached.',
            'Dikirim lewat Basin, layanan formulir kami. Catatanmu tidak dilampirkan.',
          )
        }
      </p>
      ${
        state.contactStatus === 'err'
          ? html`
              <p class="cerr" role="alert">
                ${
                  T(
                    'We couldn’t confirm your message was sent. It’s still here, so you can try again or copy it.',
                    'Kami tidak bisa memastikan pesanmu terkirim. Pesannya masih ada, coba lagi atau salin.',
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

const contactSubject = () => 'My MOM: ' + state.contactTopic;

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

const aboutPage = () => settingsSubpage(T('About us', 'Tentang kami'), html`
  <div class="tp" style="margin:8px 0 16px">
    <h3>My MOM</h3>
    <p>${T('Short for My Money Manager.', 'Singkatan dari My Money Manager.')}</p>
  </div>
  <div class="hero-p">
    <h2 style="margin-top:0">bydips</h2>
    <p>
      ${
        T(
          'By Driven Purpose. A founder-led website studio that helps small businesses (UMKM) look professional and trustworthy.',
          'By Driven Purpose. Studio website yang dipimpin langsung oleh pendirinya, membantu UMKM tampil profesional dan terpercaya.',
        )
      }
    </p>
  </div>
  <section class="tp">
    <h3>${T('What we do', 'Yang kami kerjakan')}</h3>
    <div class="chips">
      ${
        [
          T('Websites', 'Website'),
          T('Company profiles', 'Company profile'),
          T('Product catalogs', 'Katalog produk'),
          T('Online shops', 'Toko online'),
          T('Personal branding', 'Personal branding'),
          T('Visual design', 'Desain visual'),
          T('Marketing', 'Marketing'),
          T('Consulting', 'Konsultasi'),
        ]
          .map(x => `<span>${x}</span>`)
          .join('')
      }
    </div>
  </section>
  <a class="btn ext" href="https://bydips.com" target="_blank" rel="noopener">
    ${T('Visit bydips.com', 'Kunjungi bydips.com')}
  </a>
`);

const SETTINGS_PAGES = {
  prefs: preferencesPage,
  dummy: dummyDataPage,
  terms: termsPage,
  contact: contactPage,
  about: aboutPage,
};

function settingsPage() {
  if (SETTINGS_PAGES[state.subpage]) return SETTINGS_PAGES[state.subpage]();
  if (state.subpage) return managerPage();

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
                T('One file with all your records', 'Semua data dalam satu file'),
              )
                + R(
                  'imp',
                  'swap',
                  T('Restore a backup', 'Pulihkan dari backup'),
                  T('Replaces what is here now', 'Data saat ini akan diganti'),
                ),
            )
          }
          ${
            sec(
              'Export',
              R(
                'csv',
                'list',
                'CSV',
                T('For Sheets and other apps', 'Untuk Sheets dan aplikasi lain'),
              )
                + R('xls', 'grid', 'Excel', T('An .xlsx workbook', 'File .xlsx'))
                + R(
                  'pdf',
                  'doc',
                  'PDF',
                  T('A list to print or share', 'Daftar untuk dicetak atau dibagikan'),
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
                  'Theme, language, privacy on screen, wipe data',
                  'Tema, bahasa, sembunyikan nominal, hapus data',
                ),
                'prefs',
              )
                + R(
                  'sub',
                  'spin',
                  T('Dummy data', 'Data contoh'),
                  T('Load it to explore, clear it to start', 'Isi untuk mencoba, hapus untuk mulai'),
                  'dummy',
                )
                + R(
                  'sub',
                  'heart',
                  T('About us', 'Tentang kami'),
                  T('Who makes My MOM', 'Siapa yang membuat My MOM'),
                  'about',
                )
                + R(
                  'sub',
                  'doc',
                  T('Terms & privacy', 'Ketentuan & privasi'),
                  T(
                    'We don’t collect your money records',
                    'Kami tidak mengumpulkan catatan keuanganmu',
                  ),
                  'terms',
                )
                + R(
                  'sub',
                  'mail',
                  T('Contact us', 'Hubungi kami'),
                  T('Report a bug or share an idea', 'Laporkan masalah atau kirim ide'),
                  'contact',
                ),
            )
          }
        </div>
      `
  );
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
                  ${esc(itemName('cat', x.def) || T('No category yet', 'Belum ada kategori'))}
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
  if (state.managerSort !== 'az' || k !== 'pay') {
    return l.map(x => row(x)).join('');
  }
  const ls = [...new Set(l.map(x => x.name[0].toUpperCase()))];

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
              `<div class="grp" id="L-${esc(c)}"><div class="day">${esc(c)}</div>`
                + l.filter(x => x.name[0].toUpperCase() === c).map(x => row(x)).join('')
                + '</div>')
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
        [['az', T('A to Z', 'A ke Z')], ['n', T('Most used', 'Sering dipakai')]]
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
