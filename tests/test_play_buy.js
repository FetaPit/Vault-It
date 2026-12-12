// Google Play: the Android buy button (owner decisions, 11 Dec 2026). In Android mode (?src=twa) the plan cards sell through Google Play Billing:
// the Digital Goods API (getDigitalGoodsService('https://play.google.com/billing')) gives the prices, the Payment Request API (the same method string)
// buys, and play-verify on the server checks the purchase. The wall opens only on the server's answer (vi_access), never on the client.
//   A  prices come from getDetails, not our price list; a card whose Google billing period does not match it (monthly card, yearly base plan) shows no price and is disabled
//   B  the trial products (vaulter_month_trial, vaulter_year_trial, pioneer_month_trial, pioneer_year_trial; owner, 12 Dec 2026: eight products,
//      one base plan and one offer each) are asked for and shown only when vi_trial_eligible() is true; the trial length comes from
//      Google (freeTrialPeriod); VI_PLAY_TRIAL_OFFER is true only when a trial product has a free-trial period
//   C  the purchase carries the account tag: obfuscatedAccountId = lowercase hex SHA-256 of the lower-case user id
//   D  play-verify 200: the token is sent with the user's sign-in, vi_access is read again, and the wall opens on that answer only
//      (200 with no access from vi_access: the wall stays shut)
//   E  202, 403 trial_used, 403 other_account, 409, 422: each shows its plain message and grants nothing
//   F  503 then Check again: the purchase is verified again from this tab and the wall opens
//   G  getDetails fails or returns nothing: no price, buttons disabled, a neutral message, no web price or link
//   H  web mode: the Digital Goods API is never asked, the web prices and Stripe links are unchanged
// Run: node tests/test_play_buy.js
const vi = require('./lib/vi');
const crypto = require('crypto');
const { chromium } = require('playwright');
const APP = process.env.VI_APP || vi.FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const UID = '3F2A9C1E-0B7D-4E5A-9C11-AB12CD34EF56';
const TAG = crypto.createHash('sha256').update(UID.toLowerCase()).digest('hex');
const BAD = /buy\.stripe\.com|billing\.stripe\.com|website|stripe|checkout|founding member/i;

// eight products, one base plan each (owner, 12 Dec 2026); test prices that are not ours, so a web price can never pass for Google's
const PRICE = { vaulter_month: '4.49', vaulter_year: '44.99', pioneer_month: '6.49', pioneer_year: '54.99' };
const ITEMS = {};
for (const k of Object.keys(PRICE)) for (const tr of ['', '_trial'])
  ITEMS[k + tr] = { itemId: k + tr, title: k, price: { currency: 'GBP', value: PRICE[k] }, subscriptionPeriod: /_month/.test(k) ? 'P1M' : 'P1Y', freeTrialPeriod: tr ? 'P30D' : '' };
const PLAIN = ['pioneer_month', 'pioneer_year', 'vaulter_month', 'vaulter_year'], TRIALS = PLAIN.map((k) => k + '_trial');
const withTrial = (period) => { const o = Object.assign({}, ITEMS); TRIALS.forEach((k) => { o[k] = Object.assign({}, ITEMS[k], { freeTrialPeriod: period }); }); return o; };
const lastIds = 'JSON.stringify(window.__dg.ids[window.__dg.ids.length - 1].slice().sort())';

const seed = (o) => {
  localStorage.setItem('vi-theme', o.theme || 'dark'); localStorage.setItem('vi_declined_demo', 'true'); localStorage.setItem('vi_tour_done', '1'); localStorage.setItem('vi_tester_note', '1');
  localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 })); localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: 't@t.com', goal: '2', logins: 3 })); localStorage.setItem('vi_last_email', 't@t.com');
  // the Play side, stubbed before the app loads
  window.__dg = { methods: [], ids: [], mode: o.dg || 'ok', items: o.items };
  window.__pr = { made: [], completed: [] };
  if (o.dg !== 'absent') window.getDigitalGoodsService = async (m) => {
    window.__dg.methods.push(m);
    return { getDetails: async (ids) => {
      window.__dg.ids.push(ids.slice());
      if (window.__dg.mode === 'throw') throw new Error('billing unavailable');
      if (window.__dg.mode === 'empty') return [];
      return ids.map((i) => window.__dg.items[i]).filter(Boolean);
    } };
  };
  window.PaymentRequest = function (methods, details) { window.__pr.made.push({ methods: JSON.parse(JSON.stringify(methods)), details: details }); };
  window.PaymentRequest.prototype.show = function () { return Promise.resolve({ details: { purchaseToken: 'tok-123' }, complete: function (r) { window.__pr.completed.push(r); return Promise.resolve(); } }); };
  window.__opened = []; window.open = (u) => { window.__opened.push(String(u)); return null; };
};

