/* What is on screen right now, and the timeframe being shown. */

const state = {
  /* navigation: tab is rec, acc, dash or set */
  tab: 'rec',
  subpage: '',
  chart: '',
  savedScroll: 0,

  /* accounts: accountId is '' for all accounts */
  accountId: '',
  cardsOpen: false,

  /* timeframe: week, month, quarter, year, all or custom */
  timeframe: 'month',
  anchorDate: today(),
  customFrom: addDays(today(), -29),
  customTo: today(),

  /* records list */
  search: '',
  typeFilter: 'all',
  listLimit: 100,

  /* insights: insightsTab is report, upcoming or budget. budgetMonth is '' for this month */
  insightsTab: 'report',
  budgetMonth: '',
  metric: 'worth',
  breakdownBy: 'cat',

  /* categories and payees */
  managerSort: 'az',
  managerSearch: '',
  addingUnder: '',

  /* contact form: contactStatus is '', busy, ok or err */
  contactTopic: 'Bug',
  contactName: '',
  contactEmail: '',
  contactMessage: '',
  contactStatus: '',
};

/* The record being added or edited, or null when the record sheet is closed.
   Fields: type (out, in, move), x (typed amount, e.g. "5000+2000"), acc, to, cat, pay, date, note,
   rep (repeat), kp (keypad is open), accSet (the user chose the account), id (when editing),
   follows (when editing the next one of a repeating record: the record it repeats from). */
let draft = null;

function currentRange(k = state.timeframe, at = state.anchorDate) {
  const d = parseDate(at);
  const y = d.getFullYear();
  const m = d.getMonth();
  const r = (a, b, l) => ({ a: toDateString(a), b: toDateString(b), l });
  if (k === 'week') {
    const f = addDays(at, -((d.getDay() + 6) % 7));
    const t = addDays(f, 6);
    return { a: f, b: t, l: shortDate(f) + ' – ' + shortDate(t) };
  }
  if (k === 'month') {
    return r(new Date(y, m, 1), new Date(y, m + 1, 0), monthNames[m] + ' ' + y);
  }
  if (k === 'quarter') {
    const q = Math.floor(m / 3);
    return r(new Date(y, q * 3, 1), new Date(y, q * 3 + 3, 0), `Q${q + 1} ${y}`);
  }
  if (k === 'year') return r(new Date(y, 0, 1), new Date(y, 11, 31), String(y));
  if (k === 'all') {
    const a = listItems('tx').reduce((s, t) => t.date < s ? t.date : s, today());
    return {
      a,
      b: today(),
      l: T('All time', 'Semua waktu'),
    };
  }
  return {
    a: state.customFrom,
    b: state.customTo,
    l: shortDate(state.customFrom) + ' – ' + shortDate(state.customTo),
  };
}

function shiftPeriod(n, at = state.anchorDate) {
  const d = parseDate(at);
  if (state.timeframe === 'week') return addDays(at, 7 * n);
  const k = { month: 1, quarter: 3, year: 12 }[state.timeframe];
  return toDateString(new Date(d.getFullYear(), d.getMonth() + k * n, 1));
}

const canStep = () => ['week', 'month', 'quarter', 'year'].includes(state.timeframe);

function previousRange(r) {
  if (state.timeframe === 'all') return null;
  const end = r.b < today() ? r.b : today();
  if (end < r.a) return null;
  if (!canStep()) {
    const n = daysBetween(r.a, r.b);
    return {
      a: addDays(r.a, -n - 1),
      b: addDays(r.a, -1),
      l: T('the ' + (n + 1) + ' days before', (n + 1) + ' hari sebelumnya'),
    };
  }
  const p = currentRange(state.timeframe, shiftPeriod(-1));
  const part = r.b > today();
  let b = part ? addDays(p.a, daysBetween(r.a, end)) : p.b;
  if (b > p.b) b = p.b;

  return {
    a: p.a,
    b,
    l: part
        ? T(
            'same point last ' + state.timeframe,
            'periode yang sama '
              + ({ week: 'minggu', month: 'bulan', quarter: 'kuartal', year: 'tahun' }[state.timeframe])
              + ' lalu',
          )
        : p.l,
  };
}

function chartBuckets(r) {
  const n = daysBetween(r.a, r.b) + 1;
  const o = [];
  let c = r.a;

  while (c <= r.b) {
    let e;
    let l;
    const d = parseDate(c);

    if (n <= 45) {
      e = c;
      l = shortDate(c);
    } else if (n <= 130) {
      e = addDays(c, 6);
      l = shortDate(c);
    } else {
      e = toDateString(new Date(d.getFullYear(), d.getMonth() + 1, 0));
      l =
        monthNames[d.getMonth()].slice(0, 3)
          + (n > 370 ? ' ' + String(d.getFullYear()).slice(2) : '');
    }
    if (e > r.b) e = r.b;
    o.push({ a: c, b: e, l });
    c = addDays(e, 1);
  }
  return o;
}
