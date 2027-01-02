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

/* Fine crossing waves, like the print on a banknote, for the All accounts card. */
const banknotePattern = () => {
  const waves = Array.from({ length: 15 }, (_, i) => {
    const height = 42 - i * 6;
    const points = Array.from({ length: 58 }, (_, j) => {
      const x = j * 6;
      const y = 46 + height * Math.sin(x / 46 + i * .09) * (.55 + x / 760);
      return x + ' ' + y.toFixed(1);
    });
    return `<path d="M${points.join('L')}"/>`;
  });
  return html`
    <svg class="al-pattern" viewBox="0 0 342 92" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
      ${waves.join('')}
    </svg>
  `;
};

/* "12 accounts • 4 pockets"; a part with nothing in it is left out. */
const accountCount = list => {
  const pockets = list.filter(a => a.kind === 'Pocket').length;
  const accounts = list.length - pockets;
  return [
    accounts && T(`${accounts} account${accounts > 1 ? 's' : ''}`, `${accounts} akun`),
    pockets && T(`${pockets} pocket${pockets > 1 ? 's' : ''}`, `${pockets} kantong`),
  ].filter(Boolean).join(' • ');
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
    const allCard = html`
      <div class="al-top">
        <button class="al all" data-a="card" data-v="">
          ${banknotePattern()}
          <span class="av" aria-hidden="true">💼</span>
          <span class="t">
            <span class="al-name">
              <b>${T('All accounts', 'Semua akun')}</b>
              <small>${accountCount(l)}</small>
            </span>
            <span class="total">${formatRupiah(net)}</span>
          </span>
          ${iconSvg('r')}
        </button>
        <button
          class="al-eye"
          data-a="hide"
          role="switch"
          aria-checked="${amountsHidden}"
          aria-label="${T('Hide amounts', 'Sembunyikan nominal')}">
          ${iconSvg(amountsHidden ? 'eyeoff' : 'eye')}
        </button>
      </div>
    `;

    const card = a => html`
      <button class="al" style="${gradientVars(accountColor(a.id))}" data-a="card" data-v="${a.id}">
        <span class="av" aria-hidden="true">${ACCOUNT_EMOJI[a.kind]}</span>
        <span class="t"><b>${esc(a.name)}</b><small>${tr(a.kind)}</small></span>
        <span class="n">${formatRupiah(a.b)}</span>
        ${iconSvg('r')}
        ${pocketBar(a.id, a.b)}
      </button>
    `;

    return (
      stickyHeader(html`
        <div class="pad" style="padding-bottom:6px">${pageHeader(tr('Accounts'), add)}</div>
      `)
        + `<div class="pad">${balancesNote()}</div>`
        + html`
          <div class="pad als">
            ${allCard}
            ${l.map(card).join('')}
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
        ${id ? '' : banknotePattern()}
        <span class="cn">${esc(n)}</span>
        <small>${tr(k)}</small>
        <b>${formatRupiah(b)}</b>
        ${pocketBar(id, b)}
      </button>
      ${
        id
          ? html`
              <button class="cd-edit" data-a="eAcc" data-v="${id}" aria-label="Edit ${esc(n)}">
                ${iconSvg('edit')}
                Edit
              </button>
            `
          : ''
      }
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