(async () => {
  const b = await chromium.launch(); const errs = [];
  // verify: the answer play-verify gives (status, body); calls are recorded in node
  const open = async (o) => {
    vi.planStub(o.web ? 'off' : null);
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
    await ctx.route(/supabase-js|supabase\.co|googleapis|gstatic|cloudflare|jsdelivr|unpkg|stripe\.com/, (r) => r.abort());
    const calls = [];
    await ctx.route(/\/functions\/v1\/play-verify/, async (r) => {
      const q = r.request(); calls.push({ auth: q.headers()['authorization'] || '', body: q.postData() || '' });
      const vs = o.verify || [[503, { error: "not_configured" }]], v = vs[Math.min(calls.length, vs.length) - 1];
      await r.fulfill({ status: v[0], contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(v[1]) });
    });
    const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(seed, Object.assign({ items: ITEMS }, o));
    try { await p.goto(APP + (o.web ? '' : '?src=twa')); } catch (e) { if (!/interrupted|ERR_ABORTED/.test(e.message)) throw e; }
    await p.waitForTimeout(1500);
    // the server, stood in for: the profile and free-access reads say no plan, vi_trial_eligible and vi_access answer as the case says
    await p.evaluate((a) => {
      window.__elig = a.elig; window.__access = a.access || null; window.__rpcs = [];
      window._viPlanUid = function () { return a.uid; };
      window._freshAccessToken = async function () { return 'user-jwt'; };
      window._viProfileRead = async function () { return { none: true }; };
      window._viFreeRead = async function () { return { free: false }; };
      window._viQrTrialClaim = async function () { return null; };
      window._rpc = async function (fn) {
        window.__rpcs.push(fn);
        if (fn === 'vi_trial_eligible') return a.eligErr ? { error: { message: 'no' } } : { data: window.__elig };
        if (fn === 'vi_access') return { data: window.__access ? [window.__access] : [] };
        return { error: { message: 'unknown' } };
      };
    }, { elig: !!o.elig, eligErr: !!o.eligErr, access: o.access, uid: UID });
    if (!o.web) {
      await p.evaluate(async () => { await viPlanCheck(); await viPlayReload(); });
      await p.waitForTimeout(300);
    }
    p.calls = calls; p.ctx = ctx; return p;
  };
  const wall = (p) => p.evaluate(() => {
    const cards = [].map.call(document.querySelectorAll('#plan-wall .wall-plans .wall-plan[data-tier-card]'), (c) => {
      const btn = c.querySelector('[data-plan]'), price = c.querySelector('[data-wall-price]'), line = c.querySelector('[data-plan-line]');
      return { tier: c.getAttribute('data-tier-card'), shown: c.getClientRects().length > 0, price: price ? price.innerText.trim() : '', line: line && line.style.display !== 'none' ? line.innerText.trim() : '',
        plan: btn && btn.getAttribute('data-plan'), disabled: !!(btn && btn.disabled), cta: btn ? btn.innerText.trim() : '' };
    });
    return { cards, lead: (document.getElementById('wall-lead') || {}).innerText || '', status: (document.getElementById('wall-status') || {}).innerText || '',
      text: (document.getElementById('plan-wall') || {}).innerText || '', up: !!(document.getElementById('plan-wall') && document.getElementById('plan-wall').getClientRects().length) };
  });
  const card = (w, t) => w.cards.find((c) => c.tier === t) || {};
  const choose = async (p, tier) => { await p.evaluate((t) => viWallChoose(document.querySelector('#plan-wall .wall-plan[data-tier-card="' + t + '"] [data-plan]').getAttribute('data-plan')), tier); await p.waitForTimeout(600); };

  // ── A  prices from getDetails ──
  let p = await open({});
  let w = await wall(p);
  ok(await p.evaluate(() => window.__dg.methods.every((m) => m === 'https://play.google.com/billing') && window.__dg.methods.length > 0), 'A the Digital Goods service is https://play.google.com/billing');
  ok(await p.evaluate(lastIds) === JSON.stringify(PLAIN), 'A not eligible: getDetails asks for the four plain products only');
  ok(/44\.99/.test(card(w, 'vaulter').price) && /54\.99/.test(card(w, 'pioneer').price), 'A yearly cards show Google\'s prices (£44.99, £54.99): ' + card(w, 'vaulter').price + ' / ' + card(w, 'pioneer').price);
  ok(!/39\.99|49\.99|59\.99/.test(card(w, 'vaulter').price + card(w, 'pioneer').price), 'A no web price on the Android cards');
  ok(!card(w, 'vaulter').disabled && !card(w, 'pioneer').disabled, 'A the yearly buttons are live');
  ok(!card(w, 'founder').shown, 'A no Founding Member card on Android');
  await p.evaluate(() => viWallBilling('month')); w = await wall(p);
  ok(/4\.49/.test(card(w, 'vaulter').price) && /6\.49/.test(card(w, 'pioneer').price) && !card(w, 'vaulter').disabled && !card(w, 'pioneer').disabled, 'A monthly cards show the monthly products\' prices (£4.49, £6.49) and are live: ' + card(w, 'vaulter').price + ' / ' + card(w, 'pioneer').price);
  await choose(p, 'vaulter');
  ok(await p.evaluate(() => window.__pr.made.length === 1 && window.__pr.made[0].methods[0].data.sku === 'vaulter_month'), 'A the monthly Vaulter card buys vaulter_month');
  await p.ctx.close();
  // the period check stays (owner, 12 Dec 2026): a product whose Google period is not the card's is never sold on that card
  p = await open({ items: Object.assign({}, ITEMS, { vaulter_month: Object.assign({}, ITEMS.vaulter_month, { subscriptionPeriod: 'P1Y' }) }) });
  await p.evaluate(() => viWallBilling('month')); w = await wall(p);
  ok(card(w, 'vaulter').price === '' && card(w, 'vaulter').disabled && !card(w, 'pioneer').disabled, 'A a monthly card whose product Google bills yearly: no price, no button (never a yearly charge on a monthly card)');
  ok(!BAD.test(w.text), 'A no web wording on the wall');
  ok(!/beta price|first movers|after beta/i.test(w.text), 'A no word about our beta prices next to Google\'s prices');
  await p.ctx.close();

  // ── B  trial only when eligible, its length from Google ──
  p = await open({ elig: true }); w = await wall(p);
  ok(await p.evaluate(lastIds) === JSON.stringify(TRIALS), 'B eligible: getDetails asks for the four trial products only');
  ok(/Free for 30 days/.test(card(w, 'vaulter').line) && /30 days free/i.test(card(w, 'vaulter').cta), 'B eligible: the card says free for 30 days (from P30D): ' + card(w, 'vaulter').line + ' | ' + card(w, 'vaulter').cta);
  ok(await p.evaluate(() => VI_PLAY_TRIAL_OFFER === true), 'B eligible with a free-trial period: VI_PLAY_TRIAL_OFFER is true');
  await choose(p, 'vaulter');
  ok(await p.evaluate(() => window.__pr.made.length === 1 && window.__pr.made[0].methods[0].data.sku === 'vaulter_year_trial'), 'B eligible: the yearly Vaulter card buys vaulter_year_trial');
  await p.ctx.close();
  p = await open({ elig: true, items: withTrial('P14D') }); w = await wall(p);
  ok(/Free for 14 days/.test(card(w, 'vaulter').line), 'B the trial length is read from Google, not hard-coded (P14D -> 14 days)');
  await p.ctx.close();
  p = await open({ elig: true, items: withTrial('') }); w = await wall(p);
  ok(await p.evaluate(() => VI_PLAY_TRIAL_OFFER === false) && !/free for/i.test(w.text), 'B eligible but no free-trial period from Google: no trial wording, VI_PLAY_TRIAL_OFFER false');
  await p.ctx.close();
  for (const c of [{ elig: false }, { eligErr: true }]) {
    p = await open(c); w = await wall(p);
    ok(await p.evaluate(() => VI_PLAY_TRIAL_OFFER === false) && !/free for|days free/i.test(w.text), 'B ' + (c.eligErr ? 'eligibility unanswered' : 'not eligible') + ': plain products, no trial wording, VI_PLAY_TRIAL_OFFER false');
    await p.ctx.close();
  }

  // ── C + D  the tag, verify 200, the wall opens on vi_access only ──
  p = await open({ verify: [[200, { result: 'applied', access: { has_access: true } }]] });
  ok((await wall(p)).up, 'D before: the wall is up');
  await p.evaluate(() => { window.__access = { has_access: true, tier: 'vaulter', billing: 'year', source: 'play', state: 'active', until: null, pro_kept: false }; });
  await choose(p, 'vaulter');
  const pr = await p.evaluate(() => window.__pr);
  ok(pr.made.length === 1 && pr.made[0].methods[0].supportedMethods === 'https://play.google.com/billing', 'C the Payment Request method is https://play.google.com/billing');
  ok(pr.made[0] && pr.made[0].methods[0].data.sku === 'vaulter_year', 'C the sku is the Play product id (vaulter_year)');
  ok(pr.made[0] && pr.made[0].methods[0].data.obfuscatedAccountId === TAG, 'C obfuscatedAccountId is the SHA-256 tag of the lower-case user id');
  ok(p.calls.length === 1 && p.calls[0].auth === 'Bearer user-jwt' && JSON.parse(p.calls[0].body).purchaseToken === 'tok-123', 'D the token goes to play-verify with the user\'s sign-in');
  ok(await p.evaluate(() => window.__rpcs.indexOf('vi_access') >= 0), 'D vi_access is read after the purchase');
  w = await wall(p);
  ok(await p.evaluate(() => _viPlanState === 'on') && !w.up, 'D the wall opens on the server\'s answer');
  ok(await p.evaluate(() => localStorage.getItem('vi_pioneer') === 'true' && localStorage.getItem('vi_tier') === 'vaulter' && localStorage.getItem('vi_billing') === 'year'), 'D the mirror follows vi_access');
  ok(pr.completed[0] === 'success', 'D the payment sheet is completed with success');
  await p.ctx.close();
  p = await open({ verify: [[200, { result: 'applied', access: { has_access: true } }]] });
  await choose(p, 'pioneer');
  ok(await p.evaluate(() => _viPlanState !== 'on' && localStorage.getItem('vi_pioneer') !== 'true'), 'D 200 but vi_access says no access: the wall stays shut (the play-verify body is not a key)');
  await p.ctx.close();

  // ── E  each answer, its message, nothing granted ──
  const cases = [
    [202, { pending: true }, /payment is pending/i, 'unknown'],
    [403, { error: 'trial_used' }, /already had a free trial/i, 'fail'],
    [403, { error: 'other_account' }, /different Vault-It account/i, 'fail'],
    [409, { error: 'other_account' }, /already linked to another Vault-It account/i, 'fail'],
    [403, { error: 'no_account_tag' }, /cannot be used/i, 'fail'],
    [422, { error: 'test_purchase' }, /cannot be used/i, 'fail'],
  ];
  for (const [st, body, re, done] of cases) {
    p = await open({ verify: [[st, body]], elig: body.error === 'trial_used' });
    await p.evaluate(() => { window.__rpcs = []; window.__access = { has_access: true, tier: 'pioneer', billing: 'year', source: 'play', state: 'active' }; });   // even if asked, the client must not have opened on its own
    await choose(p, 'pioneer');
    w = await wall(p);
    const tag = 'E ' + st + ' ' + (body.error || 'pending');
    ok(re.test(w.status), tag + ': says ' + JSON.stringify(w.status.slice(0, 140)));
    ok(!BAD.test(w.status) && !/error|failed|fraud|denied/i.test(w.status), tag + ': plain and calm, no web wording');
    ok(await p.evaluate(() => _viPlanState !== 'on' && localStorage.getItem('vi_pioneer') !== 'true' && !localStorage.getItem('vi_tier')), tag + ': nothing granted');
    ok((await p.evaluate(() => window.__pr.completed))[0] === done, tag + ': sheet completed with ' + done);
    ok(await p.evaluate(() => window.__rpcs.indexOf('vi_access') < 0), tag + ': vi_access is not read as a key');
    if (body.error === 'trial_used') ok(await p.evaluate(() => VI_PLAY_TRIAL_OFFER === false && JSON.stringify(window.__dg.ids[window.__dg.ids.length - 1].slice().sort()) === JSON.stringify(['pioneer_month', 'pioneer_year', 'vaulter_month', 'vaulter_year'])), tag + ': the cards go back to the plain products');
    await p.ctx.close();
  }

  // ── F  503, then Check again verifies the same purchase ──
  p = await open({ verify: [[503, { error: 'not_configured' }], [200, { result: 'applied' }]] });
  await choose(p, 'vaulter');
  w = await wall(p);
  ok(/could not confirm/i.test(w.status) && await p.evaluate(() => _viPlanState !== 'on'), 'F 503: says it could not confirm yet, nothing granted');
  ok(await p.evaluate(() => sessionStorage.getItem('vi_play_token') === 'tok-123' && !localStorage.getItem('vi_play_token')), 'F the unconfirmed token is kept for this tab only');
  await p.evaluate(() => { window.__access = { has_access: true, tier: 'vaulter', billing: 'year', source: 'play', state: 'active' }; });
  await p.evaluate(() => viWallCheck(document.getElementById('wall-check'))); await p.waitForTimeout(500);
  ok(p.calls.length === 2 && JSON.parse(p.calls[1].body).purchaseToken === 'tok-123', 'F Check again sends the same token to play-verify');
  ok(await p.evaluate(() => _viPlanState === 'on' && !sessionStorage.getItem('vi_play_token')), 'F then the wall opens on vi_access and the token is dropped');
  await p.ctx.close();

  // ── G  getDetails fails or returns nothing ──
  for (const dg of ['throw', 'empty', 'absent']) {
    p = await open({ dg }); w = await wall(p);
    const tag = 'G getDetails ' + dg;
    ok(['vaulter', 'pioneer'].every((t) => card(w, t).price === '' && card(w, t).disabled), tag + ': no price, buttons disabled');
    ok(!/£/.test(w.cards.map((c) => c.shown ? c.price + c.line : '').join('')), tag + ': no price anywhere on the cards');
    ok(/Plans cannot be shown right now/.test(w.lead), tag + ': a neutral message: ' + JSON.stringify(w.lead));
    ok(!BAD.test(w.text), tag + ': no web wording');
    await p.evaluate(() => showUpgrade('vaulter_year')); await p.waitForTimeout(300);
    ok(await p.evaluate(() => window.__opened.length === 0 && window.__pr.made.length === 0 && ![].some.call(document.querySelectorAll('a[href]'), (a) => /stripe\.com/.test(a.getAttribute('href')))), tag + ': no link, no purchase, no Stripe address');
    await p.ctx.close();
  }

  // ── H  web mode unchanged ──
  p = await open({ web: true });
  const webp = await p.evaluate(() => ({ asked: window.__dg.methods.length, price: document.querySelector('#plan-wall .wall-plan[data-tier-card="vaulter"] [data-wall-price]').innerHTML, want: viPriceHtml('vaulter_year'), surface: viBillingSurface(), founder: document.querySelector('#plan-wall .wall-plan[data-tier-card="founder"]').getClientRects().length > 0, trialFlag: VI_PLAY_TRIAL_OFFER }));
  ok(webp.surface === 'web' && webp.asked === 0, 'H web: the Digital Goods API is never asked');
  ok(webp.price === webp.want && /£/.test(webp.price), 'H web: the card price is our own price list');
  ok(webp.founder && webp.trialFlag === false, 'H web: the Lifetime card still shows; the Play trial flag stays off');
  await p.evaluate(() => showUpgrade('vaulter_year')); await p.waitForTimeout(400);
  ok(await p.evaluate(() => window.__pr.made.length === 0 && window.__opened.length === 1 && /stripe\.com/.test(window.__opened[0])), 'H web: a plan button still opens the Stripe link, no Payment Request');
  await p.ctx.close();

  const real = errs.filter((e) => !/supabase|fetch|network|Failed to load|ERR_/i.test(e));
  ok(real.length === 0, 'no page errors: ' + real.slice(0, 3).join(' | '));
  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL OK');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
