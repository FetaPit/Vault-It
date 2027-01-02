// ── STRIPE CONFIG ─────────────────────────────────────────
// Every link here is a live buy.stripe.com Payment Link (Stripe dashboard: Product → Share → Buy link); there are no placeholders left.
// Stripe Payment Link slugs (live, PT Live Design account). Prices in the app must match what each link charges.
// Stripe Payment Links (live, created 31 Oct 2026 through the Stripe connector; price ids in docs/OFFER_AND_PRICING.md).
// Every link sends the buyer back to the app with ?upgraded=1 or ?founded=1. The Lifetime licence links stop after 100 payments (Stripe's own cap).
// Links as of 4 Nov 2026 evening (owner: "card now charge later for 30 day free trial sign up for Alpha testers specifically ... Lifetime licence
// charge at checkout"). Every link carries Stripe metadata plan = monthly / yearly / founder, which the stripe-webhook maps; it counts a trial as paid.
var VI_STRIPE_LINKS = {
  monthly_trial:     'https://buy.stripe.com/8x2fZbgpMdjjgdv5KK2VG08',   // Vaulter £3.99 a month, alpha testers: 30-day free trial, card taken now, first charge on day 31
  monthly_tester:    'https://buy.stripe.com/aFacMZa1odjj1iB3CC2VG09',   // Vaulter £3.99 a month, charged at checkout (beta price, not on the alpha trial)
  monthly:           'https://buy.stripe.com/4gM9AN3D0gvv5yR7SS2VG00',   // RETIRED, no plan uses it (13 Nov 2026): it sits on the Pioneer product. Vaulter after the beta is vaulter_month. Switched off at launch, 22 Feb 2027
  annual_trial:      'https://buy.stripe.com/3cI14hc9w1ABe5na102VG0a',   // Pioneer £49.99 a year, alpha testers: 30-day free trial, card taken now, first charge on day 31
  annual:            'https://buy.stripe.com/dRm3cp6Pccff2mFa102VG02',   // Pioneer £49.99 a year, charged at checkout (beta price, not on the alpha trial)
  annual_after_beta: 'https://buy.stripe.com/cNidR3b5s3IJ0ex2yy2VG0c',   // RETIRED, no plan uses it (13 Nov 2026): the older £59.99 yearly Pioneer link (it predates the 13 Nov tier metadata; check its trial before any reuse). Pioneer yearly after the beta is pioneer_year_5999 (£59.99, 28 Nov). Switched off at launch, 22 Feb 2027
  founder_tester:    'https://buy.stripe.com/4gM6oB5L87YZ5yRflk2VG0b',   // Lifetime licence £99 once, charged at checkout, 100 places
  founder:           'https://buy.stripe.com/eVq28l0qO6UV3qJc982VG05',   // RETIRED, no plan uses it (13 Nov 2026): the £149 Lifetime link. After the beta it is founder_after_beta (£199). Switched off at launch, 22 Feb 2027
  // 13 Nov 2026, the plan cards (owner: "Go with plan cards"; docs/OFFER_AND_PRICING.md "Stripe as set up on 13 Nov 2026"). All carry 30 days free, card taken now,
  // first charge on day 31 (Lifetime: no trial), metadata tier + interval for the stripe-webhook, and sit OFF in Stripe until the app that uses them is released.
  // Beta links are what the beta buys; the after-beta links are in config and are reached only when the beta has closed (at launch, 22 Feb 2027, VI_BETA_OPEN).
  vaulter_year_beta:   'https://buy.stripe.com/aFa3cpddAa774uN5KK2VG0d',   // Vaulter £39.99 a year (beta)
  vaulter_year:        'https://buy.stripe.com/fZu8wJ0qOcff9P7flk2VG0e',   // Vaulter £49.99 a year (after the beta)
  vaulter_month_after: 'https://buy.stripe.com/eVq7sF2yWdjje5n4GG2VG0f',   // Vaulter £5.99 a month (after the beta)
  pioneer_month_beta:  'https://buy.stripe.com/8x2cMZflI3IJ0ex1uu2VG0g',   // Pioneer £5.99 a month (beta)
  pioneer_month:       'https://buy.stripe.com/cNi28l4H46UV7GZa102VG0h',   // RETIRED, no plan uses it (owner, 28 Nov 2026): Pioneer £9.99 a month. After the beta Pioneer monthly is pioneer_month_799 (£7.99)
  pioneer_year_after:  'https://buy.stripe.com/cNi00da1o1AB0ex0qq2VG0i',   // RETIRED, no plan uses it (owner, 28 Nov 2026): Pioneer £79.99 a year. After the beta Pioneer yearly is pioneer_year_5999 (£59.99)
  founder_after_beta:  'https://buy.stripe.com/4gM7sF7Tg5QR8L3c982VG0j',   // Lifetime licence £199 once (after the beta), Stripe stops the link after 100 payments
  // Owner, 28 Nov 2026 (second round): after the beta Pioneer is £7.99 a month and £59.99 a year. Owner, 29 Nov 2026 ("stripe connected to claude so
  // you can do that"): both links now exist in live Stripe (made through the Stripe connector, switched OFF until the release): 30-day trial, card taken now,
  // metadata tier pioneer + interval month / year + stage after_beta. A plan whose slot is ever empty says "Coming soon" (viPlanLink returns '').
  pioneer_month_799:   'https://buy.stripe.com/00wfZb2yWcffd1jc982VG0k',   // Pioneer £7.99 a month (after the beta): plink_1Uh0p09mgKf6HntyaH86scPI, price_1Uh0ok9mgKf6Hnty3y9vobeR
  pioneer_year_5999:   'https://buy.stripe.com/bJecMZ0qOgvve5n7SS2VG0l',   // Pioneer £59.99 a year (after the beta): plink_1Uh0p39mgKf6HntynFqotafr, price_1TdPyB9mgKf6HntyvjViAMQg
  // Owner, 29 Nov 2026 late ("No-trial links"): a QR-trial account's first charge must land on day 31, not about day 61, because the normal links above carry
  // Stripe's own 30-day trial on top of the QR month. These two are the beta links WITHOUT a trial (charged at checkout; metadata tier, interval, stage beta,
  // variant qr_no_trial; same prices as vaulter_year_beta and pioneer_month_beta). The other two no-trial links already exist: monthly_tester (Vaulter
  // monthly) and annual (Pioneer yearly). viPlanLink picks them for a QR account (viQrAccount). There is no no-trial link for the after-beta prices: every QR
  // trial starts before 22 Feb 2027 and so keeps the beta prices (viBetaHonour); if ever not, the plan says "Coming soon" rather than open a second trial.
  vaulter_year_beta_now:  'https://buy.stripe.com/7sYcMZehE2EF5yR6OO2VG0m',   // Vaulter £39.99 a year (beta), NO trial: plink_1Uh1TP9mgKf6Hntyx6kypy0f, price_1UbPba9mgKf6HntyQlYl332s
  pioneer_month_beta_now: 'https://buy.stripe.com/bJebIVa1obbb2mF2yy2VG0n'   // Pioneer £5.99 a month (beta), NO trial: plink_1Uh1TS9mgKf6HntyNVmaTjUs, price_1UbPbu9mgKf6HntyyTMlEK8Y
};
// The one source for every plan surface and every plan name (owner, 13 Nov 2026: "Vaulter is always going to be the tier without additional pro features,
// with a yearly discount, Pioneer is the Pro subscription and with a yearly option"; the one-off stays Lifetime licence, owner 12 Nov). Prices from the
// pricing session's table of 13 Nov (docs/OFFER_AND_PRICING.md), Pioneer after the beta changed on 28 Nov (£7.99 a month, £59.99 a year): price = after
// the beta, tester = beta price while the beta is open (it closes at launch, 22 Feb 2027).
// Five plans: vaulter_month, vaulter_year, pioneer_month, pioneer_year, founder. Household is shown as coming soon and has no plan here, so it has no button.
// link / testerLink / trialLink / noTrialLink = the VI_STRIPE_LINKS key that charges it (noTrialLink: the beta link with no Stripe trial, for a QR-trial account); trialAfter = the after-beta link also takes a card with 30 days free; tierId / billing =
// what the server records (profiles.tier, profiles.billing); tier = the icon. monthly and annual stay as aliases of vaulter_month and pioneer_year for the
// surfaces that still say them (Settings, the old paywall, the crowdfund cards, until the cards replace them).
var VI_PLANS = {
  vaulter_month: { tierId: 'vaulter', billing: 'month', price: 5.99,  tester: 3.99,  per: ' a month', short: '/mo', link: 'vaulter_month_after', testerLink: 'monthly_tester',    trialLink: 'monthly_trial',      noTrialLink: 'monthly_tester',        trialDays: 30, trialAfter: true, name: 'Vaulter', tier: 'founder' },
  vaulter_year:  { tierId: 'vaulter', billing: 'year',  price: 49.99, tester: 39.99, per: ' a year',  short: '/yr', link: 'vaulter_year',        testerLink: 'vaulter_year_beta', trialLink: 'vaulter_year_beta',  noTrialLink: 'vaulter_year_beta_now',  trialDays: 30, trialAfter: true, name: 'Vaulter', tier: 'founder' },
  pioneer_month: { tierId: 'pioneer', billing: 'month', price: 7.99,  tester: 5.99,  per: ' a month', short: '/mo', link: 'pioneer_month_799',   testerLink: 'pioneer_month_beta', trialLink: 'pioneer_month_beta', noTrialLink: 'pioneer_month_beta_now', trialDays: 30, trialAfter: true, name: 'Pioneer', tier: 'pioneer' },
  pioneer_year:  { tierId: 'pioneer', billing: 'year',  price: 59.99, tester: 49.99, per: ' a year',  short: '/yr', link: 'pioneer_year_5999',   testerLink: 'annual',            trialLink: 'annual_trial',       noTrialLink: 'annual',                trialDays: 30, trialAfter: true, name: 'Pioneer', tier: 'pioneer' },
  founder:       { tierId: 'founder', billing: 'once',  price: 199,   tester: 99,    per: ' once',    short: ' once', link: 'founder_after_beta', testerLink: 'founder_tester', name: 'Lifetime licence', tier: 'lifetime' }
};
VI_PLANS.monthly = VI_PLANS.vaulter_month; VI_PLANS.annual = VI_PLANS.pioneer_year;
// the order the cards show them in
var VI_PLAN_KEYS = ['vaulter_month', 'vaulter_year', 'pioneer_month', 'pioneer_year', 'founder'];
// the three bullets on every plan card, the wall and the Back Vault-It modal alike (owner, 28 Nov 2026: "reduce the amount of copy to a minimum", picked
// layout "3 short bullets"). Chosen from the 19 Nov card lists, shortened, nothing new claimed. Painted as text by viPricePaint into [data-plan-points].
var VI_PLAN_POINTS = {
  vaulter: ['Full access to Vault-It base app', 'All six house types, Levels 1 and 2', 'AI screenshot reader, 10 a month'],
  pioneer: ['Everything in Vaulter', 'The Entrepreneur tab and the full Wealth Roadmap', 'AI screenshot reader, 30 a month'],
  founder: ['Pioneer for the life of the service', 'AI screenshot reader, 30 a month', 'Lifetime badge and name in credits']
};
// Owner, 11 and 12 Dec 2026: a Google Play free trial for first-timers uses the four _trial Play products (VI_PLAY_ITEMS in paywall/play-buy.js), shown only when the server says the account is
// trial-eligible (vi_trial_eligible). False until paywall/play-buy.js sets it from Google's getDetails (true only when a trial product has a free-trial period), so the
// Android terms (shell/legal.js) carry the trial sentence only then. Always false on the web.
var VI_PLAY_TRIAL_OFFER = false;
var VI_CANCEL_EMAIL = 'hello@vault-it.co';   // the fallback: a subscriber can still email to change or cancel
// Stripe customer portal (owner said yes, 25 Nov 2026; configuration bpc_1Ufpyk9mgKf6Hnty0SXE4Xka: cancel at period end with reasons, update card,
// invoice history, no plan switching). This is its hosted login page: the person enters their email and Stripe sends a code. A plain link, no fetch, nothing
// from the account in the address. The host is named in the privacy notice (shell/legal.js) and in tests/test_beta_client.js.
var VI_PORTAL_URL = 'https://billing.stripe.com/p/login/4gM9AN3D0gvv5yR7SS2VG00';
// "Manage plan" shows for a signed-in account on a plan: paid, or in the free days Stripe gives before the first charge (the server records both as on a plan, so viPaid() covers both).
// Never on the sample, signed out, or with no plan: the card wall is where a person without a plan chooses one.
// Free access and a plan set by hand have nothing in Stripe to manage, so no Manage plan for them.
function viCanManagePlan() { try { if (viBillingSurface() === 'play') return false; return !!(viPaid() && !viHandSet() && viWallApplies()); } catch (e) { return false; } }
function viManagePlanPaint() {
  var can = viCanManagePlan();
  [].forEach.call(document.querySelectorAll('[data-manage-plan]'), function (el) { el.style.display = can ? '' : 'none'; });
}
// The app is in beta, so every account counts as an alpha tester until the profile carries a tester flag (secure paid gateway, queued);
// a device can also be marked with vi_beta ('false' = not on the alpha trial, still on beta prices while the beta is open).
// The beta closes at launch (owner, 28 Nov 2026: the beta prices end at launch, 22 Feb 2027, not 31 Dec 2026): beta prices are on sale up to and
// including 21 February 2027 and the beta links are switched off in Stripe on 22 February 2027, so the app switches to the after-beta prices and links at
// the same moment, by the clock (UTC midnight = UK midnight in February, GMT). The plans screen says the date (#wall-keep).
var VI_BETA_ENDS_ON = '22 February 2027';
var VI_BETA_CLOSE_T = Date.parse('2027-02-22T00:00:00Z');   // launch: the beta closes at 00:00 UTC on 22 Feb 2027
var VI_BETA_OPEN = Date.now() < VI_BETA_CLOSE_T;
// The beta price honour (owner, 28 Nov 2026: "Beta price if they joined before 22 Feb"): an account whose QR free trial (migration 017) started
// before the beta closed keeps the beta prices and the beta links on the card wall after launch, even when day 31 falls after it. The start
// date is the server's answer (vi_free_access trial_started_at, held in memory for this page only: _viQrStart in paywall/plan-wall.js), never
// anything kept on the device. Everyone else, and every account while the beta is open, is unchanged.
function viBetaHonour() { try { return !VI_BETA_OPEN && typeof _viQrStart === 'number' && _viQrStart > 0 && _viQrStart < VI_BETA_CLOSE_T; } catch (e) { return false; } }
// A QR-trial account (owner, 29 Nov 2026, "No-trial links"): the server said this account had a QR trial (trial_started_at, kind 'trial'; _viQrStart, in memory
// only, never read from the device). Its month free was the QR trial, so every plan it chooses, on the wall after the trial or during it, uses a link with NO Stripe
// trial: the first charge lands on day 31 of the account, not about day 61. Everyone else is unchanged.
function viQrAccount() { try { return typeof _viQrStart === 'number' && _viQrStart > 0; } catch (e) { return false; } }
function viBetaTester() { try { if (localStorage.getItem('vi_beta') === 'false') return false; return VI_BETA_OPEN || localStorage.getItem('vi_beta') === 'true'; } catch (e) { return VI_BETA_OPEN; } }
function viMoney(v) { return '£' + v.toFixed(2).replace(/\.00$/, ''); }   // £5.99, but £99 and £149, not £99.00
function viPlanTester(plan) { return !!((VI_BETA_OPEN || viBetaHonour()) && VI_PLANS[plan] && VI_PLANS[plan].tester); }   // beta prices: while the beta is open (it closes at launch, 22 Feb 2027; after that everyone sees the full price, except a QR trial that started in the beta: viBetaHonour)
// the 30-day trial: alpha testers on the beta links, and every account on the after-beta links that take a card with 30 days free (trialAfter).
// A plan whose beta link for everyone is its trial link (Vaulter yearly, Pioneer monthly: testerLink === trialLink) carries the trial for every device, so the
// card says so (owner, 30 Nov 2026, "fix it": QC follow-up (b), it said "charged at checkout" to devices with vi_beta=false). The link opened is unchanged.
function viPlanTrial(plan) { var P = VI_PLANS[plan]; if (!P || !P.trialDays || viQrAccount()) return false; if (viPlanTester(plan)) return !!(P.trialLink && (viBetaTester() || viBetaHonour() || P.testerLink === P.trialLink) && VI_STRIPE_LINKS[P.trialLink]); return !!(P.trialAfter && VI_STRIPE_LINKS[P.link]); }
function viPlanPrice(plan) { var P = VI_PLANS[plan]; return viMoney(viPlanTester(plan) ? P.tester : P.price); }
function viPlanLink(plan) {
  var P = VI_PLANS[plan]; if (!P) return '';
  if (viBillingSurface() === 'play') return '';   // Android app (Google Play policy, 11 Dec 2026): no link to another way to pay; the card says plans are coming until Play Billing is built
  // a QR-trial account: a no-trial link at the beta price; with no beta price (never expected) there is no no-trial link, so nothing opens ("Coming soon"), never a second trial
  if (viQrAccount() && P.trialDays) return viPlanTester(plan) && P.noTrialLink ? (VI_STRIPE_LINKS[P.noTrialLink] || '') : '';
  return VI_STRIPE_LINKS[viPlanTester(plan) ? (viPlanTrial(plan) ? P.trialLink : P.testerLink) : P.link] || '';
}
// the yearly price shown as a monthly figure, and the saving against twelve months of the same tier's monthly plan at the same stage (beta against beta, after against after).
// The saving is rounded DOWN to a whole per cent so it is never overstated (owner, 13 Nov: only where true; beta Vaulter 16%, Pioneer 30%; after the beta 30% and 37%,
// Pioneer at £59.99 against 12 x £7.99 = £95.88). The minimal cards of 28 Nov no longer show it; kept for other surfaces.
function viPlanNow(plan) { var P = VI_PLANS[plan]; return P ? (viPlanTester(plan) ? P.tester : P.price) : 0; }
function viPlanPerMonth(plan) { var P = VI_PLANS[plan]; return P && P.billing === 'year' ? viMoney(Math.round(viPlanNow(plan) / 12 * 100) / 100) : ''; }
function viPlanSave(plan) {
  var P = VI_PLANS[plan]; if (!P || P.billing !== 'year') return 0;
  var M = VI_PLANS[P.tierId + '_month']; if (!M) return 0;
  var m12 = viPlanNow(plan.replace(/_year$/, '_month')) * 12, y = viPlanNow(plan);
  return m12 > y ? Math.floor((1 - y / m12) * 100 + 1e-9) : 0;
}
function viPlanLabel(plan) {   // for sentences: "£49.99 a year while in beta, £59.99 after"
  var P = VI_PLANS[plan];
  return viPlanTester(plan) ? viMoney(P.tester) + P.per + ' while in beta, ' + viMoney(P.price) + ' after' : viMoney(P.price) + P.per;
}
// the full terms of every plan, plain and in full (UK rules for a free trial that takes a card): behind "How billing works" on each card (28 Nov 2026), next to the buttons in Settings
function viPlanTerms(plan) {
  var P = VI_PLANS[plan], now = viPlanPrice(plan), cancel = 'Cancel online: Settings, Your plan, Manage plan. Or email ' + VI_CANCEL_EMAIL + '.';
  // UK Consumer Contracts Regulations: the 14-day cancellation information must be given for the one-off digital purchase (docs/OFFER_AND_PRICING.md)
  if (plan === 'founder') return 'One payment for the life of the Vault-It service, charged at checkout. You have 14 days to change your mind: email ' + VI_CANCEL_EMAIL + '.';
  if (viPlanTrial(plan)) return 'Free for ' + P.trialDays + ' days, then ' + now + P.per + '. Your card is taken now and first charged on day ' + (P.trialDays + 1) + '. Cancel any time online before day 31 for no charge: Settings, Your plan, Manage plan. Or email ' + VI_CANCEL_EMAIL + '.';
  return now + P.per + ', charged at checkout. ' + cancel;
}
// the price on every plan card and button: the price this account pays now with its unit, and while the beta is open the after-beta price
// struck through and labelled as a later price, never "was" (owner, 28 Nov 2026: "show the original amount struck out"; every struck price is
// one the app really charges after the beta, VI_PLANS.price). Screen readers hear "£5.99 after the beta" (the struck pair is hidden from them).
// Built from constants only (money and units), so it is safe as markup.
// Hand-worked: Pioneer yearly in the beta -> "£49.99", unit "/yr", then £59.99 struck (an s element) with "after beta"; after the beta "£59.99" and "/yr" alone.
// NOTE (Google Play, 11 Dec 2026): in the Android app these prices are ours, the same as the web. When the Play buy button is built (a later step) the Android cards
// will show Google's own prices from the Digital Goods API (getDetails on the Play product ids), and this function is where that price goes in.
function viPriceHtml(plan) {
  var P = VI_PLANS[plan]; if (!P) return '';
  if (viBillingSurface() === 'play') return viPlayPriceHtml(plan);   // the Android app: Google's price from getDetails (paywall/play-buy.js) or none, never ours
  var h = viPlanPrice(plan) + '<span class="vi-unit">' + P.short + '</span>';
  if (viPlanTester(plan)) { var later = viMoney(P.price);
    h += '<span class="vi-tier-after"><s aria-hidden="true">' + later + '</s><span aria-hidden="true"> after beta</span><span class="vi-sr">' + later + ' after the beta</span></span>'; }
  return h;
}
// the one line under the price on a plan card (owner's picked layout, 28 Nov 2026): a trial says "Free for 30 days. Cancel any time.", the Lifetime
// licence "One payment."; a plan charged at checkout says so; a plan with no link yet has no line (its button says "Coming soon").
function viPlanLine(plan) {
  if (viBillingSurface() === 'play') return VI_PLANS[plan] ? viPlayLine(plan) : '';   // the Android app (paywall/play-buy.js)
  var P = VI_PLANS[plan]; if (!P || !viPlanLink(plan)) return '';
  if (P.billing === 'once') return 'One payment.';
  return viPlanTrial(plan) ? 'Free for ' + P.trialDays + ' days. Cancel any time.' : 'Charged at checkout. Cancel any time.';
}
// paints every plan name ([data-plan-name]), price ([data-plan-price], viPriceHtml), one line ([data-plan-line]), bullets ([data-plan-points]),
// terms ([data-plan-terms], inside the card's "How billing works" disclosure [data-plan-terms-box]) and button ([data-plan]) on every surface.
// A plan with no link yet is disabled and says so.
function viPricePaint() {
  [].forEach.call(document.querySelectorAll('[data-plan-name]'), function (el) { var P = VI_PLANS[el.getAttribute('data-plan-name')]; if (P) el.textContent = P.name; });
  [].forEach.call(document.querySelectorAll('[data-plan-price]'), function (el) { var plan = el.getAttribute('data-plan-price'); if (VI_PLANS[plan]) el.innerHTML = viPriceHtml(plan); });
  [].forEach.call(document.querySelectorAll('[data-plan-line]'), function (el) {
    var plan = el.getAttribute('data-plan-line'); if (!VI_PLANS[plan]) return;
    var line = viPlanLine(plan); el.style.display = line ? '' : 'none';   // constants only: safe as markup; "Free for 30 days." in gold on the wall (owner, 19 Nov)
    if (/^Free for \d+ days\./.test(line)) el.innerHTML = line.replace(/^Free for \d+ days\./, '<span class="vi-trial">$&</span>'); else el.textContent = line;
  });
  [].forEach.call(document.querySelectorAll('[data-plan-points]'), function (el) {
    var pts = VI_PLAN_POINTS[el.getAttribute('data-plan-points')]; if (!pts) return;
    el.textContent = ''; pts.forEach(function (t) { var li = document.createElement('li'); li.textContent = t; el.appendChild(li); });
  });
  [].forEach.call(document.querySelectorAll('[data-plan-terms]'), function (el) {
    var plan = el.getAttribute('data-plan-terms'); if (!VI_PLANS[plan]) return;
    var terms = viPlanLink(plan) ? viPlanTerms(plan) : '';   // built from constants only (money, days, the cancel address): safe as markup
    if (/^Free for \d+ days/.test(terms)) el.innerHTML = terms.replace(/^Free for \d+ days/, '<span class="vi-trial">$&</span>');   // the wall paints .vi-trial in gold
    else el.textContent = terms;
    var box = el.closest ? el.closest('[data-plan-terms-box]') : null; if (box) box.style.display = terms ? '' : 'none';
  });
  [].forEach.call(document.querySelectorAll('[data-plan]'), function (el) {
    var plan = el.getAttribute('data-plan'); if (!VI_PLANS[plan]) return;
    var cta = el.hasAttribute('data-cta') ? el : el.querySelector('[data-cta]');
    if (viBillingSurface() === 'play') {   // the Android app: live only when Google sells this card (paywall/play-buy.js); the trial length is Google's
      var off = !viPlayItem(plan), tt = off ? '' : viPlayTrialText(plan);
      if ('disabled' in el && el.tagName === 'BUTTON') el.disabled = off;
      el.setAttribute('aria-disabled', off ? 'true' : 'false'); el.classList.toggle('vi-plan-off', off);
      if (cta) cta.textContent = off ? 'Not available' : tt ? 'Start ' + tt + ' free' : cta.getAttribute('data-cta');
      return;
    }
    var soon = !viPlanLink(plan);
    if ('disabled' in el && el.tagName === 'BUTTON') el.disabled = soon;
    el.setAttribute('aria-disabled', soon ? 'true' : 'false'); el.classList.toggle('vi-plan-off', soon);
    if (cta) cta.textContent = soon ? 'Coming soon' : (viPlanTrial(plan) && el.hasAttribute('data-cta-trial') ? el.getAttribute('data-cta-trial') : cta.getAttribute('data-cta'));
  });
}
function showUpgrade(plan) {
  if (viBillingSurface() === 'play') { if (plan !== 'founder') viPlayBuy(plan); return; }   // the Android app: Google Play Billing only (paywall/play-buy.js); no Lifetime licence, no link
  var link = VI_PLANS[plan] ? viPlanLink(plan) : '';   // never a dead link: a plan with no Stripe link yet only says so
  if (!link) { showToast((VI_PLANS[plan] ? VI_PLANS[plan].name : 'That plan') + ' is coming soon.'); return; }
  // Every checkout belongs to an account, and an account has one plan (card wall, 12 Nov 2026). With no account (the sample) a
  // payment could not be matched to anyone; on a plan already, a second checkout would be a second subscription.
  var acct = null; try { acct = typeof _viPlanUid === 'function' ? _viPlanUid() : (typeof _supaUser !== 'undefined' && _supaUser && _supaUser.id); } catch (e) {}
  if (!acct) { showToast('Sign in or create your account first: a plan belongs to an account.', 6000); return; }
  // (the server's plain "no plan" beats a paid flag left on this device: the wall's own buttons always reach the checkout)
  var serverNo = false; try { serverNo = typeof _viPlanState !== 'undefined' && _viPlanState === 'off'; } catch (e) {}
  if (viPaid() && !serverNo) { showToast('This account is already on a plan. To change or cancel it, choose Manage plan in Settings, or email ' + VI_CANCEL_EMAIL + '.', 7000); return; }
  var user = {};
  try { user = JSON.parse(localStorage.getItem('vi_user') || '{}'); } catch(e) {}
  var q = [];
  if (user.email) q.push('prefilled_email=' + encodeURIComponent(user.email));   // Payment Links read prefilled_email from the query
  // the account id rides along as client_reference_id, so the payment can be matched to this account on the server (secure paid gateway, queued)
  // (_viPlanUid: the signed-in account, also when supabase-js is not answering and the plan was read with the saved sign-in)
  q.push('client_reference_id=' + encodeURIComponent(acct));
  var checkoutUrl = link + (q.length ? '?' + q.join('&') : '');
  window.open(checkoutUrl, '_blank', 'noopener,noreferrer');
  showToast(plan === 'founder' ? 'Opening the Lifetime licence checkout…' : 'Opening secure checkout…');
}
// Founding Master Licence — £7.77 one-time (set via Settings or paste here)
var VI_FOUNDING_LINK = localStorage.getItem('vi_founding_link') || '';

