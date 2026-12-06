// ═══════════════════════════════════════════════════════════════
// PIONEER / PAYWALL
// ═══════════════════════════════════════════════════════════════
var _STRIPE_ANNUAL ='';   // see VI_STRIPE_LINKS.annual (the old annual link is retired)
// the old item caps (3 assets, 2 liabilities, 1 debt) went on 31 Oct 2026: every plan tracks as many as it likes

function isPioneer(){return localStorage.getItem('vi_pioneer')==='true';}

// ─── ON A PLAN, OR THE WALL (owner, 12 Nov 2026: "Card required", "Card wall for everyone") ───
// The free month with no card is over for everyone. An account is on a plan and the app is open, or it is not and the card
// wall covers the app (paywall/plan-wall.js). There is no trial clock, no countdown and no half-open vault any more. A plan that
// ends or fails to renew goes back to the wall; the figures stay on the device and in the account, and Download my data works from
// the wall. The only free period left is Stripe's: the card is taken at checkout and first charged on day 31.
// viPaid(): this device's mirror of the server's record (viPaidApply in auth/sync.js), for labels and allowances. It opens nothing.
function viPaid() { if (isPioneer() || isFounder()) return true; try { var u = JSON.parse(localStorage.getItem('vi_user') || 'null'); return !!(u && u.pro); } catch (e) { return false; } }
// Free access (migration 016; owner, 28 Nov 2026: "I need to beable to access with [the owner's address] without paying", the owner with no end date and named
// beta testers until launch, 22 Feb 2027). The server keeps the list and answers only for the signed-in account (vi_free_access); the device keeps a mirror,
// vi_free = { u: account id, until: ISO date or null }, for labels only, like vi_pioneer: the card wall opens on the server's answer and nothing else.
// Free access is not a payment: viPaid() stays false, so the account can still subscribe, and nothing says "yearly" or "thank you for backing".
function _viFreeMirror() {
  try {
    var f = JSON.parse(localStorage.getItem('vi_free') || 'null'); if (!f || typeof f !== 'object') return null;
    if (f.until && !(Date.parse(f.until) > Date.now())) return null;                        // the end date has passed
    var cur = typeof _viPlanUid === 'function' ? _viPlanUid() : null; if (cur && f.u && cur !== f.u) return null;   // another account's answer
    return f;
  } catch (e) { return null; }
}
function viFree() { return !!_viFreeMirror(); }
function viFreeUntil() { var f = _viFreeMirror(); return f && f.until ? f.until : null; }
// a plan set by hand in the database (the beta testers of 19 Nov, tester mo): on a plan, not a Lifetime licence, and no Stripe record (viPaidApply mirrors it as vi_plan_src)
function viHandSet() { try { return viPaid() && !isFounder() && localStorage.getItem('vi_plan_src') === 'hand'; } catch (e) { return false; } }
// the Settings line for free access and hand-set plans: "Free access until 22 February 2027." or, with no end date, "Free access."
// A QR free trial (migration 017, k = 'trial' in the mirror) says "Free trial: 12 days left. It ends on 29 December 2026." (a gentle countdown, no nagging).
function viFreeLine() {
  var u = viFreeUntil(), d = u ? new Date(u) : null, txt = '';
  if (d && !isNaN(d)) { try { txt = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' }); } catch (e) { txt = ''; } }
  var qu = typeof viQrTrialUntil === 'function' ? viQrTrialUntil() : null;
  if (qu) return viQrTrialText(viQrDaysLeft(qu, Date.now())) + (txt ? '. It ends on ' + txt + '.' : '.');
  return txt ? 'Free access until ' + txt + '.' : 'Free access.';
}
// Paid or hand-set Pioneer, Lifetime, and free access: the top bar stops offering the plans (owner, 26 Nov 2026; tester dan was sold Pioneer again).
function viPaidChrome() { try { document.documentElement.classList.toggle('vi-paid', !!(viPaid() || viFree())); } catch (e) {} }
// The card wall covers the app: XP, level and badge toasts wait outside it, so they never sit on a plan card (owner, 26 Nov 2026).
function viWallOpen() { return document.documentElement.classList.contains('vi-walled'); }
// Day 1 is the account's first day. Only the tester check-in questions and the feedback report use it (feedback/feedback.js).
// It counts from the account's creation date (kept in vi_trial_t0, a local key from before the card wall, for loads before sign-in
// completes), and never from before VI_DAY_EPOCH, so the check-ins of accounts older than that stay where they were.
var VI_DAY_EPOCH = Date.parse('2026-11-01T00:00:00Z');
function viAccountDay() {
  var t = 0;
  try { if (typeof _supaUser !== 'undefined' && _supaUser && _supaUser.created_at) t = Date.parse(_supaUser.created_at) || 0; } catch (e) {}
  try {
    if (t) localStorage.setItem('vi_trial_t0', String(t));
    else { t = parseInt(localStorage.getItem('vi_trial_t0') || '0', 10) || 0; if (!t) { t = Date.now(); localStorage.setItem('vi_trial_t0', String(t)); } }
  } catch (e) { if (!t) t = Date.now(); }
  return Math.max(1, Math.floor((Date.now() - Math.max(t, VI_DAY_EPOCH)) / 86400000) + 1);
}
// viPlan: 'monthly' | 'yearly' | 'founder' | null (a paid account with no plan recorded is an earlier buyer and counts as yearly).
// viTier: the plan of an account on one, 'none' otherwise (the sample, or before the server has answered).
// viCan(feature): the design tools ('design' = upload your own 3D house, 'aimodel' = generate one with AI) need a plan.
function viPlan() { try { var p = localStorage.getItem('vi_plan'); return (p === 'monthly' || p === 'yearly' || p === 'founder') ? p : null; } catch (e) { return null; } }
function viTier() { if (!viPaid()) return 'none'; if (isFounder()) return 'founder'; return viPlan() || 'yearly'; }
// Tier and billing period (migration 015, owner 13 Nov 2026): viTierId() = 'vaulter' | 'pioneer' | 'founder' | 'none', viBilling() = 'month' | 'year' | 'once' | null.
// They are the device's mirror of profiles.tier / profiles.billing (viPaidApply); with no such columns yet (a server before migration 015) they are read from the
// old plan name: monthly = Vaulter, yearly = Pioneer, founder = Lifetime licence, and a paid account with no plan recorded counts as Pioneer, as viTier() does.
function viTierId() {
  if (!viPaid()) return 'none';
  if (isFounder()) return 'founder';
  try { var t = localStorage.getItem('vi_tier'); if (t === 'vaulter' || t === 'pioneer' || t === 'founder') return t; } catch (e) {}
  var p = viPlan(); return p === 'monthly' ? 'vaulter' : 'pioneer';
}
function viBilling() {
  if (!viPaid()) return null;
  try { var b = localStorage.getItem('vi_billing'); if (b === 'month' || b === 'year' || b === 'once') return b; } catch (e) {}
  var p = viPlan(); return p === 'monthly' ? 'month' : p === 'founder' ? 'once' : 'year';
}
// viPro(): the Pro features (the Entrepreneur tab, the full Wealth Roadmap, 30 screenshot reads a month, and later Level 3, your own 3D house design and the AI house model) belong to Pioneer, to a Lifetime licence, and to the beta testers who
// were on Vaulter when the tiers split and keep them while they stay subscribed (owner, 13 Nov: "Gate, testers keep"; profiles.pro_kept, set by migration 015). A server
// that cannot say which tier an account is on (no tier column yet) takes nothing away: Pro stays open for every plan until it can.
// Not the same as _isPro() (welcome.js), which means "on a plan, the whole app" for everything else.
function viPro() {
  if (!viPaid()) return viFree();   // free access opens the Pro features, as the hand-set Pioneer of the beta testers did
  try { if (localStorage.getItem('vi_tier') === null && localStorage.getItem('vi_pro_kept') === null) return true; } catch (e) { return true; }
  var t = viTierId(); if (t === 'pioneer' || t === 'founder') return true;
  try { return localStorage.getItem('vi_pro_kept') === 'true'; } catch (e) { return false; }
}
function viCan(f) { if (f === 'design' || f === 'aimodel') return viPro(); return true; }
// the AI screenshot reader's monthly allowance, as the server applies it (supabase/functions/portfolio-vision; owner, 30 Nov 2026): 3 with no plan, 10 on Vaulter,
// 30 on Pro (Pioneer, Lifetime, or a tester who keeps Pro)
function viShotAllowance() { return viTierId() === 'none' ? '3 screenshot reads a month (10 on ' + VI_PLANS.monthly.name + ', 30 on ' + VI_PLANS.annual.name + ')' : viPro() ? '30 screenshot reads a month' : '10 screenshot reads a month'; }
// a design tool: true (and it says why) when this account may not use it
function viGateDesign(f) {
  if (viBlockEdit()) return true;
  if (viCan(f)) return false;
  try { var names = VI_PLANS.pioneer_year.name + ' or a ' + VI_PLANS.founder.name; showToast(f === 'aimodel' ? 'Generating a house with AI is part of ' + names + '.' : 'Uploading your own 3D house is part of ' + names + '.'); } catch (e) {}
  return true;
}
// The first line of every add / edit / delete handler. The card wall already keeps an account without a plan away from every
// handler; this is the second lock behind it: while the wall is up, nothing is added, changed or deleted.
function viBlockEdit() {
  try { if (typeof viWallUp === 'function' && viWallUp()) { viPlanGate(); return true; } } catch (e) {}
  return false;
}
// the tester welcome note: once per device, after the welcome flow, for beta accounts (every account while the app is in beta)
function viTesterWelcome() {
  try { if (localStorage.getItem('vi_tester_note')) return false; if (typeof viBetaTester === 'function' && !viBetaTester()) return false; } catch (e) { return false; }
  var m = document.getElementById('tester-welcome'); if (!m) return false;
  // the sentences about the free first month and the subscription price are true of the monthly and yearly plans only
  var sub = document.getElementById('tw-sub'); if (sub) sub.style.display = (typeof isFounder === 'function' && isFounder()) ? 'none' : '';
  m.classList.remove('hidden');
  try { localStorage.setItem('vi_tester_note', new Date().toISOString()); } catch (e) {}
  setTimeout(function () { var g = m.querySelector('.tw-go'); if (g) try { g.focus(); } catch (e) {} }, 50);
  return true;
}
function viTesterWelcomeClose() { var m = document.getElementById('tester-welcome'); if (m) m.classList.add('hidden'); }

function showPaywall(feature){
  var msgs={
    assets:      'Every plan tracks as many assets as you like.',
    export:      'Download my data is in every plan.'
  };
  var msg=document.getElementById('paywall-feature-msg');
  if(msg){msg.textContent=msgs[feature]||'This needs a paid plan.';if(!msgs[feature])msg.insertAdjacentHTML('afterbegin','<svg class="vi-ic g" aria-hidden="true" style="width:14px;height:14px;vertical-align:-2px;margin-right:4px"><use href="#vi-lock"/></svg>');}
  var modal=document.getElementById('paywall-modal');
  try{viPricePaint();}catch(e){}
  if(modal)modal.style.display='flex';
}


// every pop-up can be left: tap outside it, or press Esc
document.addEventListener('click',function(e){
  var t=e.target;if(!t||!t.classList)return;
  if(t.classList.contains('vi-modal-overlay')&&t.id!=='login-overlay')t.classList.add('hidden');
});
document.addEventListener('keydown',function(e){
  if(e.key!=='Escape')return;
  var ov=[].slice.call(document.querySelectorAll('.vi-modal-overlay:not(.hidden)')).pop();
  if(ov){ov.classList.add('hidden');return;}
  var pw=document.getElementById('paywall-modal');if(pw&&pw.style.display!=='none'&&pw.style.display!==''){closePaywall();return;}
  ['hbu-ov','hbc-ov','cc-ov'].forEach(function(id){var o=document.getElementById(id);if(o)o.remove();});
});
