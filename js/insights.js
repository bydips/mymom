/* Insights page: the Report tab (charts, cash flow, highlights, breakdown) and the Coming up tab.
   The Budget tab is in budget.js. */

let plotPoints = [];
let chartSummary = null;

function summarise() {
  const r = currentRange();
  const now = r.b > today() ? today() : r.b;
  const later = r.a > today();
  const l = recordsBetween(r.a, now);
  const p = previousRange(r);
  const i = sumOfType(l, 'in');
  const o = sumOfType(l, 'out');
  const v = state.metric === 'worth' ? netWorth(now) : state.metric === 'in' ? i : o;
  let cap = '';

  if (later) {
    cap = T('Not started yet', 'Belum mulai');
  } else if (state.metric === 'worth') {
    const c = v - netWorth(addDays(r.a, -1));
    cap =
      c
        ? T(
            `${c < 0 ? 'Down' : 'Up'} ${formatRupiah(Math.abs(c))} in this period`,
            `${c < 0 ? 'Turun' : 'Naik'} ${formatRupiah(Math.abs(c))} di periode ini`,
          )
        : T('No change in this period', 'Tidak ada perubahan');
  } else if (p) {
    const b = sumOfType(recordsBetween(p.a, p.b), state.metric);
    const c = v - b;
    cap =
      b
        ? T(
            `${shortAmount(Math.abs(c))} ${c < 0 ? 'less' : 'more'} than ${p.l}`,
            `${shortAmount(Math.abs(c))} lebih ${c < 0 ? 'sedikit' : 'banyak'} dari ${p.l}`,
          )
        : T(`Nothing recorded for ${p.l}`, `Belum ada transaksi di ${p.l}`);
  } else {
    cap = l.length + T(' records', ' transaksi');
  }
  return { v, cap, i, o, w: netWorth(now) };
}

/* Net worth is a balance line. Income and expense show the amount of each day, week or month. */
function drawPlot() {
  if (!$('#plot')) return;
  state.metric === 'worth' ? drawWorthPlot() : drawAmountsPlot();
}

/* Round steps for the amounts beside the chart, such as 0, 500 rb, 1 jt, 1,5 jt. */
function axisSteps(max) {
  const size = 10 ** Math.floor(Math.log10(max / 4 || 1));
  const step = [1, 2, 2.5, 5, 10].find(k => k * size * 4 >= max) * size;
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
}

