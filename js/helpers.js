/* Small helpers: page lookups, HTML templates, language, dates, money and theme. */

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

/* Joins an HTML template. Line breaks and indentation in the source are only for reading, so they are
   removed: next to a tag or an expression they disappear, inside a tag they become one space. */
const htmlParts = new WeakMap();

function html(strings, ...values) {
  let parts = htmlParts.get(strings);
  if (!parts) {
    parts = strings.map(s =>
      s
        .replace(/^\n\s*|\n\s*$/g, '')
        .replace(/>\n\s*/g, '>')
        .replace(/\n\s*</g, '<')
        .replace(/\n\s*/g, ' '),
    );
    htmlParts.set(strings, parts);
  }
  return parts.reduce((out, part, i) => out + values[i - 1] + part);
}

/* ---------- Language: English or casual Bahasa Indonesia ---------- */
let isIndonesian = false;

try {
  isIndonesian = localStorage.getItem('saku-lang') === 'id';
} catch (e) {}

/* T(english, indonesian) picks the text for the current language. */
const T = (en, id) => isIndonesian ? id : en;

const INDONESIAN = {
  Pocket: 'Kantong',
  Records: 'Transaksi',
  Accounts: 'Akun',
  Insights: 'Insight',
  Settings: 'Pengaturan',
  All: 'Semua',
  Expense: 'Pengeluaran',
  Income: 'Pemasukan',
  Transfer: 'Transfer',
  'Net worth': 'Total saldo',
  Bank: 'Bank',
  'E-wallet': 'E-wallet',
  Cash: 'Tunai',
  Savings: 'Tabungan',
  Credit: 'Kartu kredit',
  Investment: 'Investasi',
  Other: 'Lainnya',
  Never: 'Tidak berulang',
  Daily: 'Harian',
  Weekly: 'Mingguan',
  'Every 2 Weeks': 'Setiap 2 minggu',
  'Every 3 Weeks': 'Setiap 3 minggu',
  'Every 4 Weeks': 'Setiap 4 minggu',
  Semimonthly: '2 kali sebulan',
  Monthly: 'Bulanan',
  'Every 2 Months': 'Setiap 2 bulan',
  'Every 3 Months': 'Setiap 3 bulan',
  'Every 4 Months': 'Setiap 4 bulan',
  'Every 5 Months': 'Setiap 5 bulan',
  'Every 6 Months': 'Setiap 6 bulan',
  'Every Year': 'Tahunan',
  'Move or delete those records first.': 'Pindahkan atau hapus dulu transaksinya.',
  'Move those to another category first, or rename this one to match another to merge them.': 'Pindahkan dulu ke kategori lain, atau samakan namanya untuk digabung.',
  'Edit those records first, or rename this payee to match another to merge them.': 'Edit dulu transaksinya, atau samakan namanya untuk digabung.',
};

const tr = x => isIndonesian && INDONESIAN[x] || x;
let monthNames;
let dayNames;

function loadDateNames() {
  monthNames = (isIndonesian
    ? 'Januari Februari Maret April Mei Juni Juli Agustus September Oktober November Desember'
    : 'January February March April May June July August September October November December').split(
    ' ',
  );
  dayNames = (isIndonesian ? 'Min Sen Sel Rab Kam Jum Sab' : 'Sun Mon Tue Wed Thu Fri Sat').split(
    ' ',
  );
  document.documentElement.lang = isIndonesian ? 'id' : 'en';
}

loadDateNames();

/* ---------- Dates: local, as YYYY-MM-DD strings ---------- */
const pad2 = n => String(n).padStart(2, '0');
const toDateString = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());

const parseDate = s => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

const today = () => toDateString(new Date());

const addDays = (s, n) => {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return toDateString(d);
};

const daysBetween = (a, b) => Math.round((parseDate(b) - parseDate(a)) / 864e5);

const shortDate = s => {
  const d = parseDate(s);
  return d.getDate() + ' ' + monthNames[d.getMonth()].slice(0, 3);
};

const longDate = s =>
  s === today()
    ? T('Today', 'Hari ini')
    : s === addDays(today(), -1)
    ? T('Yesterday', 'Kemarin')
    : dayNames[parseDate(s).getDay()]
        + ', '
        + shortDate(s)
        + (s.slice(0, 4) === today().slice(0, 4) ? '' : ' ' + s.slice(0, 4));

const formatNumber = n => Math.abs(Math.round(n)).toLocaleString('id-ID');
const HIDDEN_AMOUNT = '••••••';
const formatAmount = n => amountsHidden ? HIDDEN_AMOUNT : formatNumber(n);
const formatRupiah = n => (n < 0 ? '−' : '') + 'Rp ' + formatAmount(n);
let amountsHidden = false;

try {
  amountsHidden = localStorage.getItem('saku-hide') === '1';
} catch (e) {}

let themeChoice = 'light';

try {
  themeChoice = localStorage.getItem('saku-theme') || 'light';
} catch (e) {}

const systemDark = matchMedia('(prefers-color-scheme: dark)');

const applyTheme = () => {
  const d = themeChoice === 'dark' || (themeChoice === 'auto' && systemDark.matches);
  document.documentElement.dataset.saku = d ? 'dark' : 'light';
  let m = document.querySelector('meta[name=theme-color]');
  if (!m) {
    m = document.head.appendChild(document.createElement('meta'));
    m.name = 'theme-color';
  }
  m.content = d ? '#0f1115' : '#f4f5f7';
};

applyTheme();
systemDark.addEventListener?.('change', applyTheme);
document.body.classList.toggle('hide', amountsHidden);

const bigAmountHtml = n => html`
  <i>${n < 0 ? '−' : ''}Rp</i>
  ${
    formatAmount(n).length > 11
      ? `<span style="font-size:.8em">${formatAmount(n)}</span>`
      : formatAmount(n)
  }
`;

const shortAmount = n => {
  if (amountsHidden) return HIDDEN_AMOUNT;
  const a = Math.abs(n);
  const s = n < 0 ? '−' : '';
  const f = (v, u) =>
    s + v.toLocaleString('id-ID', { maximumFractionDigits: v < 100 ? 1 : 0 }) + ' ' + u;
  return (
    a >= 1e9 ? f(a / 1e9, 'M') : a >= 1e6 ? f(a / 1e6, 'jt') : a >= 1e3 ? f(a / 1e3, 'rb') : s + a
  );
};

const newId = () =>
  crypto.randomUUID
    ? crypto.randomUUID()
    : Date.now().toString(36) + Math.random().toString(36).slice(2);
