// GETTING STARTED + KEYS DATE BUTTON (owner, 27 Dec 2026: "Need to create a to do list for a user when joining and a prompt button once a
// user has completed the budget so the user can have their keys date based on their figures"). One next step leads; the rest is folded.
// Every tick is read from the user's saved figures. The date is the app's own jrnyKeysDate (journey/journey.js) and is shown only when
// every figure behind it is there; otherwise the card says what is missing. Nothing here writes a figure: vi_getting_started holds only
// what was hidden or already looked at, tied to the email.
var VI_START_KEY = 'vi_getting_started';
function viStartFlags() {
  var e = ''; try { e = _viEmail(); } catch (x) {}
  var f = null; try { f = JSON.parse(localStorage.getItem(VI_START_KEY) || 'null'); } catch (x) {}
  return f && f.e === e ? f : { e: e };
}
function viStartSet(k) { var f = viStartFlags(); f[k] = 1; try { localStorage.setItem(VI_START_KEY, JSON.stringify(f)); } catch (e) {} viStartPaint(); }
function viStartShowAgain() { try { localStorage.removeItem(VI_START_KEY); } catch (e) {} closeSettings(); showTab('overview'); window.scrollTo(0, 0); }
// the figures behind a date are shown to the pound (gbpFmt shortens £1,500 to £1.5k)
function _viPounds(n) { return (window.VI_CURRENCY_SYMBOL || '£') + Math.round((+n || 0) * (window.VI_CURRENCY_RATE || 1)).toLocaleString('en-GB'); }
function _viSum(list) { return (list || []).reduce(function (a, r) { return a + (+r.amount || 0); }, 0); }
// The House builder starts on a £200,000 terraced home with a 20% deposit that nobody chose: not the user's figure until they pick a home
// type, set a price or deposit, or typed a home value at sign-up. Keeping a default changes no figure, so picking a type or pressing Set
// price marks the saved house (state.homeChosen, house/tracker.js; welcome/welcome.js for a tile with no value). It goes when the house does.
function _viHomeChosen() {
  var type = state.houseType;
  if (state.homeChosen || type !== 'terraced' || +state.prices[type] !== DEFAULTS[type] || +state.depositPct !== 20) return true;
  var u = null; try { u = JSON.parse(localStorage.getItem('vi_user') || 'null'); } catch (e) {}
  // the value typed at sign-up counts only while the House builder still holds it (a financial reset keeps the profile, not the house)
  try { return !!(u && +u.house > 0 && localStorage.getItem('ht3') && +u.house === +state.prices[type]); } catch (e) { return false; }
}
function viStartSteps() {
  var debts = debtState.debts || [], libs = (alState.liabilities || []).length;
  return [
    { k: 'income', done: _viSum(ovState.income) > 0, tab: 'budget', title: 'Add your take-home pay', why: 'What comes in each month.', go: 'Add income', need: 'your take-home pay' },
    { k: 'spend', done: _viSum(ovState.expenses) > 0, tab: 'budget', title: 'Add your monthly spending', why: 'What goes out each month.', go: 'Add spending', need: 'your monthly spending' },
    { k: 'debts', done: (debts.length > 0 || libs > 0) ? fireDebtsConfirmed() : fireMan('noDebt'), tab: 'debt', title: 'List your debts, or tick that you have none',
      why: 'Add each one, then tick the box that says your list is complete.', go: 'Open Debt tracker', need: 'your debts, with the box ticked to say the list is complete' },
    { k: 'home', done: _viHomeChosen(), tab: 'house', title: 'Choose your home and deposit', why: 'Set the price you are aiming for and the share you will put down.', go: 'Open House builder', need: 'the home you are saving for' }
  ];
}
// why there is no date, in plain words; '' when every sum behind it works
function _viKeysBlock() {
  var spare = jrnyIncome() - jrnyExpenses(), mins = jrnyMinPays();
  if (spare <= 0) return 'Nothing is left over each month on these figures, so there is no date yet. Check your Budget.';
  if (mins > spare) return 'Your minimum payments (' + _viPounds(mins) + ') are more than the ' + _viPounds(spare) + ' left over, so there is no date yet. Check your Budget, or get free debt help from the Debt tracker.';
  var em = jrnyEFMonths();
  if (em === null) return 'Nothing is left over after your minimum payments to build the £1,000 starter fund, so there is no date yet.';
  if (jrnyDebtFreeMonths(em) === null) return 'At these figures your cards and loans would take more than 50 years to clear, so there is no date yet.';
  if (jrnyDepositMonths() === null) return 'Nothing is left over each month to save, so there is no date yet.';
  return '';
}
// the card names only the steps this person has, in the order jrnyKeysDate counts them: the starter fund if it is not held yet, cards and
// loans if any are owed (not a mortgage or student loan), the deposit if it is not saved yet
function _viKeysSteps() {
  var parts = [], saved = jrnyDepositMonths() === 0;
  if (jrnyEFMonths() > 0) parts.push('a £1,000 starter fund (you have ' + _viPounds(jrnyTotalCash()) + ' in cash)');
  if ((debtState.debts || []).some(function (d) { return +d.balance > 0 && fireIsConsumerDebt(d); })) parts.push('your cards and loans');
  if (!saved) parts.push('the deposit');
  var head = saved ? 'Your deposit is already saved. ' : '';
  return head + (parts.length ? 'An estimate: ' + parts.join(', then ') + ', plus 3 months to apply and complete.' : 'An estimate: 3 months to apply and complete.');
}
function _viKeysHtml(steps) {
  var missing = steps.filter(function (s) { return !s.done; });
  if (missing.length) {
    return '<p class="vi-keys-msg"><b>Still needed before there is a date:</b></p><ul class="vi-keys-need">' + missing.map(function (s) {
      return '<li><button type="button" class="vi-start-link" onclick="showTab(\'' + s.tab + '\')">' + s.need.charAt(0).toUpperCase() + s.need.slice(1) + '</button></li>';
    }).join('') + '</ul>';
  }
  var block = _viKeysBlock();
  if (block) return '<p class="vi-keys-msg">' + block + '</p>';
  var types = { terraced: 'terraced house', semi: 'semi-detached house', detached: 'detached house', mansion: 'mansion', flat: 'flat', apartment: 'apartment' };
  var inc = jrnyIncome(), out = jrnyExpenses(), dep = +state.depositPct > 0 ? +state.depositPct : 20;
  return '<p class="vi-keys-lbl">Your keys date</p><p class="vi-keys-date">' + jrnyFmtDate(jrnyKeysDate()) + '</p>'
    + '<p class="vi-keys-msg">From your figures: ' + _viPounds(inc) + ' comes in and ' + _viPounds(out) + ' goes out each month, leaving ' + _viPounds(inc - out) + '. A ' + (types[state.houseType] || 'home') + ' at '
    + _viPounds(jrnyHouseTarget()) + ' with a ' + (Math.round(dep * 10) / 10) + '% deposit (' + _viPounds(jrnyDepositTarget()) + '), ' + _viPounds(jrnyHouseSaved()) + ' saved so far.</p>'
    + '<p class="vi-keys-msg">' + _viKeysSteps() + '</p>';
}
var _viKeysOpen = false;
function viKeysShow() { _viKeysOpen = true; viStartSet('seen'); }
function viStartPaint() {
  var el = document.getElementById('vi-start'); if (!el) return;
  try {
    var f = viStartFlags(), demo = localStorage.getItem('vi_demo_mode') === 'true';
    jrnyLoadState();
    var steps = viStartSteps(), done = steps.filter(function (s) { return s.done; }).length;
    var list = !demo && !f.off && done < steps.length;
    var keys = !demo && !f.koff && steps[0].done && steps[1].done && jrnyCalcStage() < 5;
    el.hidden = !(list || keys);
    document.getElementById('vi-start-list').hidden = !list;
    document.getElementById('vi-keys-card').hidden = !keys;
    if (list) {
      var next = steps.filter(function (s) { return !s.done; })[0];
      var lead = document.getElementById('vi-start-lead'), go = document.getElementById('vi-start-go');
      lead.innerHTML = '<b>Next: ' + next.title.charAt(0).toLowerCase() + next.title.slice(1) + '</b><span>' + next.why + '</span>';
      go.textContent = next.go; go.onclick = function () { showTab(next.tab); };
      go.className = 'vi-start-btn' + (keys ? ' quiet' : '');   // once the budget is in, the keys date button is the one to press
      document.getElementById('vi-start-sum').textContent = 'All steps (' + done + ' of ' + steps.length + ' done)';
      document.getElementById('vi-start-steps').innerHTML = steps.map(function (s) {
        return '<li class="' + (s.done ? 'done' : '') + '"><span class="vi-start-box" aria-hidden="true">' + (s.done ? '<svg class="vi-ic"><use href="#vi-check"/></svg>' : '') + '</span>'
          + '<button type="button" class="vi-start-link" onclick="showTab(\'' + s.tab + '\')">' + s.title + '</button><span class="vi-start-state">' + (s.done ? 'Done' : 'To do') + '</span></li>';
      }).join('');
    }
    if (keys) {
      var show = _viKeysOpen || !!f.seen;
      var out = document.getElementById('vi-keys-out'), btn = document.getElementById('vi-keys-btn');
      out.innerHTML = show ? _viKeysHtml(steps) : '';
      btn.hidden = show;
      document.getElementById('vi-keys-hide').hidden = list;   // while the list is up its own Hide leads
    }
  } catch (e) { el.hidden = true; }
}
window.addEventListener('load', function () { setTimeout(viStartPaint, 0); });
