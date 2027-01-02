// ═══════════════════════════════════════════════════════════════
// WHAT IF PLANNER: v0.98 Pro (owner, 30 Nov 2026, pick 6). Estimate only, information not advice.
// Queue (docs/QUEUE.md): "What if planner: debt faster vs save harder, effect on the estimated deposit date (owner, 30 Nov 2026, pick 6)."
// Brief (docs/plans/2026-11-30-v097-pro-features.md): "What if. Clear a debt faster or save harder and see how each choice moves your
//  estimated deposit date." Build notes: "Reuses the payoff and deposit maths." "Not regulated by the FCA. Not financial advice." stays
//  visible on What if. Owner, 6 Dec 2026: build on a branch for v0.98 (Pioneer and Lifetime; a Vaulter sees "Part of Pioneer.").
// Pure calculation: no DOM, no saved data. The extra amount is never stored; nothing here changes deposits, prices, house types or levels.
//
// wifSimulate(gap, monthly, debts, extra, mode, method) -> {depMonths, debtMonths, interest, stuck, order}
//  gap      £ still needed for the deposit (depositTarget() - state.saved). <= 0.005 means done: depMonths 0. Not a number: depMonths null.
//  monthly  the House plan's monthly saving (state.monthly). Not a number or negative counts as 0. So does extra.
//  debts    the app's debt objects {id,name,balance,rate (APR %),minPay or min}; minimum = minPay, else min, else 0; balance <= 0 skipped.
//  mode     'base' Today's plan (extra ignored), 'debt' Clear debt faster (extra to the debts), 'save' Save harder (extra to the deposit).
// Conventions (the same in every row, so the rows compare like for like):
//  - Interest: nominal monthly rate APR / 100 / 12 on the balance at the start of the month, as the Debt tab (calcDebtInterestTotal).
//  - Every debt pays its minimum each month, capped at balance + interest. Order: avalanche, debtOrder(debts,'avalanche') (highest
//    rate first, ties smaller balance, then the list order).
//  - The monthly outlay never changes: monthly saving + every starting minimum (+ extra). Money a debt no longer needs (a cleared debt's
//    minimum from the next month, and the unused part of a final payment in the month it clears) goes to the deposit in 'base' and
//    'save'. In 'debt' it joins the extra on the next unpaid debt in order (avalanche rollover, cascading within the month) and goes to
//    the deposit once every debt is clear, including what is left in the month the last one clears.
//  - No interest on savings (as hbMonthsTo in levels.js): with no debts, 'base' = hbMonthsTo(gap, monthly) and
//    'save' = hbMonthsTo(gap, monthly + extra).
//  - Float safety, no rounding in the loop: a balance <= 0.005 is clear; the deposit is reached when saved >= gap - 0.005.
//  - Up to 600 months (50 years). depMonths null if not reached by then. debtMonths: months until every debt is clear (0 if none),
//    null if any debt is not clear by then (payment at or below the interest: "not cleared at this payment"), never the cap itself.
//    interest: total debt interest over that time, unrounded, null when debtMonths is null. stuck: names of debts not cleared.
//    order: the debts in payoff order with the month each clears ({name, month}, month null if stuck).
// Worked case (tests/test_v098_what_if.js, case 2): card £1,000 at 24% APR, minimum £50; gap £6,000, £500 a month, extra £100.
//  Month 1 interest £20.00, balance £970.00 on the minimum. Today: deposit month 12, card clears month 26, interest £289.87.
//  Save harder: deposit month 10 (£600 a month). Clear debt faster: £150 a month clears the card in month 8 (interest £84.21), then
//  £650 a month to the deposit: month 11.
var WIF_CAP = 600, WIF_EPS = 0.005;
function wifSimulate(gap, monthly, debts, extra, mode, method) {
  gap = parseFloat(gap);
  var m = parseFloat(monthly); m = isFinite(m) && m > 0 ? m : 0;
  var x = parseFloat(extra); x = isFinite(x) && x > 0 ? x : 0;
  if (mode !== 'debt' && mode !== 'save') mode = 'base';
  if (mode === 'base') x = 0;
  var list = [].concat(debts || []).filter(function (d) { var b = parseFloat(d && d.balance); return isFinite(b) && b > 0; });
  var sorted = typeof debtOrder === 'function' ? debtOrder(list, method === 'snowball' ? 'snowball' : 'avalanche') : list.map(function (d, i) { return { d: d, i: i }; })
    .sort(function (a, b) { var ra = +a.d.rate || 0, rb = +b.d.rate || 0; return (rb - ra) || ((+a.d.balance || 0) - (+b.d.balance || 0)) || (a.i - b.i); })
    .map(function (o) { return o.d; });
  var ds = sorted.map(function (d) {
    var r = parseFloat(d.rate), mn = parseFloat(d.minPay) || parseFloat(d.min) || 0;
    return { name: String(d.name == null ? '' : d.name), bal: parseFloat(d.balance), rate: isFinite(r) && r > 0 ? r : 0, min: isFinite(mn) && mn > 0 ? mn : 0, month: null };
  });
  var depOpen = isFinite(gap) && gap > WIF_EPS, depMonths = !isFinite(gap) ? null : (depOpen ? null : 0);
  var debtMonths = ds.length ? null : 0, interest = 0, saved = 0, freed = 0;
  for (var mo = 1; mo <= WIF_CAP && (depOpen || debtMonths === null); mo++) {
    var pool = freed + (mode === 'debt' ? x : 0), newly = 0;
    ds.forEach(function (d) {
      if (d.month !== null) return;
      var i = d.bal * d.rate / 100 / 12; interest += i; d.bal += i;
      var pay = Math.min(d.min, d.bal); d.bal -= pay; pool += d.min - pay;
      if (d.bal <= WIF_EPS) { d.bal = 0; d.month = mo; newly += d.min; }
    });
    if (mode === 'debt') ds.forEach(function (d) {
      if (d.month !== null || !(pool > 0)) return;
      var p = Math.min(pool, d.bal); d.bal -= p; pool -= p;
      if (d.bal <= WIF_EPS) { d.bal = 0; d.month = mo; newly += d.min; }
    });
    freed += newly;
    saved += m + (mode === 'save' ? x : 0) + pool;
    if (depOpen && saved >= gap - WIF_EPS) { depMonths = mo; depOpen = false; }
    if (debtMonths === null && ds.every(function (d) { return d.month !== null; })) debtMonths = mo;
  }
  return {
    depMonths: depMonths, debtMonths: debtMonths, interest: debtMonths === null ? null : interest,
    stuck: ds.filter(function (d) { return d.month === null; }).map(function (d) { return d.name; }),
    order: ds.map(function (d) { return { name: d.name, month: d.month }; })
  };
}
function wifCompare(gap, monthly, debts, extra) {
  return { base: wifSimulate(gap, monthly, debts, extra, 'base'), debt: wifSimulate(gap, monthly, debts, extra, 'debt'), save: wifSimulate(gap, monthly, debts, extra, 'save') };
}
// ── The card (House tab, Level 1, under the Mortgage ready check). Pro: a Vaulter sees "Part of Pioneer." and no figures. ──
function wifWhen(n) { var d = new Date(), t = new Date(d.getFullYear(), d.getMonth() + n, 1); return t.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }); }
function wifDep(n, monthly) { return n === null ? (monthly > 0 ? 'Over 50 years' : 'No date yet') : n === 0 ? 'Done' : wifWhen(n); }
function wifDiff(n, base) {
  if (n === null || base === null) return '';
  var k = base - n; if (k === 0) return 'Same as today’s plan';
  return Math.abs(k) + ' month' + (Math.abs(k) === 1 ? '' : 's') + (k > 0 ? ' sooner' : ' later');
}
function wifDebtLine(r, hasDebt) {
  if (!hasDebt) return 'No debts listed';
  if (r.debtMonths === null) return 'Not cleared at these payments';
  return 'Debt free by ' + wifWhen(r.debtMonths) + ' · est. interest ' + hbMoney(r.interest);
}
function hbRenderWif() {
  var el = document.getElementById('hb-wif'); if (!el) return;
  if (typeof hbLevel === 'function' && hbLevel() !== 1) { el.style.display = 'none'; return; }   // Level 2 has bought: the deposit date is for buyers
  el.style.display = '';
  var gate = document.getElementById('hb-wif-gate'), form = document.getElementById('hb-wif-form'), body = document.getElementById('hb-wif-body'); if (!gate || !body) return;
  var locked = false; try { locked = typeof viPro === 'function' && !viPro() && typeof viPaid === 'function' && viPaid(); } catch (e) {}   // the same Pro check as the Mortgage ready check
  gate.style.display = locked ? '' : 'none'; body.style.display = locked ? 'none' : ''; if (form) form.style.display = locked ? 'none' : '';
  if (locked) { body.innerHTML = ''; return; }
  if (!(+state.target > 0)) { body.innerHTML = '<p class="hb-ready-p">Set your house price above to see your estimated deposit date.</p><p class="hb-ready-fca">Not regulated by the FCA. Not financial advice.</p>'; return; }
  var inp = document.getElementById('hb-wif-extra'), x = Math.max(0, parseFloat(inp && inp.value) || 0);
  var gap = depositTarget() - (+state.saved || 0), monthly = Math.max(0, +state.monthly || 0);
  var debts = (debtState.debts || []).filter(function (d) { return (+d.balance || 0) > 0; }), hasDebt = debts.length > 0;
  if (gap <= 0.005) { body.innerHTML = '<p class="hb-ready-p">Your deposit target is reached, so there is no deposit date to move.</p><p class="hb-ready-fca">Not regulated by the FCA. Not financial advice.</p>'; return; }
  var c = wifCompare(gap, monthly, debts, x), b = c.base.depMonths;
  var row = function (k, label, how, r) {
    var df = k === 'base' ? '' : wifDiff(r.depMonths, b), soon = df.indexOf('sooner') > 0;
    return '<div class="hb-ready-row hb-wif-row' + (soon ? ' sooner' : '') + '" data-wif="' + k + '"><span class="hb-ready-k">' + label + '</span>'
      + '<span class="hb-ready-v">' + wifDep(r.depMonths, monthly + (k === 'save' ? x : 0)) + '</span>'
      + '<span class="hb-ready-n">' + how + '</span>'
      + (df ? '<span class="hb-wif-d' + (soon ? '' : ' late') + '">' + df + '</span>' : '')
      + '<span class="hb-ready-n">' + wifDebtLine(r, hasDebt) + '</span></div>';
  };
  var h = '<div class="hb-wif-grid">'
    + row('base', 'Today’s plan', hbMoney(monthly) + ' a month to your deposit', c.base)
    + row('debt', 'Clear debt faster', hasDebt ? '+' + hbMoney(x) + ' a month on debts, highest rate first' : 'No debts, so the extra goes to your deposit', c.debt)
    + row('save', 'Save harder', '+' + hbMoney(x) + ' a month to your deposit', c.save)
    + '</div>';
  var dd = c.debt.depMonths, sd = c.save.depMonths;
  if (x > 0 && hasDebt && dd !== null && sd !== null) {
    h += '<p class="hb-ready-p">' + (dd === sd ? 'With these figures, both choices reach your deposit in the same month.'
      : 'With these figures, ' + (sd < dd ? 'saving harder' : 'clearing debt faster') + ' reaches your deposit ' + Math.abs(dd - sd) + ' month' + (Math.abs(dd - sd) === 1 ? '' : 's') + ' sooner.')
      + (c.debt.interest !== null && c.save.interest !== null && c.save.interest - c.debt.interest >= 0.5 ? ' Clearing debt faster pays ' + hbMoney(c.save.interest - c.debt.interest) + ' less interest than saving harder.' : '') + '</p>';
  }
  if (c.base.stuck.length) h += '<p class="hb-ready-p">At its minimum payment, ' + c.base.stuck.map(cfEsc).join(', ') + (c.base.stuck.length > 1 ? ' are' : ' is') + ' not cleared (the payment does not cover the interest).</p>';
  if (!(monthly > 0)) h += '<p class="hb-ready-p">Today’s plan has no monthly saving. Set one in Your house plan above.</p>';
  h += '<div class="hb-ready-ex"><div class="hb-ready-exh">How this estimate works</div>'
    + '<p class="hb-ready-p">It uses your figures: ' + hbMoney(gap) + ' still to save for your deposit, your monthly plan and the debts in your Debt tracker, each paying its minimum (plus your extra in Clear debt faster). Debt interest is the yearly rate divided by 12. When a debt is paid off, its payment goes to your deposit. In Clear debt faster, it goes to the next debt first, and to your deposit once all debts are clear. No interest on your savings is counted.</p>'
    + '<p class="hb-ready-p hb-ready-ill">An estimate, not a promise. Your figures and rates can change.</p></div>'
    + '<p class="hb-ready-fca">Information only. Not regulated by the FCA. Not financial advice.</p>';
  body.innerHTML = h;
}
if (typeof updateUI === 'function') (function () { var _u = updateUI; updateUI = function () { _u.apply(this, arguments); try { hbRenderWif(); } catch (e) { console.error('[Vault-It] hbRenderWif', e); } }; })();
