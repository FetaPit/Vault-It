// ══════════════════════════════════════════════════════════════
// BROKER PACK (owner, 30 Nov 2026, pick 4; rebuilt 27 Dec 2026: "distinctly useful and powerful ... and put it behind the paywall"). Pro (viPro).
// Design: docs/BROKER_PACK.md. The member sees a preview of exactly what goes in the file, can remove sections, and must tick consent before
// saving or sharing. Made on the device (plain PDF 1.4, built-in Helvetica), so no library and no outside host; the app sends it nowhere.
// The preview and the PDF are drawn from the same list of blocks (bpDoc), so they cannot differ. The sums are in broker-pack-model.js.
// The "About you" answers and ticks are kept only while the app is open: never saved, never synced.
// It says the figures were entered by the member and are not verified, and carries "Not regulated by the FCA. Not financial advice." on every page.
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
// What the pack is made from: the saved figures and the app's own totals. Reading only.
function brokerPackModel() {
  var by = (typeof cfItemsByGroup === 'function') ? cfItemsByGroup() : {};
  var spend = [], save = [];
  (typeof CF_GROUP_ORDER !== 'undefined' ? CF_GROUP_ORDER : []).forEach(function (g) {
    (by[g] || []).forEach(function (r) { (cfIsSaving(g) ? save : spend).push({ name: r.name, amount: +r.amount || 0, group: CF_GROUPS[g].short }); });
  });
  var income = (ovState.income || []).filter(function (r) { return (+r.amount || 0) > 0; }).map(function (r) { return { name: r.name, amount: +r.amount || 0 }; });
  var debts = (debtState.debts || []).map(function (d) { return { name: d.name, type: (typeof DEBT_TYPE_LABELS !== 'undefined' && DEBT_TYPE_LABELS[d.type]) || 'Loan', balance: +d.balance || 0, rate: +d.rate || 0, min: +d.min || 0 }; });
  var user = bpUser(), today = new Date(), price = +state.target || 0, pct = +state.depositPct || 20, saved = +state.saved || 0;
  var f = { totalIn: cfTotalIn(), spendOut: cfTotalOut(), totalSave: cfTotalGrowth(), debts: debts, cash: jrnyTotalCash(), cashEntered: (alState.cashAccounts || []).length > 0 || jrnyTotalCash() > 0, price: price, pct: pct, saved: saved,
    deposits: (state.deposits || []).filter(function (d) { return d && !d.adj; }), today: today, ready: hbReadyCheck(price, saved, pct) };
  var fig = bpmFigures(f), score = bpmScore(f, fig);
  return { name: (user && user.name) || '', date: today, income: income, spend: spend, save: save, debts: debts, price: price, pct: pct, saved: saved,
    owner: state.houseMode === 'purchased', totalIn: f.totalIn, totalOut: f.spendOut, totalSave: f.totalSave, fig: fig, score: score, gaps: bpmGaps(f, fig, score) };
}
function bpUser() { try { return JSON.parse(localStorage.getItem('vi_user') || 'null'); } catch (e) { return null; } }
var BP_SECTIONS = [['about', 'About you'], ['income', 'Income'], ['spending', 'Spending and savings'], ['debts', 'Debts'], ['deposit', 'Deposit, loan to value and saving history'], ['score', 'Readiness score'], ['gaps', 'Gaps to fix'], ['checklist', 'Checklist and what to bring']];
var BP_ABOUT = [
  ['employment', 'Work', ['Employed', 'Self-employed', 'Contract', 'Other']], ['jobTime', 'Time in this work (for example 2 years)'], ['grossPay', 'Pay before tax, each year, in pounds'],
  ['buying', 'Buying', ['On my own', 'With someone else']], ['firstTime', 'First-time buyer', ['Yes', 'No']], ['note', 'Anything else you want the broker to know']];
var BP_BRING = [['id', 'Photo ID (passport or driving licence)'], ['address', 'Proof of address'], ['pay', 'Payslips for the last 3 months'], ['bank', 'Bank statements for the last 3 months'],
  ['savings', 'Proof of the deposit savings'], ['gift', 'A letter about any gifted deposit'], ['debtst', 'A recent statement for each debt'], ['credit', 'A copy of your credit report']];