// Shibarium mainnet config (EVM-compatible L2, Shiba Inu ecosystem)
var SHIBARIUM_MAINNET = {
  chainId:         '0x6D',   // 109 decimal
  chainName:       'Shibarium',
  nativeCurrency:  { name: 'BONE', symbol: 'BONE', decimals: 18 },
  rpcUrls:         ['https://www.shibrpc.com'],
  blockExplorerUrls: ['https://shibariumscan.io']
};
// Placeholder — replace with deployed ERC-721 contract address on Shibarium
var VAULT_NFT_CONTRACT = localStorage.getItem('vi_nft_contract') || '';

// ── CAMPAIGN CONFIG ────────────────────────────────────────
// Update these numbers manually after each Stripe dashboard check.
var VI_CAMPAIGN = {
  backers:      null,    // paying backers: filled from the server's campaign_counts() (migration 014); null (shown as a dash) until the server answers
  goal:         200,     // founding member target
  raisedGBP:    0,       // total £ raised
  goalGBP:      9980,    // funding target (200 × £49.90 avg)
  founderSlots: 100,     // max founding member places (enforced by the Stripe link's payment limit)
  founderTaken: null,    // paid founding members: from the server's campaign_counts() (migration 014); null until it answers, never seeded
  deadline:     ''       // an end date (YYYY-MM-DD) when the owner sets one; until then the modal says Open
};


