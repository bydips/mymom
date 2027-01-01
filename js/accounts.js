/* Accounts page: account list, swipeable cards and savings pockets. */

const pocketOf = id => {
  const a = id && findItem('acc', id);
  return a && a.kind === 'Pocket' && a.target > 0 ? a : null;
};

const pocketPercent = (a, b) => Math.max(0, Math.floor(b / a.target * 100));

const pocketBar = (id, b) => {
  const a = pocketOf(id);
  if (!a) return '';
  const p = pocketPercent(a, b);

  return html`
    <span class="pg">
      <i
        role="progressbar"
        aria-valuemin="0"
        aria-valuemax="100"
        aria-valuenow="${Math.min(100, p)}">
        <u style="width:${Math.min(100, p)}%"></u>
      </i>
      <em>
        ${
          p >= 100
            ? T('Target reached', 'Target tercapai')
            : p + '% ' + T('of', 'dari') + ' ' + formatRupiah(a.target)
        }
      </em>
    </span>
  `;
};

/* Shown while every account is still at zero and nothing is recorded. */
const balancesNote = () =>
  listItems('acc').length && !listItems('tx').length && listItems('acc').every(a => !a.open)
    ? html`
        <div class="infobox notice balances-note">
          <b>${T('Fill in your balances', 'Isi saldo akunmu')}</b>
          ${
            T(
              'Every account is still at zero. Tap Manage to set a balance, or to delete the accounts you don’t use.',
              'Semua akun masih nol. Ketuk Kelola untuk mengisi saldo, atau menghapus akun yang tidak kamu pakai.',
            )
          }
        </div>
      `
    : '';

const ACCOUNT_ICONS = {
  Bank: 'case',
  'E-wallet': 'phone',
  Cash: 'wallet',
  Savings: 'up',
  Credit: 'bill',
  Investment: 'pie',
  Other: 'more',
  Pocket: 'pie',
};

const accountFeedHtml = () => {
  const r = currentRange();
  const c = state.accountId;
  return recordFeed(
    recordsBetween(r.a, r.b).filter(t => !c || t.acc === c || t.to === c).sort(newestFirst),
    c,
    state.listLimit,
  );
};

function accountsPage() {
  const l = listItems('acc').map(a => ({ ...a, b: accountBalance(a) }));
  if (state.accountId && !l.some(a => a.id === state.accountId)) {
    state.accountId = '';
    state.cardsOpen = false;
  }
  const net = l.reduce((s, a) => s + a.b, 0);
  const add = `<button class="mgb" data-a="mga">${T('Manage', 'Kelola')}</button>`;

  if (!state.cardsOpen) {
    const li = (id, n, k, b) => html`
      <button
        class="al${id ? '' : ' all'}" ${id ? `style="${gradientVars(accountColor(id))}"` : ''} data-a="card"
        data-v="${id}">
        <span class="av" aria-hidden="true">${id ? ACCOUNT_EMOJI[k] : '💼'}</span>
        <span class="t"><b>${esc(n)}</b><small>${tr(k)}</small></span>
        <span class="n">${formatRupiah(b)}</span>
        ${iconSvg('r')}
        ${pocketBar(id, b)}
      </button>
    `;

    return (
      stickyHeader(html`
        <div class="pad" style="padding-bottom:6px">${pageHeader(tr('Accounts'), add)}</div>
      `)
        + `<div class="pad">${balancesNote()}</div>`
        + html`
          <div class="pad als">
            ${
              li(
                '',
                T('All accounts', 'Semua akun'),
                T('Net worth today', 'Total saldo hari ini'),
                net,
              )
            }
            ${l.map(a => li(a.id, a.name, a.kind, a.b)).join('')}
          </div>
        `
    );
  }

  const cd = (id, n, k, b) => html`
    <div
      class="cd${id ? '' : ' all'}" ${id ? `style="${gradientVars(accountColor(id))}"` : ''} data-id="${
        id
      }">
      <button data-a="card" data-v="${id}" aria-pressed="${state.accountId === id}">
        <span class="cn">${esc(n)}</span>
        <small>${tr(k)}</small>
        <b>${formatRupiah(b)}</b>
        ${pocketBar(id, b)}
      </button>
    </div>
  `;

  return (
    stickyHeader(
      html`
        <div class="pad">
          <div class="bar">
            <div>
              <button
                class="ib"
                style="margin-left:-12px"
                data-a="accs"
                aria-label="${T('Back to accounts', 'Kembali ke akun')}">
                ${iconSvg('l')}
              </button>
              <h1>${tr('Accounts')}</h1>
            </div>
          </div>
        </div>
        <div class="car" id="car">
          ${
            cd(
              '',
              T('All accounts', 'Semua akun'),
              T('Net worth today', 'Total saldo hari ini'),
              net,
            )
          }
          ${l.map(a => cd(a.id, a.name, a.kind, a.b)).join('')}
        </div>
        <div class="dots" id="dots" aria-hidden="true">
          ${
            ['', ...l.map(a => a.id)].map(i => `<i class="${i === state.accountId ? 'on' : ''}"></i>`).join(
              '',
            )
          }
        </div>
        <div class="pad" style="padding-bottom:6px">${timeframeBar()}</div>
      `,
      'acf',
    )
      + `<div class="pad" id="lst">${accountFeedHtml()}</div>`
  );
}

function selectCard(id) {
  state.accountId = id;
  state.listLimit = FEED_STEP;
  $('#lst').innerHTML = accountFeedHtml();
  scrollTo(0, 0);
  document
    .querySelectorAll('.cd')
    .forEach((c, i) => {
      const on = c.dataset.id === id;
      c.firstElementChild.setAttribute('aria-pressed', on);
      $('#dots').children[i].className = on ? 'on' : '';
    });
}

let carouselTimer;

const setupCarousel = () => {
  const c = $('#car');
  if (!c) return;
  const k = [...c.children];
  const i = k.findIndex(x => x.dataset.id === state.accountId);
  const g = () => k[1] ? k[1].offsetLeft - k[0].offsetLeft : 1;
  c.scrollLeft = i * g();

  c.addEventListener(
    'scroll',
    () => {
      clearTimeout(carouselTimer);
      carouselTimer = setTimeout(
        () => {
          if (c.scrollWidth <= c.clientWidth + 2) return;
          const x = k[Math.min(k.length - 1, Math.round(c.scrollLeft / g()))];
          if (x && x.dataset.id !== state.accountId) selectCard(x.dataset.id);
        },
        90,
      );
    },
    { passive: true },
  );
};
