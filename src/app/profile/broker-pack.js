// ══════════════════════════════════════════════════════════════
// BROKER PACK (owner, 30 Nov 2026, pick 4; confirmed 6 Dec 2026): one tap, one PDF of the user's income, spending, debts and deposit,
// for them to share with a mortgage broker if they choose. Pro (viPro). Made on the device: the PDF is written here, by hand, in plain
// PDF 1.4 with the built-in Helvetica faces, so no library and no outside host. It only presents figures already in the app (the
// Budget lists, the Debt list, the House Builder deposit); the totals are the app's own (cfTotalIn, cfTotalOut, jrnyTotalDebt, depositTarget).
// It says the figures were entered by the user and are not verified, and carries "Not regulated by the FCA. Not financial advice." on every page.
// ══════════════════════════════════════════════════════════════
var BP_FCA = 'Not regulated by the FCA. Not financial advice.';
// Helvetica widths (1000 units per em) for ASCII 32 to 126; the pound sign is 556. Used only to wrap and right-align.
var BP_W = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
function bpClean(s) {   // WinAnsi: keep Latin-1, the pound sign stays, a minus becomes a hyphen, anything else becomes ?
  return String(s == null ? '' : s).replace(/[\u2212\u2013\u2014]/g, '-').replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/\u2026/g, '...')
    .replace(/[\r\n\t]+/g, ' ').replace(/[^\x20-\x7E\xA3\xA0-\xFF]/g, '?');
}
function bpW(s, size, bold) {
  var w = 0; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); w += (c >= 32 && c <= 126) ? BP_W[c - 32] : 556; }
  return w * size / 1000 * (bold ? 1.05 : 1);
}
function bpWrap(s, size, bold, max) {
  var words = bpClean(s).split(' '), lines = [], cur = '';
  words.forEach(function (w) {
    while (bpW(w, size, bold) > max && w.length > 1) { var k = w.length; while (k > 1 && bpW(w.slice(0, k), size, bold) > max) k--; if (cur) { lines.push(cur); cur = ''; } lines.push(w.slice(0, k)); w = w.slice(k); }
    var t = cur ? cur + ' ' + w : w;
    if (bpW(t, size, bold) > max && cur) { lines.push(cur); cur = w; } else cur = t;
  });
  if (cur) lines.push(cur); return lines.length ? lines : [''];
}
function bpMoney(n) { n = +n || 0; return (n < 0 ? '-' : '') + '\xA3' + Math.round(Math.abs(n)).toLocaleString('en-GB'); }   // the app's own figures, always in pounds
// What the pack shows, read from the saved figures. Nothing is worked out here beyond the sums the app already shows.
function brokerPackModel() {
  var by = (typeof cfItemsByGroup === 'function') ? cfItemsByGroup() : {};
  var spend = [], save = [];
  (typeof CF_GROUP_ORDER !== 'undefined' ? CF_GROUP_ORDER : []).forEach(function (g) {
    (by[g] || []).forEach(function (r) { (cfIsSaving(g) ? save : spend).push({ name: r.name, amount: +r.amount || 0, group: CF_GROUPS[g].short }); });
  });
  var income = (ovState.income || []).filter(function (r) { return (+r.amount || 0) > 0; }).map(function (r) { return { name: r.name, amount: +r.amount || 0 }; });
  var debts = (debtState.debts || []).map(function (d) { return { name: d.name, type: (typeof DEBT_TYPE_LABELS !== 'undefined' && DEBT_TYPE_LABELS[d.type]) || 'Loan', balance: +d.balance || 0, rate: +d.rate || 0, min: +d.min || 0 }; });
  var user = null; try { user = JSON.parse(localStorage.getItem('vi_user') || 'null'); } catch (e) {}
  return {
    name: (user && user.name) || '', date: new Date(),
    income: income, totalIn: cfTotalIn(), spend: spend, totalOut: cfTotalOut(), save: save, totalSave: cfTotalGrowth(),
    debts: debts, totalDebt: jrnyTotalDebt(),
    price: +state.target || 0, pct: +state.depositPct || 20, deposit: depositTarget(), saved: +state.saved || 0
  };
}
// A tiny PDF writer: pages of text and rules in the built-in Helvetica faces.
function bpPdf(m) {
  var PW = 595, PH = 842, MX = 48, MT = 56, MB = 64, IW = PW - 2 * MX, TEAL = '0 0.498 0.482', INK = '0.09 0.1 0.12', GREY = '0.42 0.45 0.48', RULE = '0.82 0.85 0.86';
  var pages = [], ops, y;
  function newPage() { ops = []; pages.push(ops); y = PH - MT; }
  function esc(s) { return bpClean(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)'); }
  function text(s, x, yy, size, bold, col, right) {
    s = bpClean(s); if (right) x = x - bpW(s, size, bold);
    ops.push('BT ' + (col || INK) + ' rg /' + (bold ? 'F2' : 'F1') + ' ' + size + ' Tf ' + x.toFixed(2) + ' ' + yy.toFixed(2) + ' Td (' + esc(s) + ') Tj ET');
  }
  function rule(yy, col, w) { ops.push((col || RULE) + ' RG ' + (w || 0.6) + ' w ' + MX + ' ' + yy.toFixed(2) + ' m ' + (PW - MX) + ' ' + yy.toFixed(2) + ' l S'); }
  function need(h) { if (y - h < MB) newPage(); }
  function head(t) { need(60); y -= 12; text(t, MX, y, 12.5, true, TEAL); y -= 5; rule(y, TEAL, 0.9); y -= 15; }
  function row(l, r, o) {
    o = o || {}; var size = o.size || 10, lines = bpWrap(l, size, o.bold, IW - 110);
    need(lines.length * 13 + 4);
    lines.forEach(function (ln, i) { text(ln, MX, y, size, o.bold, o.col); if (i === 0 && r != null) text(r, PW - MX, y, size, o.bold, o.col, true); y -= 13; });
    if (o.line) { y += 3; rule(y); y -= 8; }
  }
  function total(l, r) { need(24); y -= 2; rule(y + 10, INK, 0.7); row(l, r, { bold: true }); y -= 3; }
  function note(t, o) { o = o || {}; bpWrap(t, o.size || 9, false, IW).forEach(function (ln) { need(13); text(ln, MX, y, o.size || 9, false, o.col || GREY); y -= 12; }); }
  function cell(s, x, size, bold, right) { text(s, x, y, size, bold, undefined, right); }

  newPage();
  text('Vault-It', MX, y, 11, true, TEAL); text('vault-it.co', PW - MX, y, 9, false, GREY, true); y -= 30;
  text('Broker pack', MX, y, 24, true); y -= 20;
  var d = m.date, dd = ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear();
  text((m.name ? 'Prepared by ' + m.name + ' on ' : 'Prepared on ') + dd + '. Amounts in pounds. Income and spending are monthly.', MX, y, 10, false, GREY); y -= 16;
  note('These figures were entered by the person who prepared this pack, in Vault-It. They are not verified: Vault-It has not checked them against any bank statement or other document. Please check them against your own records before you share this.', { size: 9 }); y -= 2;

  head('Income');
  if (!m.income.length) note('No income entered.');
  m.income.forEach(function (r) { row(r.name, bpMoney(r.amount)); });
  total('Total income', bpMoney(m.totalIn));

  head('Spending');
  if (!m.spend.length) note('No spending entered.');
  m.spend.forEach(function (r) { row(r.name + '  (' + r.group + ')', bpMoney(r.amount)); });
  total('Total spending', bpMoney(m.totalOut));
  if (m.save.length) {
    y -= 6; need(30); text('Saved and invested each month', MX, y, 10, true, GREY); y -= 14;
    m.save.forEach(function (r) { row(r.name + '  (' + r.group + ')', bpMoney(r.amount)); });
    total('Total saved and invested', bpMoney(m.totalSave));
  }

  head('Debts');
  if (!m.debts.length) note('No debts entered.');
  else {
    need(24); var cx = [MX, 262, 380, 448, PW - MX];
    cell('Debt', cx[0], 8.5, true); cell('Balance', cx[2], 8.5, true, true); cell('Rate', cx[3], 8.5, true, true); cell('Monthly minimum', cx[4], 8.5, true, true); y -= 4; rule(y + 2); y -= 11;
    m.debts.forEach(function (r) {
      var nm = bpWrap(r.name + '  (' + r.type + ')', 10, false, 208); need(nm.length * 13 + 4);
      nm.forEach(function (ln, i) { text(ln, cx[0], y, 10); if (i === 0) { text(bpMoney(r.balance), cx[2], y, 10, false, undefined, true); text(r.rate + '%', cx[3], y, 10, false, undefined, true); text(bpMoney(r.min), cx[4], y, 10, false, undefined, true); } y -= 13; });
    });
  }
  total('Total debt', bpMoney(m.totalDebt));

  head('Deposit');
  row('House price target', bpMoney(m.price));
  row('Deposit target (' + m.pct + '%)', bpMoney(m.deposit));
  row('Saved so far', bpMoney(m.saved));

  y -= 14; note('This pack only presents the figures the person entered. It makes no assessment of what any lender would offer.');
  var n = pages.length;
  pages.forEach(function (o, i) {
    ops = o; rule(MB - 14, RULE, 0.6);
    text(BP_FCA, MX, MB - 28, 9, true, INK); text('Page ' + (i + 1) + ' of ' + n, PW - MX, MB - 28, 9, false, GREY, true);
    text('Made on the device by Vault-It. Nothing was sent anywhere to make it.', MX, MB - 41, 8, false, GREY);
  });
  // objects: 1 catalog, 2 pages, 3 Helvetica, 4 Helvetica-Bold, then a page and its content per page
  var objs = [], offs = [], kids = [];
  objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objs[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  objs[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
  pages.forEach(function (o, i) {
    var pid = 5 + i * 2, cid = pid + 1, body = o.join('\n'); kids.push(pid + ' 0 R');
    objs[pid] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PW + ' ' + PH + '] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + cid + ' 0 R >>';
    objs[cid] = '<< /Length ' + body.length + ' >>\nstream\n' + body + '\nendstream';
  });
  objs[2] = '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + pages.length + ' >>';
  var out = '%PDF-1.4\n';
  for (var k = 1; k < objs.length; k++) { offs[k] = out.length; out += k + ' 0 obj\n' + objs[k] + '\nendobj\n'; }
  var xr = out.length; out += 'xref\n0 ' + objs.length + '\n0000000000 65535 f \n';
  for (k = 1; k < objs.length; k++) out += ('0000000000' + offs[k]).slice(-10) + ' 00000 n \n';
  out += 'trailer\n<< /Size ' + objs.length + ' /Root 1 0 R /Info << /Title (Vault-It broker pack) /Producer (Vault-It) >> >>\nstartxref\n' + xr + '\n%%EOF\n';
  var bytes = new Uint8Array(out.length); for (k = 0; k < out.length; k++) bytes[k] = out.charCodeAt(k) & 255;   // one byte per character: offsets and /Length match
  return bytes;
}
function brokerPackMake() {
  try {
    var locked = false; try { locked = typeof viPro === 'function' && !viPro() && typeof viPaid === 'function' && viPaid(); } catch (e2) {}
    if (locked) { showToast('The Broker pack is part of Pioneer.'); return; }
    var m = brokerPackModel(), d = m.date, name = 'vault-it-broker-pack-' + d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2) + '.pdf';
    var blob = new Blob([bpPdf(m)], { type: 'application/pdf' }), url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    showToast('Broker pack saved to this device');
  } catch (e) { showToast('Could not make the pack. Please try again.'); }
}
// The Overview card: the button for Pro, the "Part of Pioneer" gate for a Vaulter. Called from viBizGate (so a plan change repaints it).
function viBrokerPackGate() {
  var locked = false; try { locked = typeof viPro === 'function' && !viPro() && typeof viPaid === 'function' && viPaid(); } catch (e) {}
  var g = document.getElementById('bp-gate'), b = document.getElementById('bp-btn'), t = document.getElementById('bp-body');
  if (g) g.style.display = locked ? '' : 'none'; if (b) b.style.display = locked ? 'none' : ''; if (t) t.style.display = locked ? 'none' : '';
}
