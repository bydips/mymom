/* Detail sheet for one category, payee or account, with bars per period. */

/* detail for payee, category or account */
/* bars that split the selected timeframe */
function periodBars(r, hit, acc) {
  const n = daysBetween(r.a, r.b) + 1;
  const unit = n <= 7 ? 'day' : n <= 45 ? 'week' : n <= 750 ? 'month' : 'year';
  const out = [];
  let a = r.a;

  while (a <= r.b) {
    const d = parseDate(a);
    const y = d.getFullYear();
    const m = d.getMonth();
    let b =
      unit === 'day'
        ? a
        : unit === 'week'
        ? addDays(a, 6)
        : unit === 'month'
        ? toDateString(new Date(y, m + 1, 0))
        : toDateString(new Date(y, 11, 31));
    if (b > r.b) b = r.b;
    const f = a > today();

    const l =
      unit === 'day'
        ? dayNames[d.getDay()]
        : unit === 'week'
        ? (a === b ? String(d.getDate()) : d.getDate() + '–' + parseDate(b).getDate())
        : unit === 'month'
        ? monthNames[m].slice(0, 3)
            + (r.a.slice(0, 4) !== r.b.slice(0, 4) ? ' ' + String(y).slice(2) : '')
        : String(y);

    out.push({
      l,
      f,
      a,
      b,
      v: f
          ? 0
          : acc
          ? accountBalance(acc, b > today() ? today() : b)
          : Math.abs(recordsBetween(a, b).filter(hit).reduce((s, t) => s + signedAmount(t), 0)),
    });
    a = addDays(b, 1);
  }
  return [unit, out];
}

/* second insight: what stands out between the bars */
const median = a => {
  const s = [...a].sort((x, y) => x - y);
  const n = s.length;
  return n ? (s[(n - 1) >> 1] + s[n >> 1]) / 2 : 0;
};

function findPattern(unit, ms, hit, k) {
  const first = listItems('tx').reduce((m, t) => t.date < m ? t.date : m, today());

  const whole = m =>
    m.b < today()
      && m.b >= first
      && (unit === 'day'
        || (unit === 'week'
          ? daysBetween(m.a, m.b) === 6
          : parseDate(m.a).getDate() === 1
              && parseDate(addDays(m.b, 1)).getDate() === 1
              && (unit === 'month'
                || parseDate(m.a).getMonth() === 0 && parseDate(m.b).getMonth() === 11)));

  const q = ms.filter(whole);
  const U = T(unit, { day: 'hari', week: 'minggu', month: 'bulan', year: 'tahun' }[unit]);
  const name = m =>
    unit === 'week' ? T('Week ', 'Minggu ') + m.l : unit === 'day' ? shortDate(m.a) : m.l;
  const none = { text: '', at: null };
  if (q.length < 2) return none;

  if (k === 'acc') {
    const c = q.slice(1)
      .map((m, i) => ({ m, d: m.v - q[i].v }))
      .sort((a, b) => Math.abs(b.d) - Math.abs(a.d))[0];

    return (
      c.d
        ? {
            text: T(
              `${name(c.m)} moved most: ${c.d > 0 ? 'up' : 'down'} ${shortAmount(Math.abs(c.d))}`,
              `${name(c.m)} paling berubah: ${c.d > 0 ? 'naik' : 'turun'} ${shortAmount(Math.abs(c.d))}`,
            ),
            at: c.m,
          }
        : { text: T('No change between periods', 'Stabil, tidak ada perubahan'), at: null }
    );
  }
  const v = q.map(m => m.v);
  const paid = v.filter(x => x > 0).length;
  if (!paid) return none;

  if (paid <= v.length / 2) {
    return (
      unit === 'week' || unit === 'day'
        ? none
        : {
            text: T(
              `Only paid in ${paid} of ${v.length} ${unit}s`,
              `Hanya ada di ${paid} dari ${v.length} ${U}`,
            ),
            at: null,
          }
    );
  }

  if (q.length < 3) {
    const d = v[1] - v[0];

    return {
      text: d
          ? T(
              `${name(q[1])} is ${shortAmount(Math.abs(d))} ${d > 0 ? 'higher' : 'lower'} than ${name(q[0])}`,
              `${name(q[1])} ${d > 0 ? 'lebih besar' : 'lebih kecil'} ${shortAmount(Math.abs(d))} dari ${name(q[0])}`,
            )
          : T('Same amount both times', 'Jumlahnya sama'),
      at: null,
    };
  }
  const usual = median(v);
  const spread = median(v.map(x => Math.abs(x - usual)));
  const limit = Math.max(usual * .05, spread * 2);
  const odd = q.filter(m => Math.abs(m.v - usual) > limit)
    .sort((a, b) => Math.abs(b.v - usual) - Math.abs(a.v - usual))[0];
  const t = v.slice(-4);
  if (t.length === 4 && t.every((x, i) => !i || x > t[i - 1] * 1.02)) {
    return { text: T(`Rising 3 ${unit}s in a row`, `Naik 3 ${U} berturut-turut`), at: null };
  }
  if (t.length === 4 && t.every((x, i) => !i || x < t[i - 1] * .98)) {
    return { text: T(`Falling 3 ${unit}s in a row`, `Turun 3 ${U} berturut-turut`), at: null };
  }

  if (!odd) {
    return {
      text: v.every(x => Math.abs(x - usual) <= usual * .05)
          ? T(
              `Steady at about ${shortAmount(usual)} a ${unit}`,
              `Konsisten sekitar ${shortAmount(usual)} per ${U}`,
            )
          : T(
              `Usually about ${shortAmount(usual)} a ${unit}`,
              `Biasanya sekitar ${shortAmount(usual)} per ${U}`,
            ),
      at: null,
    };
  }
  const up = odd.v > usual;
  const by = k === 'pay' ? 'cat' : 'pay';

  const sums = m => {
    const o = {};
    recordsBetween(m.a, m.b)
      .filter(hit)
      .forEach(t => o[t[by] || ''] = (o[t[by] || ''] || 0) + Math.abs(signedAmount(t)));
    return o;
  };

  const all = q.map(sums);
  const mine = sums(odd);
  const ids = [...new Set(all.flatMap(Object.keys))];
  const why = ids.map(id => ({
    id,
    now: mine[id] || 0,
    d: (mine[id] || 0) - median(all.map(o => o[id] || 0)),
  }))
    .filter(x => up ? x.d > 0 : x.d < 0)
    .sort((a, b) => Math.abs(b.d) - Math.abs(a.d))[0];
  const who = why && itemName(by, why.id);

  const reason =
    !who
      ? ''
      : up
      ? (all.filter(o => o[why.id]).length === 1
          ? T(`, ${esc(who)} only then`, `, hanya dari ${esc(who)}`)
          : T(`, mostly ${esc(who)}`, `, terutama ${esc(who)}`))
      : why.now
      ? T(`, less on ${esc(who)}`, `, ${esc(who)} berkurang`)
      : T(`, no ${esc(who)}`, `, tanpa ${esc(who)}`);
  return {
    text: T(
      `${name(odd)} is ${shortAmount(Math.abs(odd.v - usual))} ${up ? 'higher' : 'lower'} than usual${reason}`,
      `${name(odd)} ${up ? 'lebih besar' : 'lebih kecil'} ${shortAmount(Math.abs(odd.v - usual))} dari biasanya${reason}`,
    ),
    at: odd,
  };
}

