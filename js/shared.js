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

function recordFeed(l, a, lim = 1e9) {
  if (!l.length) {
    return html`
      <div class="empty">
        <b>${T('Nothing here for', 'Belum ada transaksi di')} ${esc(currentRange().l)}</b>
        ${T('Try another timeframe, or add a record.', 'Ganti periode, atau tambah transaksi.')}
      </div>
    `;
  }
  let h = '';
  let last = '';
  const tot = {};
  l.forEach(t => tot[t.date] = (tot[t.date] || 0) + signedAmount(t, a));

  l.slice(0, lim)
    .forEach(t => {
      if (t.date !== last) {
        h += html`
          ${last ? '</div></div>' : ''}
          <div class="grp">
            <div class="day">
              <span>${longDate(t.date)}</span>
              <span class="${tot[t.date] > 0 ? 'c-in' : tot[t.date] < 0 ? 'c-out' : ''}">
                ${formatAmount(tot[t.date])}
              </span>
            </div>
            <div class="box">
        `;
        last = t.date;
      }
      h += recordRow(t, a);
    });
  h += '</div></div>';

  return (
    h
      + (l.length > lim
        ? html`
            <button class="btn" data-a="more">
              ${
                T(
                  'Show ' + Math.min(100, l.length - lim) + ' more',
                  'Lihat ' + Math.min(100, l.length - lim) + ' lagi',
                )
              }
            </button>
          `
        : '')
  );
}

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

const sampleNote = () =>
  listItems('tx').some(t => !t.dirty)
    ? html`
        <p class="note pad">
          ${
            T(
              'You are looking at sample data. Clear it any time in Settings.',
              'Ini data contoh. Bisa dihapus kapan saja di Pengaturan.',
            )
          }
        </p>
      `
    : '';

const stickyHeader = (h, c = '') => `<div class="fix ${c}">${h}</div>`;
