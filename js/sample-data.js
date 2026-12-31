/* Sample data shown to new visitors: accounts, categories, payees and two years of records. */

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
    ['BCA', 'Bank', 21e6],
    ['Jago', 'Bank', 74e5],
    ['GoPay', 'E-wallet', 42e4],
    ['Cash', 'Cash', 9e5],
    ['Deposito', 'Savings', 45e6],
    ['Credit card', 'Credit', -12e5],
    ['Mandiri', 'Bank', 12e6],
    ['OVO', 'E-wallet', 35e4],
    ['Jenius', 'Savings', 8e6],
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

  // name, category, account, times per month, min, max, fixed day
  [
    ['Kopi Kenangan', 'Coffee', 'GoPay', 5, 18e3, 42e3],
    ['Seniman Coffee', 'Coffee', 'Jago', 2, 45e3, 95e3],
    ['Titik Temu', 'Coffee', 'GoPay', 1.5, 38e3, 88e3],
    ['Warung Bu Oka', 'Eating out', 'Cash', 3, 35e3, 9e4],
    ['Nasi Ayam Kedewatan', 'Eating out', 'Cash', 2, 3e4, 65e3],
    ['Sushi Tei', 'Eating out', 'Credit card', .7, 22e4, 48e4],
    ['GoFood', 'Eating out', 'GoPay', 4, 42e3, 13e4],
    ['Pepito Market', 'Groceries', 'Jago', 3, 12e4, 46e4],
    ['Superindo', 'Groceries', 'Jago', 2, 9e4, 32e4],
    ['Pasar Badung', 'Groceries', 'Cash', 2, 4e4, 12e4],
    ['Grab', 'Transport', 'GoPay', 4, 14e3, 58e3],
    ['Gojek', 'Transport', 'GoPay', 3, 12e3, 44e3],
    ['Pertamina', 'Transport', 'Cash', 3, 3e4, 6e4],
    ['Kos Bulanan', 'Rent', 'BCA', 1, 32e5, 32e5, 2],
    ['PLN', 'Bills', 'BCA', 1, 38e4, 62e4, 6],
    ['Biznet', 'Bills', 'BCA', 1, 375e3, 375e3, 8],
    ['Telkomsel', 'Bills', 'Jago', 1, 15e4, 15e4, 11],
    ['PDAM', 'Bills', 'BCA', 1, 7e4, 12e4, 9],
    ['Ace Hardware', 'Household', 'Credit card', .6, 85e3, 42e4],
    ['Mr DIY', 'Household', 'Cash', .6, 3e4, 14e4],
    ['Celebrity Fitness', 'Health', 'Credit card', 1, 45e4, 45e4, 5],
    ['Kimia Farma', 'Health', 'Jago', .7, 35e3, 18e4],
    ['Uniqlo', 'Shopping', 'Credit card', .5, 199e3, 79e4],
    ['Tokopedia', 'Shopping', 'Jago', 1.6, 55e3, 64e4],
    ['Shopee', 'Shopping', 'Jago', 1.2, 3e4, 28e4],
    ['Periplus', 'Learning', 'Credit card', .5, 12e4, 34e4],
    ['Domestika', 'Learning', 'Credit card', .3, 149e3, 299e3],
    ['Florist Ubud', 'Gifts', 'Cash', .3, 15e4, 35e4],
    ['Netflix', 'Entertainment', 'Credit card', 1, 186e3, 186e3, 14],
    ['Spotify', 'Entertainment', 'Credit card', 1, 55e3, 55e3, 12],
    ['Cinema XXI', 'Entertainment', 'GoPay', .8, 5e4, 12e4],
    ['Traveloka', 'Travel', 'Credit card', .35, 65e4, 24e5],
    ['Garuda Indonesia', 'Travel', 'Credit card', .15, 14e5, 28e5],
    ['Figma', 'Software', 'Credit card', 1, 245e3, 245e3, 3],
    ['Adobe', 'Software', 'Credit card', 1, 36e4, 36e4, 17],
    ['Domainesia', 'Software', 'Jago', .2, 15e4, 34e4],
    ['iBox', 'Gear', 'Credit card', .12, 45e4, 29e5],
    ['Revolver Espresso', 'Coffee', 'OVO', 1, 4e4, 9e4],
    ['Anomali Coffee', 'Coffee', 'GoPay', 1, 35e3, 8e4],
    ['Warung Makan Teges', 'Eating out', 'Cash', 1.5, 4e4, 11e4],
    ['Zest Ubud', 'Eating out', 'Mandiri', .8, 12e4, 32e4],
    ['Clear Cafe', 'Eating out', 'Mandiri', .6, 15e4, 36e4],
    ['ShopeeFood', 'Eating out', 'OVO', 2, 38e3, 95e3],
    ['Bintang Supermarket', 'Groceries', 'Mandiri', 1.5, 11e4, 38e4],
    ['Alfamart', 'Groceries', 'OVO', 3, 18e3, 85e3],
    ['Indomaret', 'Groceries', 'GoPay', 2, 15e3, 9e4],
    ['Parkir', 'Transport', 'Cash', 4, 2e3, 1e4],
    ['Bluebird', 'Transport', 'Mandiri', .7, 6e4, 18e4],
    ['Bali Laundry', 'Laundry', 'Cash', 3, 3e4, 8e4],
    ['Barber Ubud', 'Personal care', 'Cash', 1, 6e4, 12e4],
    ['Guardian', 'Personal care', 'OVO', .8, 45e3, 21e4],
    ['Kirim ke Ibu', 'Family', 'Mandiri', 1, 15e5, 15e5, 4],
    ['Allianz', 'Insurance', 'Mandiri', 1, 5e5, 5e5, 15],
    ['Pet Kitchen', 'Pets', 'OVO', 1, 8e4, 26e4],
    ['Kitabisa', 'Donation', 'GoPay', .5, 5e4, 2e5],
    ['Dropbox', 'Software', 'Credit card', 1, 19e4, 19e4, 21],
    ['Midjourney', 'Software', 'Credit card', 1, 48e4, 48e4, 22],
    ['Gramedia', 'Learning', 'Mandiri', .6, 8e4, 26e4],
    ['Project bonus', 'Bonus', 'Mandiri', .3, 1e6, 4e6],
    ['Marketplace sale', 'Selling', 'Jenius', .6, 15e4, 12e5],
    ['Payroll', 'Salary', 'BCA', 1, 18e6, 18e6, 1],
    ['Client retainer', 'Freelance', 'BCA', 1, 35e5, 35e5, 10],
    ['Website project', 'Freelance', 'Jago', .55, 25e5, 75e5],
    ['Bank interest', 'Interest', 'Deposito', 1, 14e4, 19e4, 20],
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
    [3, 8e5, 'BCA', 'GoPay', 'Top up'],
    [16, 3e5, 'BCA', 'GoPay', 'Top up'],
    [4, 5e5, 'BCA', 'Cash', 'ATM'],
    [13, 6e5, 'BCA', 'Cash', 'ATM'],
    [7, 18e5, 'BCA', 'Jago', 'Spending money'],
    [15, 3e6, 'BCA', 'Deposito', 'Monthly saving'],
    [18, 37e5, 'BCA', 'Credit card', 'Card payment'],
    [2, 35e5, 'BCA', 'Mandiri', 'Household budget'],
    [9, 7e5, 'Mandiri', 'OVO', 'Top up'],
    [20, 5e5, 'BCA', 'Jenius', 'Holiday fund'],
  ].forEach(t => add(m, t[0], { type: 'move', amt: t[1], acc: A[t[2]], to: A[t[3]], note: t[4] })));

  /* showcase: every account type, pockets, repeats, notes, future records, unusual months */
  [
    ['Bibit', 'Investment', 12e6],
    ['Arisan', 'Other', 0],
    ['Emergency fund', 'Pocket', 20e6, 20e6, 'Jenius'],
    ['Summer trip', 'Pocket', 0, 15e6],
    ['New camera', 'Pocket', 0, 12e6],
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
    move(m, 2, 75e4, 'BCA', 'Bibit', 'Monthly investing');
    move(m, 19, 5e5, 'Mandiri', 'Arisan', 'Arisan');
    if (i > 17) {
      move(m, 6, 1e6, 'Jago', 'Summer trip', 'Trip savings');
      move(m, 8, 17e5, 'Deposito', 'New camera', 'Camera savings');
    }

    if (i % 3 === 2) {
      add(m, 24, {
        type: 'in',
        amt: 185e3 + i * 2e3,
        acc: A.Bibit,
        cat: C.Interest,
        pay: payee('Fund dividend').id,
        note: 'Dividend',
      });
    }
  });
  move(days[14], 21, 6e6, 'Arisan', 'BCA', 'Our arisan turn');

  /* a holiday month and a big purchase, so charts and insights have something to explain */
  add(days[18], 9, {
    type: 'out',
    amt: 118e5,
    acc: A['Credit card'],
    cat: C.Travel,
    pay: P['Garuda Indonesia'].id,
    note: 'Japan flights for two',
  });
  add(days[18], 14, {
    type: 'out',
    amt: 142e5,
    acc: A.Jenius,
    cat: C.Travel,
    pay: P.Traveloka.id,
    note: 'Tokyo and Kyoto hotels',
  });
  rec(addDays(t0, -6), 'iBox', 'Gear', 'BCA', 42e5, { note: 'Monitor for client work' });
  rec(addDays(t0, -9), 'Camera corner', 'Gear', 'New camera', 45e4, { note: 'Spare battery' });
  move(days[19], 18, 118e5, 'Deposito', 'Credit card', 'Pay off Japan flights');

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
    'Kos Bulanan', 'PLN', 'Biznet', 'Telkomsel', 'Netflix', 'Spotify', 'Figma', 'Adobe',
    'Celebrity Fitness', 'Allianz', 'Kirim ke Ibu', 'Payroll', 'Client retainer',
  ].forEach(n => {
    const t = o.tx.filter(t => t.pay === P[n].id).sort((a, b) => b.date.localeCompare(a.date))[0];
    if (t) t.rep = 'month';
  });
  rec(addDays(t0, -3), 'Yoga Barn', 'Health', 'GoPay', 13e4, { rep: 'week', note: 'Weekly class' });
  rec(addDays(t0, -5), 'Ibu Wayan', 'Household', 'Cash', 25e4, {
    rep: '2week',
    note: 'House cleaning',
  });
  rec(addDays(t0, -2), 'Pak Made', 'Household', 'Cash', 2e5, { rep: 'semi', note: 'Garden' });
  rec(addDays(t0, -10), 'Aqua gallon', 'Household', 'Cash', 66e3, { rep: '4week' });
  rec(addDays(t0, -20), 'Motorbike service', 'Transport', 'Mandiri', 35e4, { rep: '3month' });
  rec(addDays(t0, -40), 'Domainesia', 'Software', 'Jago', 289e3, {
    rep: 'year',
    note: 'Domain renewal',
  });

  /* coming up */
  rec(addDays(t0, 1), 'Traveloka', 'Travel', 'Summer trip', 185e4, {
    note: 'Ferry and hotel deposit',
  });
  rec(addDays(t0, 12), 'Garuda Indonesia', 'Travel', 'Credit card', 24e5, {
    note: 'Flight to Labuan Bajo',
  });

  /* personal icons and colours, and a payee not used yet */
  [
    ['Kopi Kenangan', '🧋', '#8b5e3c'],
    ['Pet Kitchen', '🐶', '#c95a1e'],
    ['Kirim ke Ibu', '💝', '#c8385a'],
    ['Yoga Barn', '🧘', '#7048c9'],
    ['Pak Made', '🌿', '#12806a'],
    ['Aqua gallon', '💧', '#2f6fde'],
    ['Camera corner', '📷', '#64707d'],
    ['Fund dividend', '💹', '#12806a'],
  ].forEach(([n, em, col]) => Object.assign(P[n], { em, col }));
  payee('Warung Baru', { em: '🍜' });
  o.v = 4;
  return o;
}

const isUntouchedSample = o =>
  o.tx.length && ['tx', 'acc', 'cat', 'pay'].every(k => o[k].every(x => !x.dirty));

/* Dummy items have ids such as acc0, pay12 or tx7 (tx7-20260131 when repeated). Yours get random ids. */
const isDummy = x => /^(acc|pay|tx)\d+(-\d{8})?$/.test(x.id);

/* Dummy records, payees and accounts that can go. Any payee or account used by your own records stays. */
const clearableDummies = () => {
  const own = listItems('tx').filter(t => !isDummy(t));
  const used = new Set(own.flatMap(t => [t.acc, t.to, t.pay]));
  const unused = k => listItems(k).filter(x => isDummy(x) && !used.has(x.id));
  return { tx: listItems('tx').filter(isDummy), pay: unused('pay'), acc: unused('acc') };
};