function compareWithPrevious(r, hit, now) {
  const p = previousRange(r);
  if (!p) return '';
  const was = Math.abs(
    recordsBetween(p.a, p.b).filter(hit).reduce((s, t) => s + signedAmount(t), 0),
  );
  if (!was) return '';
  const d = now - was;

  return html`
    <span>
      ${
        d
          ? T(
              shortAmount(Math.abs(d)) + (d > 0 ? ' more' : ' less') + ' than',
              shortAmount(Math.abs(d)) + (d > 0 ? ' lebih banyak' : ' lebih sedikit') + ' dari',
            )
          : T('Same as', 'Sama dengan')
      } ${esc(p.l)}
    </span>
  `;
}

function detailSheet(k, id) {
  const o = findItem(k, id);
  if (!o) return;
  const r = currentRange();

  const hit = t =>
    k === 'acc'
      ? t.acc === id || t.to === id
      : k === 'cat'
      ? t.cat === id || topCategoryId(t.cat) === id
      : t[k] === id;

  const l = recordsBetween(r.a, r.b).filter(hit).sort(newestFirst);
  const net = l.reduce((s, t) => s + signedAmount(t, k === 'acc' ? id : ''), 0);
  const [unit, ms] = periodBars(r, hit, k === 'acc' ? o : null);
  const one = k !== 'acc' && l.length === 1;
  const pt = one ? { text: '', at: null } : findPattern(unit, ms, hit, k);
  const mx = Math.max(1, ...ms.map(m => Math.abs(m.v)));

  openSheet(
    mainSheet,
    esc(o.name),
    html`
      <div class="db">
        <div style="padding-top:6px">
          <small>
            ${
              k === 'acc'
                ? T('Balance today', 'Saldo hari ini')
                : esc(
                    (net > 0 ? T('Received, ', 'Pemasukan, ') : T('Spent, ', 'Pengeluaran, ')) + r.l,
                  )
            }
          </small>
          <div class="big ${k === 'acc' ? '' : net > 0 ? 'c-in' : 'c-out'}" style="font-size:38px">
            ${bigAmountHtml(k === 'acc' ? accountBalance(o) : Math.abs(net))}
          </div>
          ${
            k === 'acc' || l.length
              ? html`
                  <div class="tip">
                    <span class="hi warn">${iconSvg('bulb')}</span>
                    <div>
                      <b>
                        ${
                          k === 'acc'
                            ? (net < 0 ? T('Down ', 'Turun ') : T('Up ', 'Naik '))
                                + formatRupiah(Math.abs(net))
                                + T(' in ', ' di ')
                                + esc(r.l)
                            : one
                            ? T('One payment, on ', 'Satu transaksi, ') + shortDate(l[0].date)
                            : T('About ', 'Sekitar ')
                                + formatRupiah(Math.abs(net) / l.length)
                                + T(' each', ' per transaksi')
                        }
                      </b>
                      ${one ? compareWithPrevious(r, hit, Math.abs(net)) : ''}
                      ${pt.text ? `<span>${pt.text}</span>` : ''}
                    </div>
                  </div>
                `
              : `<small>0 ${T('records', 'transaksi')}</small>`
          }
        </div>
        <div class="mbh">
          ${k === 'acc' ? T('Balance by ', 'Saldo per ') : T('By ', 'Per ')}
          ${T(unit, { day: 'hari', week: 'minggu', month: 'bulan', year: 'tahun' }[unit])}
        </div>
        <div
          class="mb"
          role="img"
          aria-label="${esc(ms.map(m => m.l + (m.f ? '' : ' ' + shortAmount(m.v))).join(', '))}">
          ${
            ms.map(m => html`
              <div${m === pt.at ? ' class="odd"' : ''}>
                <span>${m.f ? '' : shortAmount(m.v)}</span>
                <i style="height:${Math.abs(m.v) / mx * 104}px"></i>
                ${m.l}
              </div>
            `)
              .join('')
          }
        </div>
        ${recordFeed(l, k === 'acc' ? id : '', FEED_STEP, 'sheet')}
      </div>
    `,
    'tall',
  );
}
