/* Pieces used by several pages: header, timeframe bar, search and the record list. */

const pageHeader = (t, x = '') => `<div class="bar"><h1>${t}</h1><div>${x}</div></div>`;
const latestDate = () => listItems('tx').reduce((m, t) => t.date > m ? t.date : m, today());
const rangeEnd = r => r.b > today() ? today() : r.b;

const timeframeBar = () => {
  const r = currentRange();

  return html`
    <div class="tf">
      <button
        class="ib"
        data-a="step"
        data-v="-1"
        aria-label="${T('Previous period', 'Periode sebelumnya')}" ${canStep() ? '' : 'disabled'}>
        ${iconSvg('l')}
      </button>
      <button class="mid" data-a="tf">${r.l}${iconSvg('d')}</button>
      <button
        class="ib"
        data-a="step"
        data-v="1"
        aria-label="${T('Next period', 'Periode berikutnya')}" ${
          canStep() && r.b < latestDate() ? '' : 'disabled'
        }>
        ${iconSvg('r')}
      </button>
    </div>
  `;
};

const initials = n => esc(n.split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase());

function recordRow(t, a) {
  const c = findItem('cat', t.cat);
  const mv = t.type === 'move';
  const f = mv && !a ? t.amt : signedAmount(t, a);
  const p = itemName('pay', t.pay);

  return html`
    <button class="row" data-a="tx" data-v="${t.id}">
      ${
        mv
          ? `<span class="av mv">${iconSvg('swap')}</span>`
          : (t.pay && findItem('pay', t.pay)
              ? emojiTile(payeeLook(findItem('pay', t.pay)))
              : colorDot(categoryLook(c).col))
      }
      <span class="t">
        <b>
          ${
            mv
              ? html`
                  ${esc(accountName(t.acc))} <span
                    class="arr"
                    role="img"
                    aria-label="${T('to', 'ke')}">
                    ${iconSvg('arr')}
                  </span> ${esc(accountName(t.to))}
                `
              : esc(p || (c ? c.name : T('No payee', 'Tanpa merchant')))
          }
        </b>
        <small>
          ${
            esc(
              [
                mv ? 'Transfer' : accountName(t.acc),
                t.date > today() ? T('Upcoming', 'Terjadwal') : '',
                t.note,
              ]
                .filter(Boolean)
                .join(', '),
            )
          }
          ${
            t.rep
              ? ` <span class="rm" role="img" aria-label="${T('Repeats', 'Berulang')} ${tr(REPEAT_NAMES[t.rep]).toLowerCase()}">${iconSvg('rep')}</span>`
              : ''
          }
        </small>
      </span>
      <span class="n c-${mv ? 'move' : t.type}">${formatAmount(f)}</span>
    </button>
  `;
}

/* ---------- Record list: draws 100 records, then 100 more each time the loader is almost in view ---------- */
const FEED_STEP = 100;

/* The list on the page and the one in the detail sheet: records, account, daily totals, number shown. */
const feeds = {};

function recordFeed(records, account, shown = FEED_STEP, place = 'page') {
  if (!records.length) {
    return html`
      <div class="empty">
        <b>${T('Nothing here for', 'Belum ada transaksi di')} ${esc(currentRange().l)}</b>
        ${T('Try another timeframe, or add a record.', 'Ganti periode, atau tambah transaksi.')}
        ${
          !listItems('tx').length && !practice && canPractice()
            ? `<button class="ch practice-offer" data-a="practice">${T('Show me how', 'Tunjukkan caranya')}</button>`
            : ''
        }
      </div>
    `;
  }
  const totals = {};
  records.forEach(t => totals[t.date] = (totals[t.date] || 0) + signedAmount(t, account));
  feeds[place] = { records, account, totals, shown };

  return feedDays(feeds[place], 0, shown)
    + (records.length > shown
      ? html`
          <div
            class="loader"
            data-place="${place}"
            role="img"
            aria-label="${T('Loading more records', 'Memuat transaksi lain')}">
          </div>
        `
      : '');
}

