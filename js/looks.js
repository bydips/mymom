/* Colours, emoji and category families. */

const CATEGORY_COLORS = [
  '#2f6fde', '#12806a', '#c67a12', '#c8385a', '#7048c9', '#c95a1e', '#14789c',
  '#4f7a28', '#a13f8f', '#64707d',
];

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

const ACCOUNT_GRADIENTS = [
  ['#5b4bf5', '#b23be8'],
  ['#e11d6a', '#f9653b'],
  ['#0369d8', '#06a0c4'],
  ['#d9480f', '#ee8a00'],
  ['#047857', '#12a873'],
  ['#a21caf', '#e8458f'],
  ['#be123c', '#ee5a36'],
  ['#0f766e', '#1f95d0'],
  ['#1d4ed8', '#7c5cfa'],
  ['#111827', '#46577c'],
];

const ACCOUNT_EMOJI = {
  Bank: '🏦',
  'E-wallet': '📱',
  Cash: '💵',
  Savings: '🌱',
  Credit: '💳',
  Investment: '📈',
  Other: '📁',
  Pocket: '🎯',
};

const CATEGORY_EMOJI = {
  Coffee: '☕',
  'Eating out': '🍽️',
  Groceries: '🛒',
  Transport: '🛵',
  Bills: '⚡',
  Rent: '🏠',
  Household: '🧺',
  Health: '💊',
  Entertainment: '🎬',
  Shopping: '🛍️',
  Travel: '✈️',
  Gifts: '🎁',
  Software: '💻',
  Gear: '🖊️',
  Learning: '📚',
  Laundry: '🧼',
  'Personal care': '💈',
  Family: '👪',
  Insurance: '🛡️',
  Pets: '🐾',
  Donation: '🤲',
  Salary: '💼',
  Freelance: '🧑‍💻',
  Bonus: '🎉',
  Selling: '📦',
  Interest: '📈',
  Refund: '↩️',
};

const categoryLook = c =>
  c
    ? {
        em: c.em || CATEGORY_EMOJI[c.name] || '🏷️',
        col: c.col || CATEGORY_COLORS[Math.max(0, db.cat.findIndex(x => x.id === c.id)) % 10],
      }
    : { em: '🏷️', col: '#64707d' };

const payeeLook = p => {
  const b = categoryLook(p && itemName('cat', p.def) ? findItem('cat', p.def) : null);
  return { em: p && p.em || b.em, col: p && p.col || b.col };
};

const darken = c => {
  let v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));

  const L = x => x.reduce(
    (n, y, i) => {
      y /= 255;
      return n + [.2126, .7152, .0722][i] * (y <= .04045 ? y / 12.92 : ((y + .055) / 1.055) ** 2.4);
    },
    0,
  );
  while (L(v) > .24) {
    v = v.map(y => Math.floor(y * .92));
  }
  return '#' + v.map(y => y.toString(16).padStart(2, '0')).join('');
};

const gradientFor = c =>
  ACCOUNT_GRADIENTS.find(p => p[0] === c) || [darken(c), `color-mix(in srgb,${darken(c)} 72%,#fff)`];

const accountColor = id => {
  const a = db.acc.find(x => x.id === id);
  return a && a.col || ACCOUNT_GRADIENTS[Math.max(0, db.acc.indexOf(a)) % 10][0];
};

const gradientVars = c => {
  const p = gradientFor(c);
  return `--a:${p[0]};--b:${p[1]}`;
};

const accountTile = id => {
  const a = db.acc.find(x => x.id === id);

  return (
    a
      ? html`
          <i class="ai" style="${gradientVars(accountColor(id))}" aria-hidden="true">
            ${ACCOUNT_EMOJI[a.kind]}
          </i>
        `
      : '<i class="ai none" aria-hidden="true">＋</i>'
  );
};

const parentOf = c => {
  const p = c && c.par ? findItem('cat', c.par) : null;
  return p && !p.gone && !p.par && p.id !== c.id && p.type === c.type ? p : null;
};

const topCategoryId = id => {
  const p = parentOf(id && findItem('cat', id));
  return p ? p.id : id;
};

const childrenOf = id => listItems('cat').filter(c => {
  const p = parentOf(c);
  return p && p.id === id;
});

/* parents in the given order, each followed by its subcategories */
const categoryTree = (list, cmp) => {
  const o = [];

  list.filter(c => !parentOf(c))
    .sort(cmp)
    .forEach(p => {
      o.push({ c: p });
      const k = list.filter(c => {
        const q = parentOf(c);
        return q && q.id === p.id;
      }).sort(cmp);
      k.forEach((c, i) => o.push({ c, kid: 1, last: i === k.length - 1 }));
    });
  return o;
};

const childClass = x => x.kid ? ' kid' + (x.last ? ' last' : '') : '';
const colorDot = c => `<i class="cdot" style="--c:${c}" aria-hidden="true"></i>`;

const emojiTile = l => html`
  <span class="av em" style="--c:${l.col}" aria-hidden="true">${esc(l.em)}</span>
`;

const fillDefaultCategories = () => db.pay.forEach(p => {
  if (itemName('cat', p.def)) return;
  const t = listItems('tx').filter(t => t.pay === p.id && itemName('cat', t.cat)).sort(newestFirst)[0];
  if (t) p.def = t.cat;
});
