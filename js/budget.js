/* Budget tab on Insights: a monthly limit per expense category, saved on the category as "bud". */

const hasBudget = c => c.bud > 0;
const budgetCategories = () => listItems('cat').filter(c => c.type === 'out' && hasBudget(c));

/* The month being shown, never later than this month. */
const budgetRange = () => currentRange('month', state.budgetMonth || today());

/* Spending in a category in these records. A parent category includes its subcategories. */
const spentIn = (records, id) =>
  records.reduce(
    (sum, t) => t.type === 'out' && (t.cat === id || topCategoryId(t.cat) === id) ? sum + t.amt : sum,
    0,
  );

/* Totals skip a subcategory when its parent has a budget too, so nothing counts twice. */
function budgetSummary() {
  const r = budgetRange();
  const records = recordsBetween(r.a, rangeEnd(r));
  const rows = budgetCategories()
    .map(c => ({ c, limit: c.bud, spent: spentIn(records, c.id) }))
    .sort((a, b) => b.spent / b.limit - a.spent / a.limit || a.c.name.localeCompare(b.c.name));
  const counted = rows.filter(x => {
    const parent = parentOf(x.c);
    return !parent || !hasBudget(parent);
  });
  const limit = counted.reduce((sum, x) => sum + x.limit, 0);
  const spent = counted.reduce((sum, x) => sum + x.spent, 0);
  return { r, rows, limit, spent, outside: sumOfType(records, 'out') - spent };
}

const budgetMonthBar = () => {
  const r = budgetRange();

  return html`
    <div class="tf">
      <button
        class="ib"
        data-a="budgetStep"
        data-v="-1"
        aria-label="${T('Previous month', 'Bulan sebelumnya')}">
        ${iconSvg('l')}
      </button>
      <span class="mid">${r.l}</span>
      <button
        class="ib"
        data-a="budgetStep"
        data-v="1"
        aria-label="${T('Next month', 'Bulan berikutnya')}" ${r.b < today() ? '' : 'disabled'}>
        ${iconSvg('r')}
      </button>
    </div>
  `;
};

function stepBudgetMonth(n) {
  const d = parseDate(budgetRange().a);
  state.budgetMonth = toDateString(new Date(d.getFullYear(), d.getMonth() + n, 1));
  render();
}

function budgetCard({ r, limit, spent }) {
  const left = limit - spent;
  const used = Math.round(spent / limit * 100);
  const daysLeft = daysBetween(today(), r.b) + 1;
  const now = daysLeft > 0;
  const title =
    left < 0
      ? T('Over budget', 'Lewat budget')
      : now
      ? T('Left to spend', 'Sisa budget')
      : T('Left over', 'Sisa budget');

  return html`
    <section class="field budget-card m-${left < 0 ? 'out' : 'worth'}">
      <div class="pad">
        <small>${title}</small>
        <div class="big">${bigAmountHtml(Math.abs(left))}</div>
        <span class="pg">
          <i
            role="progressbar"
            aria-label="${T('Budget used', 'Budget terpakai')}"
            aria-valuemin="0"
            aria-valuemax="100"
            aria-valuenow="${Math.min(100, used)}">
            <u style="width:${Math.min(100, used)}%"></u>
          </i>
          <em>
            ${formatRupiah(spent)} ${T('of', 'dari')} ${formatRupiah(limit)} ${T('spent', 'terpakai')}
          </em>
        </span>
        ${
          now && left > 0
            ? html`
                <small>
                  ${
                    daysLeft === 1
                      ? T('Last day of the month', 'Hari terakhir bulan ini')
                      : T(
                          `About ${formatRupiah(left / daysLeft)} a day for the next ${daysLeft} days`,
                          `Sekitar ${formatRupiah(left / daysLeft)} per hari untuk ${daysLeft} hari ke depan`,
                        )
                  }
                </small>
              `
            : ''
        }
      </div>
    </section>
  `;
}

const budgetRow = ({ c, limit, spent }) => {
  const over = spent > limit;

  return html`
    <button class="row share budget-row${over ? ' over' : ''}" data-a="budget" data-v="${c.id}">
      ${emojiTile(categoryLook(c))}
      <span class="t">
        <b>${esc(c.name)}</b>
        <small>${formatRupiah(spent)} ${T('of', 'dari')} ${formatRupiah(limit)}</small>
      </span>
      <span class="n ${over ? 'c-out' : ''}">
        ${shortAmount(Math.abs(limit - spent))}
        <small>${over ? T('over', 'lewat') : T('left', 'sisa')}</small>
      </span>
      <span class="pb" aria-hidden="true">
        ${spent ? `<i style="width:${Math.min(100, spent / limit * 100)}%"></i>` : ''}
      </span>
    </button>
  `;
};