var bpUI = null;
// the sections a score reason or gap draws figures from: it is shown only when all of them are shared
var BP_NEEDS = { deposit: ['deposit'], payments: ['debts', 'income'], left: ['spending', 'income'], cash: ['deposit', 'spending'], history: ['deposit'], filled: ['income', 'spending', 'deposit'] };
function bpShown(p, on) { return (BP_NEEDS[p.key] || [p.sec]).every(function (k) { return on[k]; }); }
function bpState() {
  var who = (bpUser() || {}).email || '';
  if (!bpUI || bpUI.who !== who) { bpUI = { who: who, sec: {}, about: {}, ticks: {}, consent: false }; BP_SECTIONS.forEach(function (s) { bpUI.sec[s[0]] = true; }); }
  return bpUI;
}
function bpPct(n) { return n == null ? 'Not known' : (Math.round(n * 10) / 10) + '%'; }
function bpDate(d) { return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear(); }
function bpAboutRows(about) {
  var out = [];
  BP_ABOUT.forEach(function (a) {
    var v = String(about[a[0]] || '').trim(); if (!v || a[0] === 'note') return;
    if (a[0] === 'grossPay') { var n = +v.replace(/[^0-9.]/g, ''); if (!(n > 0)) return; v = bpMoney(n); }
    out.push({ t: 'row', l: a[0] === 'grossPay' ? 'Pay before tax each year' : a[0] === 'jobTime' ? 'Time in this work' : a[1], r: v });
  });
  return out;
}
// Every block of the pack, for the sections that are switched on. Nothing from a removed section appears anywhere, the summary and the score reasons included.
function bpDoc(m, ui) {
  var on = ui.sec, f = m.fig, B = [], removed = BP_SECTIONS.filter(function (s) { return !on[s[0]]; }).map(function (s) { return s[1]; });
  if (m.owner) on = Object.assign({}, on, { deposit: false, score: false });   // bought already: deposit, loan to value and the buyer score no longer apply
  var owe = m.owner && on.debts ? 'Debt figures come from the Debt tracker: a mortgage is included only if it is listed there.' : '';
  function h(v) { B.push({ t: 'h', v: v }); }
  function row(l, r, o) { B.push({ t: 'row', l: l, r: r, bold: o && o.bold }); }
  function total(l, r) { B.push({ t: 'total', l: l, r: r }); }
  function note(v) { B.push({ t: 'note', v: v }); }
  B.push({ t: 'title', v: 'Broker pack', sub: (m.name ? 'Prepared by ' + m.name + ' on ' : 'Prepared on ') + bpDate(m.date) + '. Amounts in pounds. Income and spending are monthly.' });
  note('These figures were entered by the person who prepared this pack, in Vault-It. They are not verified: Vault-It has not checked them against any bank statement or other document. Please check them against your own records before you share this.');

  h('Summary');
  if (on.about) bpAboutRows(ui.about).forEach(function (r) { B.push(r); });
  if (on.income) row('Take-home income each month', bpMoney(m.totalIn), { bold: true });
  if (on.spending) { row('Spending each month', bpMoney(m.totalOut)); if (on.income) row('Left after spending, before saving', bpMoney(f.surplus)); }
  if (on.debts) { row('Total debt', bpMoney(f.totalDebt), { bold: true }); row('Minimum debt payments each month', bpMoney(f.debtPayments)); if (on.income) row('Debt payments as a share of take-home', bpPct(f.payShare)); }
  if (owe) note(owe);
  if (on.deposit) {
    row('House price target', bpMoney(m.price)); row('Deposit saved of target', bpMoney(m.saved) + ' of ' + bpMoney(f.goal), { bold: true });
    row('Loan to value today', bpPct(f.ltvNow)); row('Months with savings added, last 6', f.monthsSaved + ' of 6');
  }
  if (on.score) row('Vault-It readiness score', m.score.score + ' out of 100', { bold: true });
  if (on.gaps) {
    var top = m.gaps.filter(function (g) { return bpShown(g, on); }).slice(0, 3);
    if (top.length) { B.push({ t: 'sub', v: 'Main gaps' }); top.forEach(function (g) { note(g.text); }); }
  }
  if (m.owner) note('This person has already bought, so deposit, loan to value and readiness score figures are not included.');
  if (removed.length) note('Left out by the person who prepared this pack: ' + removed.join(', ') + '.');
  var cut = B.length;

  if (on.about && String(ui.about.note || '').trim()) { h('A note from the buyer'); note(String(ui.about.note).trim()); }
  if (on.income) {
    h('Income');
    if (!m.income.length) note('No income entered.');
    m.income.forEach(function (r) { row(r.name, bpMoney(r.amount)); });
    total('Total income', bpMoney(m.totalIn));
  }
  if (on.spending) {
    h('Spending and savings');
    if (!m.spend.length) note('No spending entered.');
    m.spend.forEach(function (r) { row(r.name + '  (' + r.group + ')', bpMoney(r.amount)); });
    total('Total spending', bpMoney(m.totalOut));
    if (m.save.length) {
      B.push({ t: 'sub', v: 'Saved and invested each month' });
      m.save.forEach(function (r) { row(r.name + '  (' + r.group + ')', bpMoney(r.amount)); });
      total('Total saved and invested', bpMoney(m.totalSave));
    }
  }
  if (on.debts) {
    h('Debts');
    if (owe) note(owe);
    if (!m.debts.length) note('No debts entered.');
    else B.push({ t: 'table', head: ['Debt', 'Balance', 'Rate', 'Monthly minimum'], rows: m.debts.map(function (r) { return [r.name + '  (' + r.type + ')', bpMoney(r.balance), r.rate + '%', bpMoney(r.min)]; }) });
    total('Total debt', bpMoney(f.totalDebt));
    if (on.income) row('Total debt against a year of take-home pay', bpPct(f.debtToIncome));
  }
  if (on.deposit) {
    h('Deposit and loan to value');
    note('House price and deposit percentage are as set in the House Builder.');
    row('House price target', bpMoney(m.price)); row('Deposit target (' + m.pct + '%)', bpMoney(f.goal)); row('Saved so far', bpMoney(m.saved));
    row('Still to save', bpMoney(f.gap)); row('Loan to value today', bpPct(f.ltvNow)); row('Loan to value at the deposit target', bpPct(f.ltvGoal));
    B.push({ t: 'sub', v: 'Added to the deposit, month by month' });
    note('As logged in Vault-It. Money already held and first logged in one of these months counts here.');
    f.history.forEach(function (x) { row(x.label, bpMoney(x.total)); });
    row('Average a month over these 6 months', bpMoney(f.avgSaved), { bold: true });
    B.push({ t: 'sub', v: 'When the deposit target could be reached' });
    if (!m.price) note('No house price entered.');
    else if (f.gap <= 0) note('The deposit target is reached.');
    else if (f.goalMonthLabel) note('At the 6-month average, around ' + f.goalMonthLabel + '. This assumes the same amount every month, no interest or bonus, and the same house price. It is not a promise.');
    else note('No date: nothing has been added to the deposit on average over these 6 months.');
  }
  if (on.score) {
    h('Readiness score: ' + m.score.score + ' out of 100');
    note('A measure made by Vault-It from the figures above. It is not a credit score and not a lender\'s view.');
    m.score.parts.filter(function (p) { return bpShown(p, on); }).forEach(function (p) { row(p.label, p.pts + ' of ' + p.max, { bold: true }); note(p.why); });
    if (m.score.parts.some(function (p) { return !bpShown(p, on); })) note('The score also counts parts that were left out of this pack.');
  }
  if (on.gaps) {
    h('Gaps to fix');
    var gaps = m.gaps.filter(function (g) { return bpShown(g, on); });
    if (!gaps.length) note('No gaps in the parts shared here.');
    gaps.forEach(function (g) { note('- ' + g.text); });
  }
  if (on.checklist) {
    h('Checklist and what to bring');
    BP_BRING.forEach(function (c) {
      var label = c[0] === 'pay' && on.about && ui.about.employment === 'Self-employed' ? 'Tax calculations and tax year overviews for the last 2 years' : c[1];
      row(label, ui.ticks[c[0]] ? 'Ready' : 'Not yet');
    });
    note('Lenders and brokers ask for different things. Ask which they need.');
  }
  if (B.length > cut) B.splice(cut, 0, { t: 'break' });
  note('This pack only presents what the person entered and simple sums on it. It makes no assessment of what any lender would offer.');
  return B;
}
// A tiny PDF writer: pages of text and rules in the built-in Helvetica faces.
function bpPdf(blocks) {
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
  function head(t) { need(96); y -= 12; text(t, MX, y, 12.5, true, TEAL); y -= 5; rule(y, TEAL, 0.9); y -= 15; }
  function row(l, r, o) {
    o = o || {}; var size = o.size || 10, lines = bpWrap(l, size, o.bold, IW - Math.max(110, r == null ? 0 : bpW(bpClean(r), size, o.bold) + 14));
    need(lines.length * 13 + 4);
    lines.forEach(function (ln, i) { text(ln, MX, y, size, o.bold, o.col); if (i === 0 && r != null) text(r, PW - MX, y, size, o.bold, o.col, true); y -= 13; });
    if (o.line) { y += 3; rule(y); y -= 8; }
  }
  function total(l, r) { need(24); y -= 2; rule(y + 10, INK, 0.7); row(l, r, { bold: true }); y -= 3; }
  function note(t, o) { o = o || {}; bpWrap(t, o.size || 9, false, IW).forEach(function (ln) { need(13); text(ln, MX, y, o.size || 9, false, o.col || GREY); y -= 12; }); }
  function cell(s, x, size, bold, right) { text(s, x, y, size, bold, undefined, right); }

  newPage();
  text('Vault-It', MX, y, 11, true, TEAL); text('vault-it.co', PW - MX, y, 9, false, GREY, true); y -= 30;
  blocks.forEach(function (b) {
    if (b.t === 'title') { text(b.v, MX, y, 24, true); y -= 20; bpWrap(b.sub, 10, false, IW).forEach(function (ln) { text(ln, MX, y, 10, false, GREY); y -= 13; }); y -= 3; }
    else if (b.t === 'h') head(b.v);
    else if (b.t === 'row') row(b.l, b.r, { bold: b.bold });
    else if (b.t === 'total') total(b.l, b.r);
    else if (b.t === 'note') { note(b.v); y -= 2; }
    else if (b.t === 'sub') { y -= 6; need(30); text(b.v, MX, y, 10, true, GREY); y -= 14; }
    else if (b.t === 'break') newPage();
    else if (b.t === 'table') {
      need(24); var cx = [MX, 262, 380, 448, PW - MX];
      cell(b.head[0], cx[0], 8.5, true); cell(b.head[1], cx[2], 8.5, true, true); cell(b.head[2], cx[3], 8.5, true, true); cell(b.head[3], cx[4], 8.5, true, true); y -= 4; rule(y + 2); y -= 11;
      b.rows.forEach(function (r) {
        var nm = bpWrap(r[0], 10, false, 208); need(nm.length * 13 + 4);
        nm.forEach(function (ln, i) { text(ln, cx[0], y, 10); if (i === 0) { text(r[1], cx[2], y, 10, false, undefined, true); text(r[2], cx[3], y, 10, false, undefined, true); text(r[3], cx[4], y, 10, false, undefined, true); } y -= 13; });
      });
    }
  });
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
// ── The screen: choose what goes in, see it, agree, then save or share ──
function bpLocked() { try { return typeof viPro === 'function' && !viPro(); } catch (e) { return false; } }
function bpEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function bpHtml(blocks) {
  return blocks.map(function (b) {
    if (b.t === 'title') return '<div class="bp-d-title">' + bpEsc(b.v) + '</div><p class="bp-d-note">' + bpEsc(b.sub) + '</p>';
    if (b.t === 'h') return '<div class="bp-d-h">' + bpEsc(b.v) + '</div>';
    if (b.t === 'sub') return '<div class="bp-d-sub">' + bpEsc(b.v) + '</div>';
    if (b.t === 'row' || b.t === 'total') return '<div class="bp-d-row' + (b.bold || b.t === 'total' ? ' b' : '') + (b.t === 'total' ? ' tot' : '') + '"><span>' + bpEsc(b.l) + '</span><span>' + bpEsc(b.r) + '</span></div>';
    if (b.t === 'note') return '<p class="bp-d-note">' + bpEsc(b.v) + '</p>';
    if (b.t === 'break') return '<div class="bp-d-break">Detail pages</div>';
    return '<div class="bp-d-scroll"><table class="bp-d-table"><tr>' + b.head.map(function (c) { return '<th>' + bpEsc(c) + '</th>'; }).join('') + '</tr>' + b.rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + bpEsc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></div>';
  }).join('') + '<p class="bp-d-fca">' + BP_FCA + '</p>';
}
function bpPaint() {
  var el = document.getElementById('bp-preview'); if (!el) return;
  el.innerHTML = bpHtml(bpDoc(brokerPackModel(), bpState()));
}
function bpSync() {
  var ui = bpState(), c = document.getElementById('bp-consent'), d = document.getElementById('bp-download'), s = document.getElementById('bp-share');
  if (c) c.checked = ui.consent; if (d) d.disabled = !ui.consent; if (s) s.disabled = !ui.consent;
}
function bpChanged() { bpState().consent = false; bpSync(); bpPaint(); }   // anything changed: agree again to what is now shown
function bpCanShare() { try { return !!(navigator.share && navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] })); } catch (e) { return false; } }
function brokerPackOpen() {
  if (bpLocked()) { showToast('The Broker pack is part of Pioneer.'); return; }
  brokerPackClose();
  var ui = bpState(); ui.consent = false;
  var secs = BP_SECTIONS.map(function (s) { return '<label class="bp-check"><input type="checkbox" data-bp-sec="' + s[0] + '"' + (ui.sec[s[0]] ? ' checked' : '') + '> <span>' + bpEsc(s[1]) + '</span></label>'; }).join('');
  var about = BP_ABOUT.map(function (a) {
    var v = bpEsc(ui.about[a[0]] || '');
    var field = a[2] ? '<select data-bp-about="' + a[0] + '"><option value="">Leave out</option>' + a[2].map(function (o) { return '<option' + (o === ui.about[a[0]] ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select>'
      : a[0] === 'note' ? '<textarea data-bp-about="note" rows="3" maxlength="400">' + v + '</textarea>'
      : '<input type="text" data-bp-about="' + a[0] + '" maxlength="40"' + (a[0] === 'grossPay' ? ' inputmode="decimal"' : '') + ' value="' + v + '">';
    return '<label class="bp-field"><span>' + bpEsc(a[1]) + '</span>' + field + '</label>';
  }).join('');
  var bring = BP_BRING.map(function (c) { return '<label class="bp-check"><input type="checkbox" data-bp-tick="' + c[0] + '"' + (ui.ticks[c[0]] ? ' checked' : '') + '> <span>' + bpEsc(c[1]) + '</span></label>'; }).join('');
  var w = document.createElement('div'); w.id = 'bp-modal'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-labelledby', 'bp-m-title');
  w.innerHTML = '<div class="bp-m-box"><div class="bp-m-head"><h2 id="bp-m-title">Your Broker pack</h2><button type="button" class="bp-m-close" onclick="brokerPackClose()">Close</button></div>'
    + '<div class="bp-m-cols"><div class="bp-m-side">'
    + '<p class="bp-text">Only what you see in the preview goes in the file. Remove anything you do not want to share.</p>'
    + '<fieldset><legend>Include</legend>' + secs + '</fieldset>'
    + '<details><summary>About you (optional)</summary><p class="bp-text">Typed by you, kept only while the app is open, never saved.</p>' + about + '</details>'
    + '<details><summary>Tick what you have ready</summary>' + bring + '</details>'
    + '</div><div class="bp-m-doc" id="bp-preview" tabindex="0" aria-label="Preview of your pack"></div></div>'
    + '<div class="bp-m-foot"><label class="bp-check bp-consent"><input type="checkbox" id="bp-consent"> <span>I have checked the preview and I choose to save or share it. Vault-It does not send it to anyone.</span></label>'
    + '<div class="bp-m-btns"><button type="button" class="bp-btn" id="bp-download" onclick="brokerPackMake()">Download PDF</button>'
    + (bpCanShare() ? '<button type="button" class="bp-btn alt" id="bp-share" onclick="brokerPackShare()">Share PDF</button>' : '') + '</div></div></div>';
  document.body.appendChild(w); document.documentElement.classList.add('bp-open');
  w.addEventListener('change', function (e) {
    var t = e.target, s = t.getAttribute('data-bp-sec'), k = t.getAttribute('data-bp-tick');
    if (t.id === 'bp-consent') { bpState().consent = t.checked; bpSync(); return; }
    if (s) bpState().sec[s] = t.checked; else if (k) bpState().ticks[k] = t.checked; else if (!t.getAttribute('data-bp-about')) return;
    bpChanged();
  });
  w.addEventListener('input', function (e) { var a = e.target.getAttribute('data-bp-about'); if (a) { bpState().about[a] = e.target.value; bpChanged(); } });
  w.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { e.stopPropagation(); brokerPackClose(); return; }
    if (e.key !== 'Tab') return;
    var all = Array.prototype.filter.call(w.querySelectorAll('button,input,select,textarea,summary,#bp-preview'), function (x) { return !x.disabled && x.offsetParent !== null; });
    var first = all[0], last = all[all.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  bpSync(); bpPaint(); w.querySelector('.bp-m-close').focus();
}
function brokerPackClose() {
  var w = document.getElementById('bp-modal'); if (!w) return;
  w.remove(); document.documentElement.classList.remove('bp-open');
  var b = document.getElementById('bp-btn'); if (b && b.offsetParent !== null) b.focus();
}
// the PDF, only for a Pro member who has agreed to what the preview shows
function bpFile() {
  if (bpLocked()) { showToast('The Broker pack is part of Pioneer.'); return null; }
  if (!bpState().consent) { showToast('Tick the box to agree before saving or sharing.'); return null; }
  var m = brokerPackModel(), d = m.date, name = 'vault-it-broker-pack-' + d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2) + '.pdf';
  return { name: name, blob: new Blob([bpPdf(bpDoc(m, bpState()))], { type: 'application/pdf' }) };
}
function bpSave(file) {
  var url = URL.createObjectURL(file.blob), a = document.createElement('a');
  a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  showToast('Broker pack saved to this device');
}
function brokerPackMake() {
  try { var f = bpFile(); if (f) bpSave(f); } catch (e) { console.error('[Vault-It] brokerPackMake', e); showToast('Could not make the pack. Please try again.'); }
}
async function brokerPackShare() {   // the phone's share sheet: the member picks who gets it
  try {
    var f = bpFile(); if (!f) return;
    await navigator.share({ files: [new File([f.blob], f.name, { type: 'application/pdf' })], title: 'My broker pack' });
  } catch (e) { if (!e || e.name !== 'AbortError') showToast('Could not share. Use Download PDF instead.'); }
}
// The Overview card: the button for Pro; Free and Vaulter see what the pack is and where plans are. Called from viBizGate (so a plan change repaints it).
function viBrokerPackGate() {
  var locked = bpLocked();
  var g = document.getElementById('bp-gate'), b = document.getElementById('bp-btn');
  if (g) g.style.display = locked ? '' : 'none'; if (b) b.style.display = locked ? 'none' : '';
  if (locked) brokerPackClose();
}
