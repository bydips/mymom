/* Records page. */

function filteredRecords() {
  const r = currentRange();
  const q = state.search.trim().toLowerCase();
  const qn = q.replace(/\D/g, '');

  return recordsBetween(r.a, r.b)
    .filter(t =>
      (state.typeFilter === 'all' || t.type === state.typeFilter)
        && (!q
          || [
            itemName('pay', t.pay),
            itemName('cat', t.cat),
            accountName(t.acc),
            accountName(t.to),
            t.note,
          ]
            .join(' ')
            .toLowerCase()
            .includes(q)
          || (qn && /^[\d.,]+$/.test(q) && String(t.amt).includes(qn))))
    .sort(newestFirst);
}

const recordsListHtml = () => {
  const l = filteredRecords();
  const f = state.search.trim() || state.typeFilter !== 'all' || 0;

  return (
    (f
      ? html`
          <p style="padding-top:12px;font-weight:600">
            ${T(l.length + ' match' + (l.length === 1 ? '' : 'es'), l.length + ' ketemu')}
          </p>
        `
      : '')
      + recordFeed(l, '', state.listLimit)
  );
};

const recordsPage = () => html`
  ${
    stickyHeader(html`
      <div class="pad">
        ${pageHeader(tr('Records'), installButton())}
        <div class="hc">
          ${timeframeBar()}
          ${
            searchBox(
              'q',
              state.search,
              T('Payee, category, note or amount', 'Cari merchant, kategori, atau nominal'),
            )
          }
        </div>
      </div>
      <div class="fl pad">
        ${
          [['all', 'All'], ['out', 'Expense'], ['in', 'Income'], ['move', 'Transfer']]
            .map(([k, n]) => html`
              <button
                class="ch"
                data-a="type"
                data-v="${k}"
                aria-pressed="${state.typeFilter === k}">
                ${tr(n)}
              </button>
            `)
            .join('')
        }
      </div>
    `)
  }
  <div class="pad">${damagedNote()}${stoppedNote()}${backupNote()}</div>
  <div class="pad" id="lst">${recordsListHtml()}</div>
  ${sampleNote()}
`;
