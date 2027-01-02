/* Sample data shown to new visitors: accounts, categories, payees and two years of records. */

/* Raise this after changing the sample: visitors who never touched theirs then get the new one. */
const SAMPLE_VERSION = 9;

/* What the All accounts card adds up to. */
const SAMPLE_TOTAL = 123456000;

function sampleData() {
  let s = 77;

  const R = () => {
    s = s + 0x6D2B79F5 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };

  const o = { acc: [], cat: [], pay: [], tx: [] };
  const A = {};
  const C = {};

  const mk = (k, x) => {
    x.id = k + o[k].length;
    x.updated = 0;
    x.dirty = 0;
    o[k].push(x);
    return x.id;
  };

  [
    ['BCA', 'Bank', 6e6],
    ['Jago', 'Bank', 15e5],
    ['GoPay', 'E-wallet', 35e4],
    ['Cash', 'Cash', 4e5],
    ['Deposito', 'Savings', 8e6],
    ['Credit card', 'Credit', -8e5],
    ['Mandiri', 'Bank', 2e6],
    ['OVO', 'E-wallet', 3e5],
    ['Jenius', 'Savings', 15e5],
    ['ShopeePay', 'E-wallet', 25e4],
  ].forEach(a => A[a[0]] = mk('acc', { name: a[0], kind: a[1], open: a[2] }));

  [
    ['Coffee', 'cup', 'Everyday'],
    ['Eating out', 'fork', 'Everyday'],
    ['Groceries', 'basket', 'Everyday'],
    ['Transport', 'car', 'Everyday'],
    ['Rent', 'home', 'Home'],
    ['Bills', 'bolt', 'Home'],
    ['Household', 'bill', 'Home'],
    ['Health', 'heart', 'Personal'],
    ['Shopping', 'bag', 'Personal'],
    ['Learning', 'book', 'Personal'],
    ['Gifts', 'gift', 'Personal'],
    ['Entertainment', 'play', 'Leisure'],
    ['Travel', 'plane', 'Leisure'],
    ['Software', 'laptop', 'Work'],
    ['Gear', 'pen', 'Work'],
    ['Laundry', 'bill', 'Home'],
    ['Personal care', 'heart', 'Personal'],
    ['Family', 'gift', 'Personal'],
    ['Insurance', 'bill', 'Personal'],
    ['Pets', 'heart', 'Personal'],
    ['Donation', 'gift', 'Personal'],
    ['Salary', 'case', 'Income', 'in'],
    ['Bonus', 'up', 'Income', 'in'],
    ['Selling', 'bag', 'Income', 'in'],
    ['Freelance', 'pen', 'Income', 'in'],
    ['Interest', 'up', 'Income', 'in'],
  ].forEach(c => C[c[0]] = mk('cat', { name: c[0], icon: c[1], grp: c[2], type: c[3] || 'out' }));
  [
    ['Food & drink', 'fork', 'Everyday', ['Coffee', 'Eating out', 'Groceries']],
    ['Home', 'home', 'Home', ['Rent', 'Bills', 'Household', 'Laundry']],
  ].forEach(([name, icon, grp, sub]) => {
    const id = mk('cat', { name, icon, grp, type: 'out' });
    sub.forEach(n => o.cat.find(c => c.id === C[n]).par = id);
  });
  const days = [];
  const t0 = today();
  const d0 = parseDate(t0);
  for (let i = 0; i < 24; i++) {
    days.push(new Date(d0.getFullYear(), d0.getMonth() - 23 + i, 1));
  }

  const add = (m, day, x) => {
    const l = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    const d = toDateString(new Date(m.getFullYear(), m.getMonth(), Math.min(day, l)));
    if (d <= t0) mk('tx', { date: d, note: '', ...x });
  };

  // The ones used most appear as shortcuts on the New record sheet, so those are everyday apps.
  // Based on an income of about 6 to 8 million a month.
  // name, category, account people usually pay it with, times per month, min, max, fixed day
  [
    ['Kopi Kenangan', 'Coffee', 'GoPay', 6, 18e3, 28e3],
    ['Seniman Coffee', 'Coffee', 'Jago', .6, 35e3, 55e3],
    ['Titik Temu', 'Coffee', 'GoPay', .3, 3e4, 5e4],
    ['Warung Bu Oka', 'Eating out', 'Cash', 2, 2e4, 4e4],
    ['Nasi Ayam Kedewatan', 'Eating out', 'Cash', 3, 2e4, 35e3],
    ['Sushi Tei', 'Eating out', 'Credit card', .2, 15e4, 22e4],
    ['GoFood', 'Eating out', 'GoPay', 7, 25e3, 6e4],
    ['Pepito Market', 'Groceries', 'Jago', .8, 5e4, 13e4],
    ['Superindo', 'Groceries', 'Jago', 2, 5e4, 12e4],
    ['Pasar Badung', 'Groceries', 'Cash', 2, 25e3, 6e4],
    ['Grab Bike', 'Transport', 'OVO', 4, 1e4, 25e3],
    ['Grab Car', 'Transport', 'OVO', 4, 28e3, 6e4],
    ['GoRide', 'Transport', 'GoPay', 5, 1e4, 25e3],
    ['Pertamina', 'Transport', 'Cash', 2, 2e4, 35e3],
    ['Kos Bulanan', 'Rent', 'BCA', 1, 125e4, 125e4, 2],
    ['PLN', 'Bills', 'BCA', 1, 11e4, 17e4, 6],
    ['Biznet', 'Bills', 'BCA', 1, 25e4, 25e4, 8],
    ['Telkomsel', 'Bills', 'Jago', 1, 75e3, 75e3, 11],
    ['PDAM', 'Bills', 'BCA', 1, 25e3, 4e4, 9],
    ['Ace Hardware', 'Household', 'Credit card', .1, 4e4, 12e4],
    ['Mr DIY', 'Household', 'Cash', .4, 15e3, 5e4],
    ['Neofit Gym', 'Health', 'Credit card', 1, 2e5, 2e5, 5],
    ['Kimia Farma', 'Health', 'Jago', .5, 2e4, 6e4],
    ['Uniqlo', 'Shopping', 'Credit card', .2, 149e3, 399e3],
    ['Tokopedia', 'Shopping', 'GoPay', 1, 3e4, 15e4],
    ['Shopee', 'Shopping', 'ShopeePay', 1.3, 2e4, 1e5],
    ['Periplus', 'Learning', 'Credit card', .12, 75e3, 15e4],
    ['Domestika', 'Learning', 'Credit card', .08, 99e3, 149e3],
    ['Florist Ubud', 'Gifts', 'Cash', .1, 5e4, 12e4],
    ['Netflix', 'Entertainment', 'Credit card', 1, 54e3, 54e3, 14],
    ['Spotify', 'Entertainment', 'Credit card', 1, 55e3, 55e3, 12],
    ['Cinema XXI', 'Entertainment', 'GoPay', .6, 35e3, 6e4],
    ['Traveloka', 'Travel', 'Credit card', .15, 15e4, 5e5],
    ['Garuda Indonesia', 'Travel', 'Credit card', .04, 6e5, 9e5],
    ['Canva', 'Software', 'Credit card', 1, 95e3, 95e3, 3],
    ['Google One', 'Software', 'Credit card', 1, 27e3, 27e3, 17],
    ['Domainesia', 'Software', 'Jago', .05, 5e4, 15e4],
    ['iBox', 'Gear', 'Credit card', .03, 15e4, 4e5],
    ['Revolver Espresso', 'Coffee', 'OVO', .2, 35e3, 5e4],
    ['Anomali Coffee', 'Coffee', 'GoPay', .2, 3e4, 45e3],
    ['Warung Makan Teges', 'Eating out', 'Cash', 1, 18e3, 35e3],
    ['Zest Ubud', 'Eating out', 'Mandiri', .3, 8e4, 14e4],
    ['Clear Cafe', 'Eating out', 'Mandiri', .2, 8e4, 13e4],
    ['ShopeeFood', 'Eating out', 'ShopeePay', 2, 22e3, 5e4],
    ['Bintang Supermarket', 'Groceries', 'Mandiri', .5, 6e4, 12e4],
    ['Alfamart', 'Groceries', 'OVO', 2, 12e3, 35e3],
    ['Indomaret', 'Groceries', 'GoPay', 2, 1e4, 35e3],
    ['Parkir', 'Transport', 'Cash', 3, 2e3, 5e3],
    ['Bluebird', 'Transport', 'GoPay', .1, 4e4, 8e4],
    ['Bali Laundry', 'Laundry', 'Cash', 2, 2e4, 35e3],
    ['Barber Ubud', 'Personal care', 'Cash', 1, 35e3, 5e4],
    ['Guardian', 'Personal care', 'OVO', .4, 25e3, 8e4],
    ['Kirim ke Ibu', 'Family', 'Mandiri', 1, 6e5, 6e5, 4],
    ['Allianz', 'Insurance', 'Mandiri', 1, 2e5, 2e5, 15],
    ['Pet Kitchen', 'Pets', 'OVO', .5, 35e3, 8e4],
    ['Kitabisa', 'Donation', 'GoPay', .4, 1e4, 5e4],
    ['iCloud Plus', 'Software', 'Credit card', 1, 15e3, 15e3, 21],
    ['YouTube Premium', 'Entertainment', 'Credit card', 1, 59e3, 59e3, 22],
    ['Gramedia', 'Learning', 'Mandiri', .2, 45e3, 1e5],
    ['Project bonus', 'Bonus', 'Mandiri', .15, 3e5, 5e5],
    ['Marketplace sale', 'Selling', 'Jenius', .5, 5e4, 2e5],
    ['Payroll', 'Salary', 'BCA', 1, 6e6, 6e6, 1],
    ['Client retainer', 'Freelance', 'BCA', 1, 4e5, 4e5, 10],
    ['Freelance project', 'Freelance', 'Jago', .5, 3e5, 7e5],
    ['Bank interest', 'Interest', 'Deposito', 1, 12e3, 18e3, 20],
  ].forEach(p => {
    const pay = mk('pay', { name: p[0] });

    days.forEach(m => {
      const n = p[6] ? 1 : Math.floor(p[3]) + (R() < p[3] % 1 ? 1 : 0);

      for (let i = 0; i < n; i++) {
        add(m, p[6] || 1 + Math.floor(R() * 30), {
          type: o.cat.find(c => c.id === C[p[1]]).type,
          amt: Math.round((p[4] + R() * (p[5] - p[4])) / 500) * 500,
          acc: A[p[2]],
          cat: C[p[1]],
          pay,
        });
      }
    });
  });

  days.forEach(m => [
    [3, 4e5, 'BCA', 'GoPay', 'Top up'],
    [16, 35e4, 'BCA', 'GoPay', 'Top up'],
    [5, 2e5, 'BCA', 'ShopeePay', 'Top up'],
    [4, 25e4, 'BCA', 'Cash', 'ATM'],
    [13, 25e4, 'BCA', 'Cash', 'ATM'],
    [7, 2e5, 'BCA', 'Jago', 'Spending money'],
    [15, 6e5, 'BCA', 'Deposito', 'Monthly saving'],
    [18, 7e5, 'BCA', 'Credit card', 'Card payment'],
    [2, 14e5, 'BCA', 'Mandiri', 'Household budget'],
    [9, 38e4, 'Mandiri', 'OVO', 'Top up'],
    [20, 2e5, 'BCA', 'Jenius', 'Holiday fund'],
  ].forEach(t => add(m, t[0], { type: 'move', amt: t[1], acc: A[t[2]], to: A[t[3]], note: t[4] })));

  /* showcase: every account type, pockets, repeats, notes, future records, unusual months */
  [
    ['Bibit', 'Investment', 22e6],
    ['Arisan', 'Other', 0],
    ['Emergency fund', 'Pocket', 6e6, 6e6, 'Jenius'],
    ['Summer trip', 'Pocket', 0, 3e6],
    ['New camera', 'Pocket', 0, 3e6],
  ].forEach(a =>
    A[a[0]] = mk('acc', { name: a[0], kind: a[1], open: a[2], ...(a[3] ? { target: a[3] } : {}) }));
  [
    ['Work income', 'case', 'Income', ['Selling', 'Freelance'], 'in'],
    ['Lifestyle', 'play', 'Leisure', ['Shopping', 'Entertainment', 'Travel'], 'out'],
  ].forEach(([name, icon, grp, sub, type]) => {
    const id = mk('cat', { name, icon, grp, type });
    C[name] = id;
    sub.forEach(n => o.cat.find(c => c.id === C[n]).par = id);
  });
  const P = {};
  o.pay.forEach(p => P[p.name] = p);
  const payee = (name, x) =>
    P[name] || (mk('pay', { name, ...x }), P[name] = o.pay[o.pay.length - 1]);

  const rec = (date, name, cat, acc, amt, x) => mk('tx', {
    date,
    note: '',
    type: o.cat.find(c => c.id === C[cat]).type,
    amt,
    acc: A[acc],
    cat: C[cat],
    pay: payee(name).id,
    ...x,
  });

  const move = (m, day, amt, from, to, note) => add(m, day, {
    type: 'move',
    amt,
    acc: A[from],
    to: A[to],
    note,
  });

  days.forEach((m, i) => {
    move(m, 2, 3e5, 'BCA', 'Bibit', 'Monthly investing');
    move(m, 19, 1e5, 'Mandiri', 'Arisan', 'Arisan');
    if (i > 17) {
      move(m, 6, 3e5, 'Jenius', 'Summer trip', 'Trip savings');
      move(m, 8, 25e4, 'Deposito', 'New camera', 'Camera savings');
    }

    if (i % 3 === 2) {
      add(m, 24, {
        type: 'in',
        amt: 2e4 + i * 1e3,
        acc: A.Bibit,
        cat: C.Interest,
        pay: payee('Fund dividend').id,
        note: 'Dividend',
      });
    }
  });
  move(days[14], 21, 12e5, 'Arisan', 'BCA', 'Our arisan turn');

  /* a holiday month and a big purchase, so charts and insights have something to explain */
  add(days[18], 9, {
    type: 'out',
    amt: 16e5,
    acc: A['Credit card'],
    cat: C.Travel,
    pay: P['Garuda Indonesia'].id,
    note: 'Jakarta flights for two',
  });
  add(days[18], 14, {
    type: 'out',
    amt: 11e5,
    acc: A.Jenius,
    cat: C.Travel,
    pay: P.Traveloka.id,
    note: 'Jakarta hotel',
  });
  rec(addDays(t0, -6), 'iBox', 'Gear', 'BCA', 65e4, { note: 'Keyboard for client work' });
  rec(addDays(t0, -9), 'Camera corner', 'Gear', 'New camera', 12e4, { note: 'Spare battery' });
  move(days[19], 18, 16e5, 'Deposito', 'Credit card', 'Pay off Jakarta flights');

  /* monthly budgets */
  [
    ['Food & drink', 15e5],
    ['Transport', 45e4],
    ['Bills', 55e4],
    ['Lifestyle', 7e5],
    ['Software', 15e4],
    ['Health', 3e5],
  ].forEach(([name, bud]) => o.cat.find(c => c.name === name).bud = bud);

  /* notes */
  [
    ['Zest Ubud', 'Lunch with client'],
    ['Ace Hardware', 'Fix the kitchen tap'],
    ['Kimia Farma', 'Vitamins'],
    ['Florist Ubud', 'Flowers for Mum'],
    ['Project bonus', 'Launch bonus'],
    ['Gramedia', 'Design books'],
  ].forEach(([n, note]) => {
    const t = o.tx.filter(t => t.pay === P[n].id).sort((a, b) => b.date.localeCompare(a.date))[0];
    if (t) t.note = note;
  });

  /* repeats: monthly bills on their latest record, plus other frequencies */
  [
    'Kos Bulanan', 'PLN', 'Biznet', 'Telkomsel', 'Netflix', 'Spotify', 'Canva',
    'Google One', 'Neofit Gym', 'Allianz', 'Kirim ke Ibu', 'Payroll', 'Client retainer',
  ].forEach(n => {
    const t = o.tx.filter(t => t.pay === P[n].id).sort((a, b) => b.date.localeCompare(a.date))[0];
    if (t) t.rep = 'month';
  });
  rec(addDays(t0, -3), 'Yoga Barn', 'Health', 'GoPay', 5e4, { rep: 'week', note: 'Weekly class' });
  rec(addDays(t0, -5), 'Ibu Wayan', 'Household', 'Cash', 5e4, {
    rep: '2week',
    note: 'House cleaning',
  });
  rec(addDays(t0, -2), 'Pak Made', 'Household', 'Cash', 3e4, { rep: 'semi', note: 'Garden' });
  rec(addDays(t0, -10), 'Aqua gallon', 'Household', 'Cash', 22e3, { rep: '4week' });
  rec(addDays(t0, -20), 'Motorbike service', 'Transport', 'Mandiri', 12e4, { rep: '3month' });
  rec(addDays(t0, -40), 'Domainesia', 'Software', 'Jago', 15e4, {
    rep: 'year',
    note: 'Domain renewal',
  });

  /* coming up */
  rec(addDays(t0, 1), 'Traveloka', 'Travel', 'Summer trip', 45e4, {
    note: 'Ferry and hotel deposit',
  });
  rec(addDays(t0, 12), 'Garuda Indonesia', 'Travel', 'Credit card', 85e4, {
    note: 'Flight to Labuan Bajo',
  });

  /* personal icons and colours, and a payee not used yet */
  [
    ['Kopi Kenangan', '🧋', '#8b5e3c'],
    ['GoFood', '🍱', '#ff4015'],
    ['GoRide', '🛵', '#12806a'],
    ['Grab Car', '🚙', '#2f6fde'],
    ['Grab Bike', '🏍️', '#4f7a28'],
    ['Parkir', '🅿️', '#14789c'],
    ['Pertamina', '⛽', '#c8385a'],
    ['Pet Kitchen', '🐶', '#c95a1e'],
    ['Kirim ke Ibu', '💝', '#c8385a'],
    ['Yoga Barn', '🧘', '#7048c9'],
    ['Pak Made', '🌿', '#12806a'],
    ['Aqua gallon', '💧', '#2f6fde'],
    ['Camera corner', '📷', '#64707d'],
    ['Fund dividend', '💹', '#12806a'],
  ].forEach(([n, em, col]) => Object.assign(P[n], { em, col }));
  payee('Warung Baru', { em: '🍜', type: 'out', def: C['Eating out'] });

  /* Deposito starts with whatever is missing to reach the total today (moves don't change it) */
  const total = o.acc.reduce((sum, a) => sum + a.open, 0)
    + o.tx
      .filter(t => t.date <= today() && t.type !== 'move')
      .reduce((sum, t) => sum + (t.type === 'in' ? t.amt : -t.amt), 0);
  o.acc.find(a => a.id === A.Deposito).open += SAMPLE_TOTAL - total;

  o.v = SAMPLE_VERSION;
  return o;
}

const isUntouchedSample = o =>
  o.tx.length && o.tx.every(isDummyRecord) && ['tx', 'acc', 'cat', 'pay'].every(k => o[k].every(x => !x.dirty));

/* Dummy records have ids such as tx7 (tx7-20260131 when repeated). Your own get random ids. */
const isDummyRecord = t => /^tx\d+(-\d{8})?$/.test(t.id);