function drawAmountsPlot() {
  const s = $('#plot');
  const w = s.clientWidth;
  const h = s.clientHeight;
  const buckets = chartBuckets(currentRange());
  const n = buckets.length;
  const left = amountsHidden ? 28 : 62;
  const right = 28;
  const top = 14;
  const bottom = h - 34;
  const gap = n > 1 ? (w - left - right) / (n - 1) : 0;
  plotPoints = buckets.map((b, i) => ({
    ...b,
    f: b.a > today(),
    v: b.a > today() ? 0 : sumOfType(recordsBetween(b.a, b.b > today() ? today() : b.b), state.metric),
    x: n > 1 ? left + i * gap : (left + w - right) / 2,
  }));
  const shown = plotPoints.filter(p => !p.f);
  const max = Math.max(0, ...shown.map(p => p.v));
  const steps = max ? axisSteps(max) : [0];
  const y = v => bottom - (max ? v / steps[steps.length - 1] : 0) * (bottom - top);
  shown.forEach(p => p.y = y(p.v));

  /* days of one month are labelled 1, 4, 7 ... and the rest 1 Dec, Jan ... */
  const oneMonth = n > 7 && n < 32 && buckets[0].a.slice(0, 7) === buckets[n - 1].b.slice(0, 7);
  const labels = buckets.map(b => oneMonth ? String(+b.a.slice(8)) : b.l);
  const every = Math.ceil((Math.max(...labels.map(l => l.length)) * 7 + 10) / (gap || w));
  const line = shown.map((p, i) => (i ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join('');
  const last = shown[shown.length - 1];

  s.innerHTML = html`
    <defs>
      <linearGradient id="gl" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="currentColor" stop-opacity=".3"/>
        <stop offset="1" stop-color="currentColor" stop-opacity=".06"/>
      </linearGradient>
    </defs>
    ${
      steps
        .map(v => html`
          <path class="grid${v ? '' : ' base'}" d="M${left} ${y(v)}H${w - right}"/>
          ${amountsHidden ? '' : `<text x="${left - 10}" y="${y(v) + 4}" text-anchor="end">${shortAmount(v)}</text>`}
        `)
        .join('')
    }
    ${
      labels
        .map((l, i) => i % every ? '' : `<text x="${plotPoints[i].x}" y="${h - 11}" text-anchor="middle">${l}</text>`)
        .join('')
    }
    ${
      shown.length > 1
        ? html`
            <path d="${line}L${last.x} ${bottom}L${shown[0].x} ${bottom}Z" fill="url(#gl)"/>
            <path class="line" d="${line}"/>
          `
        : ''
    }
    ${
      gap && gap < 6
        ? ''
        : shown.map(p => `<circle cx="${p.x}" cy="${p.y}" r="${gap && gap < 9 ? 2.5 : 3}" fill="currentColor"/>`).join('')
    }
    <g id="cur">
      <path id="cl" stroke="currentColor" stroke-width="1" opacity=".5"/>
      <circle
        id="cc"
        r="6"
        fill="currentColor"
        stroke="currentColor"
        stroke-opacity=".28"
        stroke-width="12"
        style="display:none"/>
    </g>
  `;
}

/* The day, week or month of one point. */
function pointName(p) {
  const end = p.b > today() ? today() : p.b;
  if (p.a === end) return longDate(p.a);
  const d = parseDate(p.a);
  return daysBetween(p.a, p.b) > 6
    ? monthNames[d.getMonth()] + ' ' + d.getFullYear()
    : shortDate(p.a) + ' – ' + shortDate(end);
}

function drawWorthPlot() {
  const s = $('#plot');
  const w = s.clientWidth;
  const h = s.clientHeight;
  const r = currentRange();
  const B = chartBuckets(r);
  const pl = 20;
  const pb = 30;
  const n = B.length;
  plotPoints = B.map((b, i) => ({
    ...b,
    f: b.a > today(),
    v: 0,
    x: n > 1 ? pl + i * (w - 2 * pl) / (n - 1) : w / 2,
  }));
  let o = '';
  const col = 'var(--deep)';

  {
    plotPoints
      .filter(p => !p.f)
      .forEach(p => {
        const e = p.b > today() ? today() : p.b;
        p.v = netWorth(e);
      });
    const q = plotPoints.filter(p => !p.f);

    if (q.length) {
      const w0 = netWorth(addDays(r.a, -1));
      let lo = Math.min(w0, ...q.map(p => p.v));
      let hi = Math.max(w0, ...q.map(p => p.v));
      const e = (hi - lo) * .12 || 1;
      lo -= e;
      hi += e;
      const Y = v => 14 + (1 - (v - lo) / (hi - lo)) * (h - pb - 30);
      const y0 = Y(w0);
      q.forEach(p => p.y = Y(p.v));
      const z = q[q.length - 1];
      const path = q.map((p, i) => (i ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join('');

      o = html`
        <defs>
          <linearGradient id="gl" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style="stop-color:${col}" stop-opacity=".34"/>
            <stop offset="1" style="stop-color:${col}" stop-opacity="0"/>
          </linearGradient>
        </defs>
        ${
          [14, 8]
            .map(k => html`
              <path
                d="M0 ${y0}L${path.slice(1)}"
                fill="none"
                stroke="${col}"
                stroke-width="${k}"
                stroke-linejoin="round"
                opacity=".1"/>
            `)
            .join('')
        }
        <path d="M0 ${y0}L${path.slice(1)}L${z.x} ${h - pb}L0 ${h - pb}Z" fill="url(#gl)"/>
        <path
          d="M0 ${y0}L${path.slice(1)}"
          fill="none"
          stroke="${col}"
          stroke-width="2.5"
          stroke-linejoin="round"
          stroke-linecap="round"/>
        ${
          z.x < w - pl - 2
            ? html`
                <path
                  d="M${z.x} ${z.y}H${w}"
                  stroke="${col}"
                  stroke-width="1.5"
                  stroke-dasharray="2 6"
                  opacity=".6"/>
              `
            : ''
        }
      `;
    }
  }
  const lab = n > 2 ? [0, Math.floor((n - 1) / 2), n - 1] : [...plotPoints.keys()];

  o += lab.map((i, j) => html`
    <text
      x="${j === 0 ? pl : j === lab.length - 1 ? w - pl : plotPoints[i].x}"
      y="${h - 9}"
      text-anchor="${j === 0 ? 'start' : j === lab.length - 1 ? 'end' : 'middle'}">
      ${plotPoints[i].l}
    </text>
  `)
    .join('');
  o += html`
    <g id="cur">
      <path id="cl" stroke="currentColor" stroke-width="1" opacity=".5"/>
      <circle id="cc" r="6" fill="${col}" stroke="${col}" stroke-opacity=".28" stroke-width="12"/>
    </g>
  `;
  s.innerHTML = o;
  const z = plotPoints.filter(p => !p.f).pop();
  if (z) {
    $('#cc').setAttribute('cx', z.x);
    $('#cc').setAttribute('cy', z.y);
  } else {
    $('#cc').style.display = 'none';
  }
}

function scrubPlot(e) {
  const s = $('#plot');
  const x = e.clientX - s.getBoundingClientRect().left;
  const q = plotPoints.filter(p => !p.f);
  if (!q.length) return;
  const p = q.reduce((a, b) => Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a);
  $('#cl').setAttribute('d', `M${p.x} 0V${s.clientHeight - 30}`);
  const c = $('#cc');
  c.style.display = '';
  c.setAttribute('cx', p.x);
  c.setAttribute('cy', p.y);
  $('#hv').innerHTML = bigAmountHtml(p.v);
  $('#hc').textContent =
    state.metric === 'worth'
      ? T('On ', 'Per ') + longDate(p.b > today() ? today() : p.b)
      : pointName(p);
}

const resetPlot = () => {
  if ($('#plot') && chartSummary) {
    $('#hv').innerHTML = bigAmountHtml(chartSummary.v);
    $('#hc').textContent = chartSummary.cap;
    drawPlot();
  }
};

/* ---------- Charts ---------- */
const OTHER_COLOR = '#bdb7c6';
const CHART_COLORS = ['#2a78d6', '#eda100', '#7c4fc4', '#1aa0c8', '#d4619f'];
const METRIC_NAMES = { worth: 'Net worth', in: 'Income', out: 'Expense' };

function donutShares(ty, k) {
  const r = currentRange();
  const l = recordsBetween(r.a, rangeEnd(r));
  const v = ty === 'in' ? 'inn' : 'out';
  const by = Object.values(groupTotals(l.filter(t => t.type === ty), k === 'cat' ? 'top' : k))
    .sort((a, b) => b[v] - a[v]);
  const tot = sumOfType(l, ty);
  const RP = CHART_COLORS;
  const own = id => id && findItem('cat', id) ? categoryLook(findItem('cat', id)).col : OTHER_COLOR;
  const sl =
    k === 'cat'
      ? by.map(x => ({ v: x[v], c: own(x.id) }))
      : by.slice(0, 5).map((x, i) => ({ v: x[v], c: RP[i] }));
  const rest = k === 'cat' ? 0 : by.slice(5).reduce((s, x) => s + x[v], 0);
  if (rest) sl.push({ v: rest, c: OTHER_COLOR });
  let off = 25;

  const arcs = sl.map(x => {
    const q = x.v / tot * 100;
    const g = sl.length > 1 ? Math.min(.9, q / 2) : 0;

    const c = html`
      <circle
        cx="21"
        cy="21"
        r="15.9155"
        fill="none"
        stroke="${x.c}"
        stroke-width="4.6"
        stroke-dasharray="${q - g} ${100 - q + g}"
        stroke-dashoffset="${off}"/>
    `;
    off -= q;
    return c;
  })
    .join('');

  return {
    by,
    tot,
    v,
    col: (x, i) => k === 'cat' ? own(x.id) : RP[i] || OTHER_COLOR,
    arcs: arcs
      || '<circle cx="21" cy="21" r="15.9155" fill="none" stroke="var(--line)" stroke-width="4.6"/>',
    name: x =>
      itemName(k, x.id)
        || (k === 'pay' ? T('No payee', 'Tanpa merchant') : T('No category', 'Tanpa kategori')),
  };
}

const sparkline = ty => {
  const rg = currentRange();
  const B = chartBuckets(rg).filter(b => b.a <= today());
  if (!B.length) return '';
  let max = 0;
  const v = B.map(b => {
    const x = sumOfType(recordsBetween(rg.a, b.b > today() ? today() : b.b), ty);
    max = Math.max(max, x);
    return x;
  });
  const n = v.length;
  const d = [0, ...v]
    .map((x, i) =>
      (i ? 'L' : 'M') + (i / n * 100).toFixed(1) + ' ' + (30 - (max ? x / max : 0) * 26).toFixed(1))
    .join('');

  return html`
    <svg class="spk" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true">
      <path d="${d}L100 32L0 32Z" fill="currentColor" opacity=".14"/>
      <path
        d="${d}"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        vector-effect="non-scaling-stroke"
        stroke-linejoin="round"/>
    </svg>
  `;
};

const highlightRow = (icon, tone, t, sub, val, act = '') => {
  const tag = act ? 'button' : 'div';
  return html`
    <${tag} class="hlr" ${act}>
      <span class="hi ${tone}">${iconSvg(icon)}</span>
      <span class="t"><b>${t}</b><small>${sub}</small></span>
      <span class="hv">${val}</span>
    </${tag}>
  `;
};

/* Months from one day to another, where part of a month counts as part: 1 Jan to 15 Apr is 3.5. */
function monthsBetween(from, to) {
  const place = (date, extra) => {
    const d = parseDate(date);
    const length = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    return d.getFullYear() * 12 + d.getMonth() + (d.getDate() - 1 + extra) / length;
  };
  return place(to, 1) - place(from, 0);
}

function findHighlights() {
  const rg = currentRange();
  const end = rangeEnd(rg);
  const l = recordsBetween(rg.a, end);
  const i = sumOfType(l, 'in');
  const o = sumOfType(l, 'out');
  const p = previousRange(rg);
  const o2 = [];
  if (!l.some(t => t.type !== 'move')) return o2;

  if (i || o) {
    o2.push(
      i >= o
        ? highlightRow(
            'wallet',
            'good',
            i
              ? T(
                  `You kept ${Math.round((i - o) / i * 100)}% of income`,
                  `Tersisa ${Math.round((i - o) / i * 100)}% dari pemasukan`,
                )
              : T('Nothing spent yet', 'Belum ada pengeluaran'),
            T('Income minus expense', 'Pemasukan dikurangi pengeluaran'),
            shortAmount(i - o),
          )
        : highlightRow(
            'wallet',
            'bad',
            T('Spending is above income', 'Pengeluaran melebihi pemasukan'),
            T('Expense minus income', 'Pengeluaran dikurangi pemasukan'),
            shortAmount(o - i),
          ),
    );
  }
  const cats = Object.values(groupTotals(l.filter(t => t.type === 'out'), 'top')).sort((a, b) =>
    b.out - a.out);

  if (cats[0] && cats[0].id && findItem('cat', cats[0].id)) {
    o2.push(
      highlightRow(
        'pie',
        'warn',
        T(
          `${esc(itemName('cat', cats[0].id))} costs the most`,
          `Pengeluaran terbesar: ${esc(itemName('cat', cats[0].id))}`,
        ),
        T(
          `${Math.round(cats[0].out / o * 100)}% of your spending`,
          `${Math.round(cats[0].out / o * 100)}% dari total pengeluaran`,
        ),
        shortAmount(cats[0].out),
        `data-a="ent" data-k="cat" data-v="${cats[0].id}"`,
      ),
    );
  }

  if (p) {
    const was = groupTotals(recordsBetween(p.a, p.b).filter(t => t.type === 'out'), 'top');
    const up = cats.filter(c => c.id && findItem('cat', c.id))
      .map(c => ({ c, d: c.out - (was[c.id] ? was[c.id].out : 0) }))
      .sort((a, b) => b.d - a.d)[0];

    if (up && up.d > 0) {
      o2.push(
        highlightRow(
          'bolt',
          'bad',
          T(`${esc(itemName('cat', up.c.id))} went up`, `${esc(itemName('cat', up.c.id))} naik`),
          T(`Compared with ${p.l}`, `Dibanding ${p.l}`),
          '+' + shortAmount(up.d),
          `data-a="ent" data-k="cat" data-v="${up.c.id}"`,
        ),
      );
    }
  }
  const big = l.filter(t => t.type === 'out').sort((a, b) => b.amt - a.amt)[0];

  if (big) {
    o2.push(
      highlightRow(
        'tag',
        'info',
        T('Largest payment', 'Transaksi terbesar'),
        `${esc(itemName('pay', big.pay) || itemName('cat', big.cat) || tr('Expense'))}, ${shortDate(big.date)}`,
        shortAmount(big.amt),
        `data-a="tx" data-v="${big.id}"`,
      ),
    );
  }
  const days = daysBetween(rg.a, end) + 1;

  if (o && days > 1) {
    o2.push(
      highlightRow(
        'cale',
        'info',
        T('Daily spending', 'Pengeluaran per hari'),
        T(`Average over ${days} days`, `Rata-rata dari ${days} hari`),
        shortAmount(o / days),
      ),
    );
  }

  if (o && days > 31) {
    const months = monthsBetween(rg.a, end);
    const n = months.toLocaleString(isIndonesian ? 'id-ID' : 'en-US', { maximumFractionDigits: 1 });

    o2.push(
      highlightRow(
        'grid',
        'info',
        T('Monthly spending', 'Pengeluaran per bulan'),
        T(`Average over ${n} ${n === '1' ? 'month' : 'months'}`, `Rata-rata dari ${n} bulan`),
        shortAmount(o / months),
      ),
    );
  }
  return o2;
}

function upcomingRecords() {
  const o = [];
  listItems('tx').forEach(t => {
    if (t.date > today()) {
      o.push({ t, date: t.date });
    } else if (t.rep) {
      const d = nextRepeatDate(t.date, t.rep, t.rd);
      if (d > today()) o.push({ t, date: d });
    }
  });
  return o.sort((a, b) => a.date.localeCompare(b.date));
}

/* Icon colours: red for expenses, green for income, blue for transfers. */
const TYPE_TONES = { out: 'bad', in: 'good', move: 'info' };

const upcomingName = t =>
  itemName('pay', t.pay)
    || itemName('cat', t.cat)
    || (t.type === 'move' ? 'Transfer' : T('Record', 'Catatan'));

const upcomingKind = t =>
  t.rep ? tr(REPEAT_NAMES[t.rep]).toLowerCase() : T('one time', 'sekali saja');

/* Adds the year when it is not this year, since the list can reach a year ahead. */
const upcomingDate = date =>
  shortDate(date) + (date.slice(0, 4) === today().slice(0, 4) ? '' : ' ' + date.slice(0, 4));

/* Top of the Coming up and Stopped sheets: who and how much, then a line with an icon for each detail. */
function scheduledSummary(t, date, when) {
  const move = t.type === 'move';
  const category = findItem('cat', t.cat);
  const payee = findItem('pay', t.pay);
  const look = payee ? payeeLook(payee) : categoryLook(category);
  const balance = id => T('Balance ', 'Saldo ') + formatRupiah(accountBalance(findItem('acc', id)));

  const line = (icon, label, value, extra = '') => html`
    <div>
      <dt>${iconSvg(icon)}${label}</dt>
      <dd>${value}${extra ? `<small>${extra}</small>` : ''}</dd>
    </div>
  `;

  return html`
    <div class="plan-top">
      ${move ? `<span class="av mv">${iconSvg('swap')}</span>` : emojiTile(look)}
      <b class="plan-name">${esc(upcomingName(t))}</b>
      <span class="plan-when">${when}</span>
      <span class="plan-amount c-${t.type}">${formatRupiah(t.amt)}</span>
    </div>
    <dl class="plan-facts">
      ${line('cale', T('Date', 'Tanggal'), longDate(date))}
      ${line('rep', T('Repeats', 'Berulang'), t.rep ? tr(REPEAT_NAMES[t.rep]) : T('One time', 'Sekali saja'))}
      ${line('wallet', move ? T('From', 'Dari') : T('Account', 'Akun'), esc(accountName(t.acc)), balance(t.acc))}
      ${move ? line('arr', T('To', 'Ke'), esc(accountName(t.to)), balance(t.to)) : ''}
      ${
        !move && category
          ? line('tag', T('Category', 'Kategori'), esc(category.name), tr(t.type === 'in' ? 'Income' : 'Expense'))
          : ''
      }
      ${t.note ? line('edit', T('Note', 'Catatan'), esc(t.note)) : ''}
    </dl>
  `;
}

function upcomingSheet(id) {
  const { t, date } = upcomingRecords().find(x => x.t.id === id);
  const days = daysBetween(today(), date);

  openSheet(mainSheet, T('Coming up', 'Akan datang'), html`
    <div class="db">
      ${scheduledSummary(t, date, days === 1 ? T('Tomorrow', 'Besok') : T(`In ${days} days`, `${days} hari lagi`))}
      <button class="row" data-a="upcomingEdit" data-v="${id}">
        <span class="av">${iconSvg('edit')}</span>
        <span class="t">
          <b>Edit</b>
          <small style="white-space:normal">
            ${
              t.rep
                ? T('This one and the ones after it. Past records stay', 'Yang ini dan seterusnya. Catatan lama tetap ada')
                : T('Change the amount, date or anything else', 'Ubah nominal, tanggal, atau lainnya')
            }
          </small>
        </span>
      </button>
      <button class="row danger" data-a="upcomingStop" data-v="${id}">
        <span class="av">${iconSvg(t.rep ? 'x' : 'trash')}</span>
        <span class="t">
          <b>
            ${t.rep ? T('Stop repeating', 'Berhenti mengulang') : T('Cancel this record', 'Batalkan transaksi ini')}
          </b>
          <small style="white-space:normal">
            ${
              t.rep
                ? T('It won’t be added again. Past records stay', 'Tidak akan ditambahkan lagi. Catatan lama tetap ada')
                : T('Removes it before it happens', 'Dihapus sebelum terjadi')
            }
          </small>
        </span>
      </button>
    </div>
  `);
}

function editUpcoming(id) {
  const { t, date } = upcomingRecords().find(x => x.t.id === id);
  t.date === date ? editRecord(id) : editNextRepeat(t, date);
}

/* A record already saved with a future date is removed. Otherwise its latest record just stops repeating. */
function stopUpcoming(id) {
  const t = findItem('tx', id);
  rememberForUndo();
  t.date > today() ? removeItem('tx', id) : putItem('tx', { id, rep: '' });
  finishChange(
    t.rep ? T('Stopped repeating', 'Berhenti mengulang') : T('Record cancelled', 'Transaksi dibatalkan'),
  );
}

const backToInsights = () => html`
  <button
    class="ib"
    style="margin-left:-12px"
    data-a="det"
    data-v=""
    aria-label="${T('Back to insights', 'Kembali ke Insight')}">
    ${iconSvg('l')}
  </button>
`;

const chartFigure = (h, name) => html`
  <small>${name}</small>
  <div class="big c-${state.metric}" id="hv">${bigAmountHtml(h.v)}</div>
  <small id="hc">${h.cap}</small>
`;

const INSIGHTS_TABS = [
  ['report', 'Report', 'Laporan'],
  ['upcoming', 'Coming up', 'Akan datang'],
  ['budget', 'Budget', 'Budget'],
];

/* Title and tabs, with the timeframe or month bar of the open tab below them. */
const insightsHeader = (bar = '') => stickyHeader(html`
  <div class="pad">
    ${pageHeader(tr('Insights'), installButton())}
    <div class="seg page-tabs">
      ${
        INSIGHTS_TABS
          .map(([k, en, id]) => html`
            <button data-a="insightsTab" data-v="${k}" aria-pressed="${state.insightsTab === k}">
              ${T(en, id)}
            </button>
          `)
          .join('')
      }
    </div>
    ${bar}
  </div>
`);

function insightsPage() {
  if (state.insightsTab === 'upcoming') return insightsHeader() + upcomingTab();
  if (state.insightsTab === 'budget') {
    return insightsHeader(budgetCategories().length ? budgetMonthBar() : '') + budgetTab();
  }
  return reportTab();
}

function upcomingTab() {
  const list = upcomingRecords();
  const stopped = stoppedSection();
  if (!list.length && !stopped) {
    return html`
      <div class="pad">
        <div class="empty">
          <b>${T('Nothing coming up', 'Belum ada yang akan datang')}</b>
          ${
            T(
              'Repeating records and records with a future date show up here.',
              'Transaksi berulang dan yang bertanggal nanti akan muncul di sini.',
            )
          }
        </div>
      </div>
    `;
  }

  return html`
    <div class="pad">
      ${stopped}
      ${stopped && list.length ? `<div class="hd"><h2>${T('Coming up', 'Akan datang')}</h2></div>` : ''}
      <div class="hls${stopped ? '' : ' after-tabs'}" ${list.length ? '' : 'hidden'}>
        ${
          list
            .map(({ t, date }) => highlightRow(
              t.rep ? 'rep' : 'cale',
              TYPE_TONES[t.type],
              esc(upcomingName(t)),
              upcomingDate(date) + ', ' + upcomingKind(t),
              shortAmount(t.amt) + iconSvg('r'),
              `data-a="upcoming" data-v="${t.id}"`,
            ))
            .join('')
        }
      </div>
    </div>
  `;
}

/* Net worth, cash flow and highlights, or one full-page chart when state.chart is set. */
function reportTab() {
  state.metric = state.chart || 'worth';
  chartSummary = summarise();
  const h = chartSummary;
  const rg = currentRange();
  const name = tr(METRIC_NAMES[state.metric]);
  const svg = `<svg id="plot" role="img" aria-label="${name}, ${esc(rg.l)}"></svg>`;

  if (state.chart) {
    return (
      stickyHeader(html`
        <div class="pad">
          <div class="bar"><div>${backToInsights()}<h1>${name}</h1></div></div>
          ${timeframeBar()}
        </div>
      `)
        + html`
          <section class="field m-${state.metric}">
            <div class="pad"><div style="margin-top:14px">${chartFigure(h, name)}</div></div>
            ${svg}
          </section>
          ${breakdownHtml(state.chart)}
        `
    );
  }
  const f = findHighlights();

  const flowCard = ty => {
    const v = ty === 'in' ? h.i : h.o;

    return html`
      <button
        class="cf ${ty}"
        data-a="det"
        data-v="${ty}"
        aria-label="${tr(METRIC_NAMES[ty])} ${formatRupiah(v)}, ${T('see chart', 'lihat grafik')}">
        <span class="cfh">${tr(METRIC_NAMES[ty])}${iconSvg('r')}</span>
        <b>${formatRupiah(v)}</b>
        ${sparkline(ty)}
      </button>
    `;
  };

  return (
    insightsHeader(timeframeBar())
      + html`
        <section class="field mini m-worth">
          <div class="pad"><div style="margin-top:14px">${chartFigure(h, name)}</div></div>
          ${svg}
        </section>
        <div class="pad">
          <div class="hd"><h2>${T('Cash flow', 'Arus kas')}</h2></div>
          <div class="cfs">${flowCard('in')}${flowCard('out')}</div>
          <div class="hd"><h2>${T('Highlights', 'Ringkasan')}</h2></div>
          ${
            f.length
              ? `<div class="hls">${f.join('')}</div>`
              : html`
                  <div class="empty">
                    <b>${T('Nothing to report for', 'Belum ada ringkasan di')} ${esc(rg.l)}</b>
                    ${
                      T(
                        'Add a record or try another timeframe.',
                        'Tambah transaksi atau ganti periode.',
                      )
                    }
                  </div>
                `
          }
        </div>
      `
  );
}

function breakdownHtml(ty) {
  const k = state.breakdownBy;
  const d = donutShares(ty, k);
  const r = currentRange();
  const n = d.by.length;
  const w =
    k === 'pay'
      ? T(n === 1 ? 'payee' : 'payees', 'merchant')
      : T(n === 1 ? 'category' : 'categories', 'kategori');

  return html`
    <div class="pad">
      ${
        d.tot
          ? html`
              <div class="box share-chart">
                <div class="dn big-dn">
                  <svg
                    viewBox="0 0 42 42"
                    role="img"
                    aria-label="${T('Share of', 'Porsi')} ${tr(METRIC_NAMES[ty]).toLowerCase()}">
                    ${d.arcs}
                  </svg>
                  <div><b>${n}</b><small>${w}</small></div>
                </div>
              </div>
              <div class="hd">
                <h2>${k === 'pay' ? T('Payees', 'Merchant') : T('Categories', 'Kategori')}</h2>
                <button class="lk" data-a="bm" data-v="${k === 'cat' ? 'pay' : 'cat'}">
                  ${k === 'cat' ? T('By payee', 'Per merchant') : T('By category', 'Per kategori')} ${
                    iconSvg('swap')
                  }
                </button>
              </div>
              ${k === 'pay' ? '<div class="box">' : ''}
              ${
                d.by
                  .map((x, i) => {
                    const line = (x, name, extra, dot, hue) => {
                      const p = x[d.v] / d.tot * 100;

                      return html`
                        <button
                          class="row share${extra}"
                          data-a="ent"
                          data-k="${k}"
                          data-v="${x.id}">
                          ${dot ? `<i class="sw" style="background:${hue}"></i>` : ''}
                          <span class="t">
                            <b>${esc(name)}</b>
                            <small>
                              ${x.n} ${T('record' + (x.n === 1 ? '' : 's'), 'transaksi')}
                            </small>
                          </span>
                          <span class="n c-${ty}">
                            ${formatAmount(x[d.v])}
                            <small>${p < 1 ? T('under 1', '<1') : Math.round(p)}%</small>
                          </span>
                          <span class="pb" aria-hidden="true">
                            <i style="width:${Math.min(100, p)}%;background:${hue}"></i>
                          </span>
                        </button>
                      `;
                    };

                    const sub =
                      k === 'cat' && x.id
                        ? Object.values(
                            groupTotals(
                              recordsBetween(r.a, rangeEnd(r)).filter(t =>
                                t.type === ty && t.cat !== x.id && topCategoryId(t.cat) === x.id),
                              'cat',
                            ),
                          )
                            .sort((a, b) => b[d.v] - a[d.v])
                        : [];

                    return html`
                      <div class="fam${k === 'pay' ? '' : ' box'}">
                        ${line(x, d.name(x), '', 1, d.col(x, i))}
                        ${
                          sub.map((y, j) => line(
                            y,
                            itemName('cat', y.id),
                            childClass({ kid: 1, last: j === sub.length - 1 }),
                            0,
                            d.col(y, i),
                          ))
                            .join('')
                        }
                      </div>
                    `;
                  })
                  .join('')
              }
              ${k === 'pay' ? '</div>' : ''}
            `
          : html`
              <div class="empty">
                <b>
                  ${
                    T(
                      'No ' + METRIC_NAMES[ty].toLowerCase() + ' for',
                      'Belum ada ' + tr(METRIC_NAMES[ty]).toLowerCase() + ' di',
                    )
                  } ${esc(r.l)}
                </b>
                ${T('Try another timeframe.', 'Coba ganti periode.')}
              </div>
            `
      }
    </div>
  `;
}
