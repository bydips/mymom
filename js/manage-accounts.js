/* Manage accounts sheet, with drag to reorder. */

function manageAccountsSheet() {
  const l = listItems('acc');

  openSheet(
    mainSheet,
    T('Manage accounts', 'Kelola akun'),
    html`
      <div class="db">
        <div class="mgn">
          <button data-a="eAcc">
            ${iconSvg('plus')}
            <b>${T('Account', 'Akun')}</b>
            <small>${T('Bank, wallet, cash', 'Bank, dompet, tunai')}</small>
          </button>
          <button data-a="epk">
            ${iconSvg('plus')}
            <b>${T('Pocket', 'Kantong')}</b>
            <small>${T('Save for a goal', 'Nabung untuk target')}</small>
          </button>
        </div>
        <section class="sec mgs">
          <div class="gp" id="mgl">
            ${
              l.map(a => html`
                <div class="mrow" data-v="${a.id}">
                  <button class="me" data-a="eAcc" data-v="${a.id}">
                    <span class="md" style="${gradientVars(accountColor(a.id))}" aria-hidden="true">
                      ${ACCOUNT_EMOJI[a.kind]}
                    </span>
                    <span class="t">
                      <b>${esc(a.name)}</b>
                      <small>
                        ${tr(a.kind)}
                        ${pocketOf(a.id) ? ' · ' + pocketPercent(a, accountBalance(a)) + '%' : ''}
                      </small>
                      ${
                        pocketOf(a.id)
                          ? html`
                              <span class="pg mini">
                                <i>
                                  <u
                                    style="width:${
                                      Math.min(100, pocketPercent(a, accountBalance(a)))
                                    }%;background:${accountColor(a.id)}"></u>
                                </i>
                              </span>
                            `
                          : ''
                      }
                    </span>
                  </button>
                  <button
                    class="grip"
                    aria-label="${T('Reorder', 'Urutkan')} ${esc(a.name)}. ${
                      T('Use up and down arrows', 'Gunakan panah atas dan bawah')
                    }">
                    ${iconSvg('grip')}
                  </button>
                </div>
              `)
                .join('')
            }
          </div>
        </section>
        ${
          l.length > 1
            ? html`
                <p class="mh">
                  ${
                    T(
                      'Tap to edit or delete. Drag to reorder.',
                      'Ketuk untuk edit atau hapus. Geser untuk mengurutkan.',
                    )
                  }
                </p>
              `
            : ''
        }
      </div>
    `,
    'mga',
  );
}

function saveAccountOrder() {
  [...document.querySelectorAll('#mgl .mrow')].forEach((x, i) => {
    if (findItem('acc', x.dataset.v).ord !== i) {
      putItem('acc', { id: x.dataset.v, ord: i });
    }
  });
  saveDb();
  render();
}

/* Reorder: drag the handle, or use the up and down arrow keys. */
document.addEventListener('pointerdown', e => {
  const h = e.target.closest('.grip');
  if (!h || e.button > 0 || document.querySelector('.mrow.drag')) return;
  e.preventDefault();
  try {
    h.setPointerCapture(e.pointerId);
  } catch (_) {}
  const row = h.parentElement;
  const box = row.parentElement;
  const rows = [...box.children];
  const from = rows.indexOf(row);
  const tops = rows.map(x => x.offsetTop);
  const hs = rows.map(x => x.offsetHeight);
  const step = hs[from];
  let sc = box.parentElement;
  while (sc
    && !(sc.scrollHeight > sc.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) {
    sc = sc.parentElement;
  }
  let y = e.clientY;
  let to = from;
  let raf = 0;
  const y0 = y;
  const s0 = sc ? sc.scrollTop : 0;
  row.classList.add('drag');
  box.classList.add('sorting');
  navigator.vibrate?.(8);

  const frame = () => {
    raf = requestAnimationFrame(frame);
    if (sc) {
      const r = sc.getBoundingClientRect();
      const d = y < r.top + 56 ? -6 : y > r.bottom - 56 ? 6 : 0;
      if (d) sc.scrollTop += d;
    }
    const dy = Math.max(
      tops[0] - tops[from],
      Math.min(tops.at(-1) + hs.at(-1) - tops[from] - step, y - y0 + (sc ? sc.scrollTop - s0 : 0)),
    );
    const mid = tops[from] + dy + step / 2;
    to = from;
    rows.forEach((x, i) => {
      const c = tops[i] + hs[i] / 2;
      if (i < from && mid < c) to = Math.min(to, i);
      if (i > from && mid > c) to = Math.max(to, i);
    });
    row.style.transform = `translate3d(0,${dy}px,0) scale(1.02)`;

    rows.forEach((x, i) => {
      if (x !== row) {
        x.style.transform =
          i >= to && i < from
            ? `translate3d(0,${step}px,0)`
            : i <= to && i > from
            ? `translate3d(0,${-step}px,0)`
            : '';
      }
    });
  };

  const mv = ev => {
    y = ev.clientY;
  };

  const up = () => {
    cancelAnimationFrame(raf);
    h.removeEventListener('pointermove', mv);
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => h.removeEventListener(n, up));
    const end = to > from ? tops[to] + hs[to] - step - tops[from] : tops[to] - tops[from];
    row.classList.add('drop');
    row.style.transform = `translate3d(0,${end}px,0)`;

    setTimeout(
      () => {
        box.classList.remove('sorting');
        rows.forEach(x => x.style.transform = '');
        row.classList.remove('drag', 'drop');
        if (to !== from) {
          to > from ? rows[to].after(row) : rows[to].before(row);
          saveAccountOrder();
        }
      },
      170,
    );
  };

  h.addEventListener('pointermove', mv);
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => h.addEventListener(n, up));
  frame();
});

document.addEventListener('keydown', e => {
  const h = e.target.closest?.('.grip');
  if (!h || !/^Arrow(Up|Down)$/.test(e.key)) return;
  e.preventDefault();
  const row = h.parentElement;
  const o = e.key === 'ArrowUp' ? row.previousElementSibling : row.nextElementSibling;
  if (!o) return;
  e.key === 'ArrowUp' ? o.before(row) : o.after(row);
  h.focus();
  saveAccountOrder();
});
