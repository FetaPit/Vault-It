// Google Play policy: once the Android app sells through Play Billing it must not lead people to another way to pay, by link or by wording.
// Android mode (owner, 11 Dec 2026): Founding Member is web only; a web subscriber in the Android app sees "active" with no link and no word on where to
// manage it; nothing names the website. The app is in Android mode when opened with ?src=twa (the Trusted Web Activity start URL) or from
// android-app://co.vaultit.app, remembered for this tab in sessionStorage only (a TWA shares Chrome's storage, so localStorage would leak into browser tabs).
//   1  the detector: ?src=twa and the android-app referrer say 'play'; a normal load says 'web'; the flag is in sessionStorage, never localStorage; a new tab is 'web'
//   2  an account with no plan (the card wall), Android mode: no Stripe link or website wording anywhere on the wall, the Back Vault-It modal, Settings or Help;
//      no Founding Member offer; no plan button opens a checkout (window.open stays unused); with no Google Play billing in the browser the wall says "Plans cannot be shown right now. Please try again later." (test_play_buy covers the buy button)
//   3  a web subscriber, Android mode: Settings says the plan is active, no Manage plan link, no Stripe or email-to-cancel line; a plan button opens nothing
//   4  web mode: still the Stripe links, Manage plan and the Lifetime licence (the old tests prove the rest)
// "vault-it.co" in an e-mail address (hello@vault-it.co) is an address, not a link to the website, so it is allowed.
// Run: node tests/test_android_no_web_links.js
const vi = require('./lib/vi');
const { chromium } = require('playwright');
const APP = process.env.VI_APP || vi.FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const BADH = /buy\.stripe\.com|billing\.stripe\.com|(^|[^@\w.-])(app\.|www\.)?vault-it\.co|website|stripe|checkout|lifetime licen|founding member/i;
const BAD = /buy\.stripe\.com|billing\.stripe\.com|(^|[^@\w.-])(app\.|www\.)?vault-it\.co|website|web site|stripe|checkout|founding member/i;
const seed = (o) => {
  localStorage.setItem('vi-theme', o.theme || 'dark'); localStorage.setItem('vi_declined_demo', 'true'); localStorage.setItem('vi_tour_done', '1'); localStorage.setItem('vi_tester_note', '1');
  localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 })); localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: 't@t.com', goal: '2', logins: 3 })); localStorage.setItem('vi_last_email', 't@t.com');
  if (o.paid) { localStorage.setItem('vi_pioneer', 'true'); localStorage.setItem('vi_plan', 'monthly'); }
};
(async () => {
  const b = await chromium.launch(); const errs = [];
  const open = async (o) => {
    vi.planStub(o.paid ? 'on' : 'off');
    const ctx = await b.newContext({ viewport: { width: o.w || 390, height: 844 } });
    await ctx.route(/supabase-js|supabase\.co|googleapis|gstatic|cloudflare|jsdelivr|unpkg|stripe\.com/, (r) => r.abort());
    const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(seed, o); await p.addInitScript(() => { window.__opened = []; window.open = (u) => { window.__opened.push(String(u)); return null; }; });
    if (o.referer) await p.addInitScript((r) => { Object.defineProperty(document, 'referrer', { get: () => r }); }, o.referer);   // a TWA's referrer is android-app://<package>, which a page-to-page navigation here cannot carry
    try { await p.goto(APP + (o.q || '')); } catch (e) { if (!/interrupted|ERR_ABORTED/.test(e.message)) throw e; }
    await p.waitForTimeout(1800); p.ctx = ctx; return p;
  };
  // what a person can read and reach inside the named containers: visible text, every link, every field placeholder, every inline click handler
  const scan = (p, ids) => p.evaluate((ids) => {
    const out = []; const roots = ids.map((i) => document.getElementById(i)).filter(Boolean);
    roots.forEach((r) => {
      out.push(['text:' + r.id, r.innerText || '']);
      [].forEach.call(r.querySelectorAll('a[href],[data-href],[data-url]'), (a) => out.push(['href:' + r.id, (a.getAttribute('href') || '') + (a.getAttribute('data-href') || '') + (a.getAttribute('data-url') || '')]));
      [].forEach.call(r.querySelectorAll('input[placeholder],textarea[placeholder]'), (a) => { if (a.getClientRects().length) out.push(['placeholder:' + r.id, a.getAttribute('placeholder')]); });
    });
    [].forEach.call(document.querySelectorAll('a[href]'), (a) => out.push(['anyhref', a.getAttribute('href') || '']));
    return out;
  }, ids);
  const bad = (rows) => rows.filter(([k, v]) => (k === 'anyhref' ? /buy\.stripe\.com|billing\.stripe\.com|^https?:\/\/(app\.|www\.)?vault-it\.co/i.test(v) : BAD.test(v)));
  const show = (rows) => JSON.stringify(rows.map(([k, v]) => k + ' ' + (BAD.exec(v) ? v.slice(Math.max(0, BAD.exec(v).index - 30), BAD.exec(v).index + 50) : v.slice(0, 80)))).slice(0, 500);

  // ── 1  the detector ──
  let p = await open({ q: '?src=twa' });
  ok(await p.evaluate(() => typeof viBillingSurface === 'function' && viBillingSurface() === 'play'), '1 ?src=twa is the Play surface');
  ok(await p.evaluate(() => sessionStorage.getItem('vi_billing_surface') === 'play'), '1 it is kept in sessionStorage');
  ok(await p.evaluate(() => { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/billing_surface|twa|play/i.test(k) || localStorage.getItem(k) === 'play') return false; } return true; }), '1 nothing about it is kept in localStorage');
  await p.goto(APP.split('?')[0]); await p.waitForTimeout(1200);
  ok(await p.evaluate(() => viBillingSurface() === 'play'), '1 a reload in the same tab, with the address cleaned, stays Play');
  await p.ctx.close();
  p = await open({ q: '', referer: 'android-app://co.vaultit.app/' });
  ok(await p.evaluate(() => typeof viBillingSurface === 'function' && viBillingSurface() === 'play'), '1 the android-app://co.vaultit.app referrer is the Play surface');
  await p.ctx.close();
  p = await open({ q: '', referer: 'android-app://com.other.app/' });
  ok(await p.evaluate(() => typeof viBillingSurface === 'function' && viBillingSurface() === 'web'), '1 another app\'s referrer is the web');
  await p.ctx.close();
  p = await open({});
  ok(await p.evaluate(() => typeof viBillingSurface === 'function' && viBillingSurface() === 'web' && !document.documentElement.classList.contains('vi-play') && sessionStorage.getItem('vi_billing_surface') === null), '1 a normal load is the web and writes nothing');
  await p.ctx.close();

  // ── 2  no plan, Android mode ──
  for (const w of [390, 1100]) {
    p = await open({ q: '?src=twa', w });
    const T = w + ': ';
    ok(await p.evaluate(() => getComputedStyle(document.getElementById('plan-wall')).display !== 'none'), T + '2 the card wall shows for an account with no plan');
    await p.evaluate(() => { try { viShowCampaign(); } catch (e) {} try { showSettings(); } catch (e) {} });
    await p.waitForTimeout(500);
    let rows = await scan(p, ['plan-wall', 'vi-campaign-modal', 'settings-modal']);
    ok(bad(rows).length === 0, T + '2 no Stripe link, website or checkout wording on the wall, the plans modal or Settings ' + show(bad(rows)));
    ok(await p.evaluate(() => !document.querySelector('#plan-wall [data-tier-card="founder"]') || getComputedStyle(document.querySelector('#plan-wall [data-tier-card="founder"]')).display === 'none'), T + '2 no Lifetime or Founding offer on the wall');
    ok(await p.evaluate(() => !document.querySelector('#vi-campaign-modal [data-tier-card="founder"]') || getComputedStyle(document.querySelector('#vi-campaign-modal [data-tier-card="founder"]')).display === 'none'), T + '2 nor in the plans modal');
    ok((await p.evaluate(() => document.getElementById('plan-wall').innerText)).split('Plans cannot be shown right now. Please try again later.').length === 2, T + '2 the wall says "Plans cannot be shown right now" (no Play billing here) once');
    await p.evaluate(() => { [].forEach.call(document.querySelectorAll('[data-plan]'), (b) => { try { b.click(); } catch (e) {} }); try { showUpgrade('monthly'); showUpgrade('founder'); viWallChoose('vaulter_year'); viCampChoose('pioneer_year'); } catch (e) {} });
    ok((await p.evaluate(() => window.__opened)).length === 0, T + '2 no plan button opens a window');
    // no Google free trial at launch: the welcome questions do not promise 30 days free in the Android app
    ok(await p.evaluate(() => { const h = document.querySelector('#welcome-overlay .wz-offer'); return !h || getComputedStyle(h).display === 'none'; }), T + '2 the welcome headline does not promise 30 days free');
    // the privacy notice and the beta terms (owner, 11 Dec 2026): Android names Stripe for web payments and Google Play for the app, with no billing.stripe.com and no website address
    const legal = await p.evaluate(() => { const out = {}; [['privacy', showPrivacy], ['terms', showTerms]].forEach(([k, f]) => { f(); const m = document.getElementById('legal-modal'); out[k] = { text: m.textContent, hrefs: [].map.call(m.querySelectorAll('a[href]'), (a) => a.getAttribute('href')) }; m.remove(); }); return out; });
    for (const k of ['privacy', 'terms']) {
      const L = legal[k];
      ok(!/billing\.stripe\.com|buy\.stripe\.com/i.test(L.text) && L.hrefs.every((h) => !/stripe\.com|^https?:\/\/(app\.|www\.)?vault-it\.co/i.test(h)), T + '2 the ' + k + ' has no Stripe address or website link');
      ok(!/(^|[^@\w.-])(app\.|www\.)?vault-it\.co/i.test(L.text), T + '2 the ' + k + ' gives no website address');
      ok(/Google Play/.test(L.text) && (k === 'terms' || /Stripe/.test(L.text)), T + '2 the ' + k + ' names Google Play' + (k === 'privacy' ? ' beside Stripe for web payments' : ''));
    }
    // terms section 6 in Android mode (owner, 11 Dec 2026): Vaulter and Pioneer through Google Play, billing and refunds through Google Play, none of the web offers
    const s6 = legal.terms.text.slice(legal.terms.text.indexOf('6. Paid plans'), legal.terms.text.indexOf('7. Availability'));
    ok(s6.length > 200 && /Vaulter or Pioneer, each monthly or yearly, bought through Google Play/.test(s6) && /subscriptions page in Google Play, under Google Play.s terms/.test(s6), T + '2 terms s.6 names Vaulter and Pioneer through Google Play and Google Play billing');
    ok(!/Lifetime|30 days|free trial|QR|Stripe|checkout|first movers|emailing|website/i.test(legal.terms.text), T + '2 the terms have no Lifetime licence, free days, Stripe, checkout or cancel-by-email line');
    ok(/hello@vault-it\.co/.test(s6) && /Your legal rights as a consumer/.test(s6), T + '2 terms s.6 keeps the support address as plain text and the consumer-rights line');
    // the Play trial sentence (owner, 11 Dec 2026): off by default, so s.6 is as approved; on, one sentence with no length and no website
    const TRIAL = 'First-time members may be offered a free trial through Google Play; it becomes a paid plan unless you cancel before it ends.';
    ok(s6.indexOf('Pioneer, each monthly or yearly, bought through Google Play. Pioneer includes') > -1 && s6.indexOf('free trial') === -1 && await p.evaluate(() => window.VI_PLAY_TRIAL_OFFER === false), T + '2 flag off (the default): s.6 is as approved, no free trial');
    const on = await p.evaluate(() => { window.VI_PLAY_TRIAL_OFFER = true; showTerms(); const m = document.getElementById('legal-modal'), t = m.textContent; const h = [].map.call(m.querySelectorAll('a[href]'), (a) => a.getAttribute('href')); m.remove(); window.VI_PLAY_TRIAL_OFFER = false; return { t, h }; });
    const s6on = on.t.slice(on.t.indexOf('6. Paid plans'), on.t.indexOf('7. Availability'));
    ok(s6on.indexOf('bought through Google Play. ' + TRIAL + ' Pioneer includes') > -1, T + '2 flag on: the trial sentence follows "bought through Google Play."');
    ok(!/\d+[- ]?(day|week|month)s?\b.*free|free.*\d+[- ]?(day|week|month)/i.test(s6on) && !/website|stripe|checkout/i.test(on.t) && on.h.every((h) => !/stripe|vault-it\.co/i.test(h)), T + '2 flag on: no trial length, no website, no Stripe');
    // the old plans modal, Pete's note and Help (the answers to a plans question too)
    await p.evaluate(() => { try { showPaywall('assets'); } catch (e) {} try { document.getElementById('tester-welcome').classList.remove('hidden'); } catch (e) {} try { openHelp('faq'); } catch (e) {} });
    await p.waitForTimeout(500);
    rows = await scan(p, ['paywall-modal', 'tester-welcome', 'vi-help']);
    ok(bad(rows).length === 0, T + '2 the plans modal, Pete\'s note and Help have no Stripe, website or checkout wording ' + show(bad(rows)));
    const helpTxt = await p.evaluate(() => { const el = document.getElementById('vi-help'); return el ? el.textContent : ''; });
    ok(helpTxt.length > 200 && !BADH.test(helpTxt.replace(/hello@vault-it\.co/g, '')), T + '2 every Help answer, hidden or shown, is free of them (' + helpTxt.length + ' characters)');
    await p.evaluate(() => { try { document.getElementById('vh-view-ask'); setView('ask'); } catch (e) {} });
    await p.ctx.close();
  }
  // ── 3  a web subscriber in the Android app ──
  for (const theme of ['dark', 'light']) {
    p = await open({ q: '?src=twa', paid: true, theme, w: 390 });
    await p.addStyleTag({ content: '#welcome-overlay,#login-overlay,#sync-banner,#trial-banner{display:none!important}' });
    await p.evaluate(() => showSettings()); await p.waitForTimeout(500);
    const rows = await scan(p, ['settings-modal']);
    ok(bad(rows).length === 0, theme + ': 3 Settings has no Stripe, website or manage wording ' + show(bad(rows)));
    const s = await p.evaluate(() => { const m = document.getElementById('set-manage-plan'), a = document.getElementById('set-pioneer-active'); const sh = (e) => !!e && getComputedStyle(e).display !== 'none' && e.getClientRects().length > 0;
      return { manage: sh(m), manageHref: m ? m.getAttribute('href') : null, active: sh(a), activeText: a ? a.innerText : '', can: viCanManagePlan(), txt: document.getElementById('settings-modal').innerText }; });
    ok(s.active && /plan|active|You are on/i.test(s.activeText), theme + ': 3 the plan shows as active (' + s.activeText.trim() + ')');
    ok(!s.manage && !s.can && !s.manageHref, theme + ': 3 no Manage plan link');
    ok(!/manage|cancel|change or cancel/i.test(s.txt.replace(/Manage your data/ig, '')), theme + ': 3 nothing says where to manage or cancel the plan');
    await p.ctx.close();
  }
  // ── 4  the web is unchanged ──
  p = await open({ w: 1100 });
  const wl = await p.evaluate(() => { showPrivacy(); const a = document.getElementById('legal-modal').textContent; document.getElementById('legal-modal').remove(); showTerms(); const b = document.getElementById('legal-modal').textContent; return a + ' ' + b; });
  ok(/billing\.stripe\.com/.test(wl) && /vault-it\.co/.test(wl) && !/Google Play/.test(wl), '4 web: the privacy notice and terms are exactly as before (Stripe portal address, no Google Play)');
  ok(/or a Lifetime licence \(one payment\)\./.test(wl) && /payment is taken by Stripe\. Vaulter and Pioneer start with 30 days free: your card is taken at checkout and first charged on day 31/.test(wl) && /You can cancel at any time online: Settings, Your plan, Manage plan/.test(wl) && /Or email hello@vault-it\.co\./.test(wl), '4 web: terms section 6 says cancel online (self-serve cancel, 6 Dec 2026), email as fallback');
  await p.ctx.close();
  p = await open({ paid: true, w: 1100 });
  await p.evaluate(() => showSettings()); await p.waitForTimeout(500);
  ok(await p.evaluate(() => { const m = document.getElementById('set-manage-plan'); return !!m && getComputedStyle(m).display !== 'none' && /billing\.stripe\.com/.test(m.getAttribute('href')); }), '4 web: Manage plan still goes to Stripe');
  await p.ctx.close();
  p = await open({ w: 1100 });
  ok(await p.evaluate(() => { const f = document.querySelector('#plan-wall [data-tier-card="founder"]'); return !!f && getComputedStyle(f).display !== 'none' && /buy\.stripe\.com/.test(viPlanLink('founder')); }), '4 web: the Lifetime licence and its Stripe link are still offered');
  await p.ctx.close();
  p = await open({ w: 390 });
  ok(await p.evaluate(() => { const h = document.querySelector('#welcome-overlay .wz-offer'); return !!h && getComputedStyle(h).display !== 'none' && /30 days/.test(h.textContent); }), '4 web: the welcome still says 30 days free');
  await p.ctx.close();
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(fails ? 'FAILURES ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
