/* Backup, restore, and export to CSV, Excel and PDF. */

/* Returns false when the browser refused. */
function downloadFile(name, data) {
  try {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data]));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast(T('Saved', 'Tersimpan'));
    return true;
  } catch (e) {
    toast(T('Not saved', 'Gagal menyimpan'));
    return false;
  }
}

function exportCsv() {
  const q = s => {
    s = String(s ?? '');
    if (/^[=+\-@]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  };

  downloadFile(
    'my-mom-records-' + today() + '.csv',
    [
      'Date,Type,Amount,Account,To,Category,Payee,Note',
      ...listItems('tx')
        .sort(newestFirst)
        .map(t => [
          q(t.date),
          q({ in: 'Income', out: 'Expense', move: 'Transfer' }[t.type]),
          t.amt,
          q(accountName(t.acc)),
          q(accountName(t.to)),
          q(itemName('cat', t.cat)),
          q(itemName('pay', t.pay)),
          q(t.note),
        ].join(',')),
    ].join('\n'),
  );
}

const EXPORT_COLUMNS = ['Date', 'Type', 'Amount', 'Account', 'To', 'Category', 'Payee', 'Note'];

const exportRows = () => listItems('tx')
  .sort(newestFirst)
  .map(t => [
    t.date,
    { in: 'Income', out: 'Expense', move: 'Transfer' }[t.type],
    t.amt,
    accountName(t.acc),
    accountName(t.to),
    itemName('cat', t.cat),
    itemName('pay', t.pay),
    t.note || '',
  ]);

const CRC_TABLE = [...Array(256)].map((_, n) => {
  for (let k = 0; k < 8; k++) {
    n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  }
  return n >>> 0;
});

function makeZip(files) {
  const en = new TextEncoder();
  const parts = [];
  const dir = [];
  let off = 0;

  const bin = a => {
    const v = new DataView(new ArrayBuffer(a.reduce((n, x) => n + x[0], 0)));
    let p = 0;
    a.forEach(([n, x]) => {
      n === 2 ? v.setUint16(p, x, true) : v.setUint32(p, x, true);
      p += n;
    });
    return new Uint8Array(v.buffer);
  };

  files.forEach(([name, text]) => {
    const nb = en.encode(name);
    const d = en.encode(text);
    let c = -1;
    for (const x of d) {
      c = CRC_TABLE[(c ^ x) & 255] ^ (c >>> 8);
    }
    c = (c ^ -1) >>> 0;

    const meta = [
      [2, 20],
      [2, 0x800],
      [2, 0],
      [2, 0],
      [2, 33],
      [4, c],
      [4, d.length],
      [4, d.length],
      [2, nb.length],
      [2, 0],
    ];
    parts.push(bin([[4, 0x04034b50], ...meta]), nb, d);
    dir.push(bin([[4, 0x02014b50], [2, 20], ...meta, [2, 0], [2, 0], [2, 0], [4, 0], [4, off]]), nb);
    off += 30 + nb.length + d.length;
  });
  const size = dir.reduce((n, x) => n + x.length, 0);

  return new Blob([
    ...parts,
    ...dir,
    bin([
      [4, 0x06054b50],
      [2, 0],
      [2, 0],
      [2, files.length],
      [2, files.length],
      [4, size],
      [4, off],
      [2, 0],
    ]),
  ]);
}

function exportExcel() {
  const x = v => String(v)
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  const str = (v, st = '') => html`
    <c t="inlineStr"${st}><is><t xml:space="preserve">${x(v)}</t></is></c>
  `;
  const day = d => Math.round((Date.parse(d + 'T00:00:00Z') - Date.UTC(1899, 11, 30)) / 864e5);

  const rows = [
    `<row>${EXPORT_COLUMNS.map(h => str(h, ' s="3"')).join('')}</row>`,
    ...exportRows().map(v => html`
      <row>
        <c s="1"><v>${day(v[0])}</v></c>
        ${str(v[1])}
        <c s="2"><v>${v[2]}</v></c>
        ${v.slice(3).map(c => str(c)).join('')}
      </row>
    `),
  ];
  const M1 = 'http://schemas.openxmlformats.org/';
  const ns = M1 + 'spreadsheetml/2006/main';
  const rn = M1 + 'officeDocument/2006/relationships';
  const ct = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
  const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';

  const rels = a => html`
    ${head}
    <Relationships xmlns="${M1}package/2006/relationships">
      ${
        a.map(([t, to], i) => `<Relationship Id="rId${i + 1}" Type="${rn}/${t}" Target="${to}"/>`)
          .join('')
      }
    </Relationships>
  `;

  downloadFile(
    'my-mom-records-' + today() + '.xlsx',
    makeZip([
      [
        '[Content_Types].xml',
        html`
          ${head}
          <Types xmlns="${M1}package/2006/content-types">
            <Default
              Extension="rels"
              ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
            <Default Extension="xml" ContentType="application/xml"/>
            <Override PartName="/xl/workbook.xml" ContentType="${ct}sheet.main+xml"/>
            <Override PartName="/xl/worksheets/sheet1.xml" ContentType="${ct}worksheet+xml"/>
            <Override PartName="/xl/styles.xml" ContentType="${ct}styles+xml"/>
          </Types>
        `,
      ],
      ['_rels/.rels', rels([['officeDocument', 'xl/workbook.xml']])],
      [
        'xl/workbook.xml',
        html`
          ${head}
          <workbook xmlns="${ns}" xmlns:r="${rn}">
            <sheets><sheet name="Records" sheetId="1" r:id="rId1"/></sheets>
          </workbook>
        `,
      ],
      [
        'xl/_rels/workbook.xml.rels',
        rels([['worksheet', 'worksheets/sheet1.xml'], ['styles', 'styles.xml']]),
      ],
      [
        'xl/styles.xml',
        html`
          ${head}
          <styleSheet xmlns="${ns}">
            <fonts count="2">
              <font><sz val="11"/><name val="Calibri"/></font>
              <font><b/><sz val="11"/><name val="Calibri"/></font>
            </fonts>
            <fills count="2">
              <fill><patternFill patternType="none"/></fill>
              <fill><patternFill patternType="gray125"/></fill>
            </fills>
            <borders count="1"><border/></borders>
            <cellStyleXfs count="1"><xf/></cellStyleXfs>
            <cellXfs count="4">
              <xf/>
              <xf numFmtId="14" applyNumberFormat="1"/>
              <xf numFmtId="3" applyNumberFormat="1"/>
              <xf fontId="1" applyFont="1"/>
            </cellXfs>
          </styleSheet>
        `,
      ],
      [
        'xl/worksheets/sheet1.xml',
        html`
          ${head}
          <worksheet xmlns="${ns}">
            <sheetViews>
              <sheetView workbookViewId="0">
                <pane ySplit="1" topLeftCell="A2" state="frozen"/>
              </sheetView>
            </sheetViews>
            <cols>
              ${
                [12, 10, 14, 14, 14, 18, 24, 30]
                  .map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`)
                  .join('')
              }
            </cols>
            <sheetData>${rows.join('')}</sheetData>
          </worksheet>
        `,
      ],
    ]),
  );
}

function exportPdf() {
  const all = exportRows();
  const W = 842;
  const H = 595;
  const per = 32;
  const pages = [];

  const txt = (v, n) => {
    v = [...String(v).normalize('NFC')].map(c => /[\x20-\x7e\xa0-\xff]/.test(c) ? c : '?').join('');
    if (v.length > n) v = v.slice(0, n - 2) + '..';
    return v.replace(/[\\()]/g, '\\$&');
  };

  const T = (x, y, v, f = 'F1', sz = 9) => `BT /${f} ${sz} Tf ${x} ${y} Td (${v}) Tj ET\n`;

  const COL = [
    [36, 'Date', 0, 12],
    [100, 'Type', 1, 10],
    [232, 'Amount', 2, 16],
    [250, 'Account', 3, 26],
    [388, 'Category', 5, 20],
    [500, 'Payee', 6, 28],
    [650, 'Note', 7, 32],
  ];

  const total = k => formatNumber(all.filter(v => v[1] === k).reduce((n, v) => n + v[2], 0));

  for (let i = 0; i < Math.max(1, all.length); i += per) {
    let c =
      T(36, H - 40, 'My MoM records', 'F2', 14)
        + T(36, H - 56, `Exported ${today()}. ${all.length} records. Income Rp ${total('Income')}. Expense Rp ${total('Expense')}.`);
    let y = H - 80;
    COL.forEach(([x, h]) => c += T(h === 'Amount' ? x - 28 : x, y, h, 'F2'));
    c += `0.8 G ${36} ${y - 6} m ${W - 36} ${y - 6} l S\n`;

    all.slice(i, i + per)
      .forEach(v => {
        y -= 14;
        COL.forEach(([x, h, k, n]) => {
          let cell = k === 2 ? formatNumber(v[2]) : k === 3 && v[4] ? v[3] + ' > ' + v[4] : v[k];
          cell = txt(cell, n);
          c += k === 2 ? T((x - cell.length * 5.4).toFixed(1), y, cell, 'F3') : T(x, y, cell);
        });
      });
    c += T(W - 90, 24, `Page ${pages.length + 1} of ${Math.max(1, Math.ceil(all.length / per))}`);
    pages.push(c);
  }

  const font = n => `<< /Type /Font /Subtype /Type1 /BaseFont /${n} /Encoding /WinAnsiEncoding >>`;

  const obj = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((p, i) => 6 + i * 2 + ' 0 R').join(' ')}] >>`,
    font('Helvetica'),
    font('Helvetica-Bold'),
    font('Courier'),
  ];
  pages.forEach((c, i) => obj.push(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents ${7 + i * 2} 0 R >>`,
    `<< /Length ${c.length} >>\nstream\n${c}\nendstream`,
  ));
  let f = '%PDF-1.4\n';
  const at = obj.map((o, i) => {
    const p = f.length;
    f += `${i + 1} 0 obj\n${o}\nendobj\n`;
    return p;
  });
  const x = f.length;
  f += `xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${at.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${obj.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`;
  downloadFile('my-mom-records-' + today() + '.pdf', Uint8Array.from(f, c => c.charCodeAt(0) & 255));
}

function cleanBackup(o) {
  const id = x => typeof x === 'string' && /^[\w-]{1,64}$/.test(x);
  const st = (x, n = 120) => String(x ?? '').slice(0, n);
  const nu = x => {
    if (!Number.isFinite(x)) throw 0;
    return x;
  };

  const R = (k, f) => {
    if (!Array.isArray(o[k])) throw 0;
    return o[k].map(x => {
      if (!id(x.id)) throw 0;
      return {
        id: x.id,
        updated: +x.updated || 0,
        dirty: 1,
        ...(x.gone ? { gone: 1 } : {}),
        ...f(x),
      };
    });
  };

  const ref = x => id(x) ? x : '';
  const nn = x => st(x.name).trim() || 'Unnamed';

  const record = x => {
    if (
      !/^\d{4}-\d\d-\d\d$/.test(x.date)
        || !['in', 'out', 'move'].includes(x.type)
        || !(nu(x.amt) > 0)
    ) {
      throw 0;
    }

    return {
      date: x.date,
      type: x.type,
      amt: x.amt,
      acc: ref(x.acc),
      to: ref(x.to),
      cat: ref(x.cat),
      pay: ref(x.pay),
      note: st(x.note),
      rep: Object.hasOwn(REPEAT_NAMES, x.rep) ? x.rep : '',
      rd: +x.rd || 0,
      sid: ref(x.sid),
      ...(x.plan ? { plan: 1 } : {}),
    };
  };

  const stopped = (Array.isArray(o.stopped) ? o.stopped : []).map(x => {
    if (!id(x.id) || !id(x.tx?.id)) throw 0;
    return { id: x.id, tx: { id: x.tx.id, ...record(x.tx) } };
  });

  return {
    acc: R('acc', x => ({
      name: nn(x),
      kind: ACCOUNT_ICONS[x.kind] ? x.kind : 'Bank',
      open: nu(x.open),
      ...(Number.isFinite(x.target) && x.target > 0 ? { target: x.target } : {}),
      ...(Number.isFinite(x.ord) ? { ord: x.ord } : {}),
      col: HEX_COLOR.test(x.col) ? x.col : '',
    })),
    cat: R('cat', x => ({
      name: nn(x),
      icon: Object.hasOwn(ICONS, x.icon) ? x.icon : 'tag',
      grp: st(x.grp, 40) || 'Personal',
      type: x.type === 'in' ? 'in' : 'out',
      em: st(x.em, 16),
      col: HEX_COLOR.test(x.col) ? x.col : '',
      par: ref(x.par),
      ...(Number.isFinite(x.bud) && x.bud > 0 ? { bud: x.bud } : {}),
    })),
    pay: R('pay', x => ({
      name: nn(x),
      def: ref(x.def),
      ...(x.type === 'in' || x.type === 'out' ? { type: x.type } : {}),
      em: st(x.em, 16),
      col: HEX_COLOR.test(x.col) ? x.col : '',
    })),
    tx: R('tx', record),
    ...(stopped.length ? { stopped } : {}),
  };
}

function restoreSheet() {
  openSheet(
    mainSheet,
    T('Restore a backup', 'Pulihkan dari backup'),
    html`
      <div class="db">
        <label class="lb" for="bf">
          ${T('Choose your My MoM backup file', 'Pilih file backup My MoM')}
        </label>
        <input class="inp" type="file" id="bf" accept=".json,application/json" style="padding:11px">
        <p id="er" class="rd" role="alert" style="font-size:14px;padding-top:8px"></p>
        <button class="btn" data-a="rst">${T('Replace my data', 'Ganti data saat ini')}</button>
      </div>
    `,
  );
}

async function restoreBackup() {
  let o;
  const f = $('#bf').files[0];
  if (!f) {
    return showError(T('Choose a backup file first.', 'Pilih file backup dulu.'));
  }

  try {
    o = cleanBackup(JSON.parse(await f.text()));
  } catch (e) {
    return showError(
      T(
        'That isn’t a My MoM backup. Choose the file you saved from Back up everything.',
        'Ini bukan backup My MoM. Pilih file dari menu Backup semua.',
      ),
    );
  }
  rememberForUndo();
  db = o;
  fillDefaultCategories();
  runSchedule();
  state.accountId = '';
  saveSafety({ at: Date.now() }); // the restored file is the backup
  finishChange(T('Backup restored', 'Data berhasil dipulihkan'));
}