function budgetTab() {
  const summary = budgetSummary();

  if (!summary.rows.length) {
    return html`
      <div class="pad">
        <div class="empty">
          <b>${T('No budget yet', 'Belum ada budget')}</b>
          ${
            T(
              'Set a monthly limit for a category and see how much is left.',
              'Tentukan batas bulanan per kategori, lalu lihat sisanya.',
            )
          }
          <button class="btn" data-a="budget">${T('Add a budget', 'Tambah budget')}</button>
        </div>
      </div>
    `;
  }

  return html`
    ${budgetCard(summary)}
    <div class="pad">
      <div class="hd">
        <h2>${T('Monthly budgets', 'Budget bulanan')}</h2>
        <button class="lk" data-a="budget">${iconSvg('plus')}${T('Add', 'Tambah')}</button>
      </div>
      <div class="box">${summary.rows.map(budgetRow).join('')}</div>
      ${
        summary.outside > 0
          ? html`
              <p class="hint">
                ${
                  T(
                    `${formatRupiah(summary.outside)} went to categories without a budget.`,
                    `${formatRupiah(summary.outside)} keluar di kategori tanpa budget.`,
                  )
                }
              </p>
            `
          : ''
      }
    </div>
  `;
}

/* Average monthly spending over the three full months before this one, to help pick a limit. */
function budgetHint(id) {
  if (!id) return '';
  const first = parseDate(currentRange('month', today()).a);
  const from = toDateString(new Date(first.getFullYear(), first.getMonth() - 3, 1));
  const average = spentIn(recordsBetween(from, addDays(toDateString(first), -1)), id) / 3;
  return average
    ? T(
        `You spent about ${formatRupiah(average)} a month here over the last 3 months.`,
        `Rata-rata ${formatRupiah(average)} per bulan di sini selama 3 bulan terakhir.`,
      )
    : '';
}

function budgetForm(id) {
  const c = id && findItem('cat', id);
  const free = listItems('cat').filter(x => x.type === 'out' && !hasBudget(x));

  if (!c && !free.length) {
    return toast(
      budgetCategories().length
        ? T('Every category has a budget.', 'Semua kategori sudah punya budget.')
        : T('Add an expense category first.', 'Tambah kategori pengeluaran dulu.'),
    );
  }

  const save = () => {
    const category = id || $('#budgetCategory').value;
    const limit = +$('#f3').value.replace(/\D/g, '');
    if (!category) return T('Choose a category.', 'Pilih kategorinya dulu.');
    if (!limit) return T('Set a monthly limit.', 'Isi batas bulanannya dulu.');
    rememberForUndo();
    putItem('cat', { id: category, bud: limit });
    finishChange(T('Budget saved', 'Budget tersimpan'));
  };

  if (c) {
    save.del = () => askFirst({
      title: T(`Delete the ${c.name} budget?`, `Hapus budget ${c.name}?`),
      text: T('The category and its records stay.', 'Kategori dan transaksinya tetap ada.'),
      button: T('Delete', 'Hapus'),
      run: () => {
        rememberForUndo();
        putItem('cat', { id, bud: 0 });
        finishChange(T('Budget deleted', 'Budget dihapus'));
      },
    });
  }

  const options = categoryTree(listItems('cat').filter(x => x.type === 'out'), (a, b) =>
    a.name.localeCompare(b.name))
    .filter(x => !hasBudget(x.c))
    .map(x => `<option value="${x.c.id}">${x.kid ? '└ ' : ''}${esc(x.c.name)}</option>`)
    .join('');

  openForm(
    c ? esc(c.name) : T('New budget', 'Budget baru'),
    (c
      ? ''
      : html`
          <label class="lb" for="budgetCategory">${T('Category', 'Kategori')}</label>
          <select class="inp" id="budgetCategory">
            <option value="">${T('Choose one', 'Pilih satu')}</option>
            ${options}
          </select>
        `)
      + html`
        <label class="lb" for="f3">${T('Limit per month', 'Batas per bulan')}</label>
        <div class="bl">
          <span aria-hidden="true">Rp</span>
          <input
            id="f3"
            value="${c ? formatNumber(c.bud) : ''}"
            inputmode="numeric"
            pattern="[0-9.]*"
            autocomplete="off"
            placeholder="0">
        </div>
        <p class="hint" id="budgetHint">${budgetHint(id)}</p>
      `,
    save,
  );
}

document.addEventListener('change', e => {
  if (e.target.id === 'budgetCategory') $('#budgetHint').textContent = budgetHint(e.target.value);
});