/* Records from one position to another, grouped by day. */
function feedDays({ records, account, totals }, from, to) {
  const days = {};
  records.slice(from, to).forEach(t => (days[t.date] ||= []).push(t));

  return Object.entries(days)
    .map(([date, list]) => {
      const total = totals[date];
      return html`
        <div class="grp" data-date="${date}">
          <div class="day">
            <span>${longDate(date)}</span>
            <span class="${total > 0 ? 'c-in' : total < 0 ? 'c-out' : ''}">${formatAmount(total)}</span>
          </div>
          <div class="box">${list.map(t => recordRow(t, account)).join('')}</div>
        </div>
      `;
    })
    .join('');
}

function loadMoreRecords(loader) {
  const { place } = loader.dataset;
  const feed = feeds[place];
  const from = feed.shown;
  feed.shown += FEED_STEP;
  if (place === 'page') state.listLimit = feed.shown;

  const lastDay = loader.previousElementSibling;
  loader.insertAdjacentHTML('beforebegin', feedDays(feed, from, feed.shown));

  /* a day split between two steps becomes one group again */
  const firstNew = lastDay.nextElementSibling;
  if (firstNew.dataset.date === lastDay.dataset.date) {
    lastDay.querySelector('.box').append(...firstNew.querySelector('.box').children);
    firstNew.remove();
  }
  if (feed.shown >= feed.records.length) loader.remove();
}

/* "capture" also catches scrolling inside the sheets */
document.addEventListener(
  'scroll',
  () => document.querySelectorAll('.loader').forEach(loader => {
    if (loader.getBoundingClientRect().top < innerHeight + 200) loadMoreRecords(loader);
  }),
  { capture: true, passive: true },
);

const groupTotals = (l, k) => {
  const o = {};
  l.forEach(t => {
    if (t.type === 'move') return;
    const i = (k === 'top' ? topCategoryId(t.cat) : t[k]) || '';
    (o[i] = o[i] || { id: i, v: 0, n: 0, out: 0, inn: 0 }).n++;
    o[i].v += signedAmount(t);
    t.type === 'in' ? o[i].inn += t.amt : o[i].out += t.amt;
  });
  return o;
};

const searchBox = (id, v, ph) => html`
  <label class="se">
    ${iconSvg('find')}
    <input
      id="${id}"
      value="${esc(v)}"
      placeholder="${ph}"
      aria-label="${ph}"
      autocomplete="off"
      enterkeyhint="search">
    <button
      class="ib"
      data-a="clr"
      data-v="${id}"
      aria-label="${T('Clear', 'Hapus')}" ${v ? '' : 'hidden'}>
      ${iconSvg('x')}
    </button>
  </label>
`;

/* Top of Settings, while there are dummy records: two ways to start with your own. */
const startBanner = () => {
  if (!listItems('tx').some(isDummyRecord)) return '';
  const own = ownRecords().length;

  const choice = (action, icon, title, text) => html`
    <button data-a="${action}">
      ${iconSvg(icon)}
      <b>${title}</b>
      <small>${text}</small>
    </button>
  `;

  return html`
    <section class="infobox notice start" aria-labelledby="start-title">
      <b id="start-title">${T('Ready to record your own money?', 'Siap mencatat uangmu sendiri?')}</b>
      ${
        own
          ? T(
              `You’re still using dummy data. Both choices remove everything here, including the ${own === 1 ? 'record' : formatNumber(own) + ' records'} you added.`,
              `Kamu masih memakai data contoh. Kedua pilihan ini menghapus semuanya, termasuk ${formatNumber(own)} transaksi yang kamu tambahkan.`,
            )
          : T(
              'These are dummy records, so you can look around first. Choose how to start, and they’ll be removed.',
              'Ini data contoh, supaya kamu bisa lihat-lihat dulu. Pilih cara mulai, nanti data contohnya dihapus.',
            )
      }
      <div class="start-choices">
        ${
          choice(
            'wask',
            'trash',
            T('Wipe data', 'Hapus data'),
            T('Start empty and add your own', 'Mulai kosong, isi sendiri'),
          )
        }
        ${
          choice(
            'templateLoad',
            'list',
            T('Load template', 'Isi template'),
            T('With accounts and categories', 'Sudah ada akun dan kategori'),
          )
        }
      </div>
    </section>
  `;
};

const stickyHeader = (h, c = '') => `<div class="fix ${c}">${h}</div>`;
