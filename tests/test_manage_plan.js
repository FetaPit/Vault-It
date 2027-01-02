// "Manage plan" link to the Stripe customer portal (queue: Plan cards follow-up 1; owner, 25 Nov 2026: the portal is made, "add a Manage plan
// link in the app ... opens that URL in a new tab with rel=noopener ... for signed-in users on a paid or trial plan ... keep the hello@vault-it.co
// fallback line"). The app has one flag for a paid or a Stripe-trial plan (viPaid), so "paid or trial" is that flag plus a signed-in account.
//   1  signed in and on a plan: Settings, Your plan, shows "Manage plan" with the exact portal URL, target _blank and rel noopener; it opens the
//      portal in a new tab that cannot reach back (window.opener is null); the app itself makes no request to billing.stripe.com (a link, not a fetch)
//   2  not on a plan, signed out, or on the sample: no Manage plan link
//   3  the hello@vault-it.co fallback stays (mailto, data-manage-sub), the old "no self-service page" line is gone, no em dash in the plan area
//   4  an account already on a plan that taps a plan button is pointed at Manage plan and still given the e-mail
//   5  the privacy notice names billing.stripe.com and says what the link does; "Not regulated by the FCA. Not financial advice." stays on screen
//   6  Night and Daylight, 390 and 1100: the link is on screen, big enough to tap, and nothing scrolls sideways
// Run: node tests/test_manage_plan.js
require('./lib/vi');   // serves file:// app URLs over http (tests/lib/vi.js); every context answers the plan check with "on"
const { chromium } = require('playwright');
const APP = process.env.VI_APP || 'file:///home/user/Vault-It/index.html';
const PORTAL = 'https://billing.stripe.com/p/login/4gM9AN3D0gvv5yR7SS2VG00';
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const seed = (o) => {
  localStorage.setItem('vi-theme', o.theme || 'dark'); localStorage.setItem('vi_declined_demo', 'true'); localStorage.setItem('vi_tour_done', '1'); localStorage.setItem('vi_tester_note', '1');
  if (o.signedIn !== false) {
    const email = o.sample ? 'demo@vault-it.app' : 't@t.com';
    localStorage.setItem('vi_session', JSON.stringify({ email, expiry: Date.now() + 1e10 })); localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email, logins: 3 })); localStorage.setItem('vi_last_email', email);
  }
  if (o.sample) localStorage.setItem('vi_demo_mode', 'true');
  if (o.paid) { localStorage.setItem('vi_pioneer', 'true'); localStorage.setItem('vi_plan', 'monthly'); }
};
(async () => {
  const b = await chromium.launch(); const errs = [];
  const open = async (o) => {
    const w = o.w || 1100, mob = w < 700;
    const ctx = await b.newContext({ viewport: { width: w, height: mob ? 844 : 900 }, isMobile: mob, hasTouch: mob });
    await ctx.route('https://billing.stripe.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>portal</title><script>document.title = "opener:" + (window.opener === null)</script>' }));
    const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(w + ': ' + e.message));
    p.stripeReqs = []; p.on('request', (r) => { if (/billing\.stripe\.com/.test(r.url())) p.stripeReqs.push(r.url()); });
    await p.addInitScript(seed, o); await p.goto(APP); await p.waitForTimeout(1500);
    await p.addStyleTag({ content: '#welcome-overlay,#login-overlay,#sync-banner,#trial-banner,#pro-offer-modal{display:none!important}' });
    await p.evaluate(() => showSettings()); await p.waitForTimeout(400);
    p.ctx = ctx; return p;
  };
  const look = (p) => p.evaluate(() => {
    const el = document.getElementById('set-manage-plan'), mail = document.querySelector('#settings-modal [data-manage-sub]');
    const shown = (e) => !!e && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden' && e.getClientRects().length > 0;
    const r = el ? el.getBoundingClientRect() : null, plan = document.getElementById('set-account');
    const fca = document.querySelector('.vi-fca'), fr = fca ? fca.getBoundingClientRect() : null;
    return { has: !!el, shown: shown(el), href: el ? el.getAttribute('href') : '', target: el ? el.getAttribute('target') : '', rel: el ? el.getAttribute('rel') : '', text: el ? el.textContent.trim() : '',
      h: r ? r.height : 0, w: r ? r.width : 0, left: r ? r.left : 0, right: r ? r.right : 0, vw: innerWidth, can: typeof viCanManagePlan === 'function' ? viCanManagePlan() : null,
      mailHref: mail ? mail.getAttribute('href') : '', mailShown: shown(mail), plan: plan ? plan.innerText : '',
      fcaText: fca ? fca.textContent.trim() : '', fcaShown: shown(fca), sideways: document.documentElement.scrollWidth > innerWidth + 1 };
  });

  // ── 0  deleting the account cancels the plan (owner, 2 Jan 2027): the dialog says so, and a refusal says nothing was deleted ──
  for (const paid of [true, false]) {
    const p = await open({ paid });
    const d = await p.evaluate(() => { closeSettings(); _supaUser = { id: 'x' }; openDeleteAccount(); const m = document.getElementById('delete-modal'); return m.textContent; });
    ok(/monthly or yearly plan you pay for on the web is cancelled straight away/.test(d) && /not refunded automatically/.test(d) && /Google Play is not cancelled by us/.test(d) && !/does not cancel your plan/.test(d), '0 the delete dialog says the plan is cancelled, with no automatic refund, and how Play differs (paid ' + paid + ')');
    const said = await p.evaluate(async () => { window._pinCall = async () => ({ error: 'billing' }); document.getElementById('del-typed').value = 'DELETE'; await confirmDeleteAccount(); return { t: document.getElementById('del-status').textContent, gone: !!window._viDeleted }; });
    ok(/could not cancel your plan, so nothing has been deleted/.test(said.t) && /hello@vault-it\.co/.test(said.t) && !said.gone, '0 a billing refusal says nothing was deleted and who to email (' + said.t + ')');
    const part = await p.evaluate(async () => { window._pinCall = async () => ({ error: 'server', cancelled: 1 }); await confirmDeleteAccount(); return document.getElementById('del-status').textContent; });
    ok(/Your plan has already been cancelled/.test(part), '0 if erasing fails after the plan was cancelled, it says so (' + part + ')');
    await p.ctx.close();
  }

  // ── 1  signed in, on a plan ──
  for (const theme of ['dark', 'light']) for (const w of [390, 1100]) {
    const tag = theme + ' ' + w + ': ';
    const p = await open({ theme, w, paid: true }); const s = await look(p);
    ok(s.has && s.shown && s.can === true, '1 ' + tag + 'Manage plan is on screen for a signed-in account on a plan (' + JSON.stringify({ has: s.has, shown: s.shown, can: s.can }) + ')');
    ok(s.href === PORTAL, '1 ' + tag + 'it goes to the Stripe portal login page, exactly (' + s.href + ')');
    ok(s.target === '_blank' && /(^|\s)noopener(\s|$)/.test(s.rel || ''), '1 ' + tag + 'it opens in a new tab with rel noopener (' + s.target + ' / ' + s.rel + ')');
    ok(s.text === 'Manage plan', '1 ' + tag + 'it reads "Manage plan" (' + s.text + ')');
    ok(s.h >= 36 && s.left >= 0 && s.right <= s.vw, '6 ' + tag + 'big enough to tap and inside the screen (' + Math.round(s.w) + 'x' + Math.round(s.h) + ')');
    ok(!s.sideways, '6 ' + tag + 'no sideways scroll');
    ok(s.fcaShown && s.fcaText === 'Not regulated by the FCA. Not financial advice.', '5 ' + tag + 'the FCA line is still on screen (' + s.fcaText + ')');
    ok(s.mailShown && /^mailto:hello@vault-it\.co/.test(s.mailHref), '3 ' + tag + 'the hello@vault-it.co fallback stays (' + s.mailHref + ')');
    ok(!/no self-service page/i.test(s.plan) && !/—/.test(s.plan), '3 ' + tag + 'the plan area no longer says there is no self-service page, and has no em dash');
    ok(/hello@vault-it\.co/.test(s.plan), '3 ' + tag + 'the plan area still names hello@vault-it.co');
    if (theme === 'dark' && w === 1100) {
      ok(p.stripeReqs.length === 0, '1 the app makes no request to billing.stripe.com (a plain link, not a fetch)');
      const [np] = await Promise.all([p.ctx.waitForEvent('page'), p.locator('#set-manage-plan').click()]);
      await np.waitForLoadState(); const title = await np.title();
      ok(np.url() === PORTAL, '1 the click opens the portal login page in a new tab (' + np.url() + ')');
      ok(title === 'opener:true', '1 that tab cannot reach back to the app: window.opener is null (' + title + ')');
      // 4  tapping a plan button on a plan
      const toast = await p.evaluate(() => { closeSettings(); window._supaUser = { id: 'u1', email: 't@t.com' }; window.__opened = []; window.open = (u) => { window.__opened.push(u); return null; }; showUpgrade('monthly'); return { t: document.getElementById('toast').textContent, n: window.__opened.length }; });
      ok(toast.n === 0 && /already on a plan/i.test(toast.t) && /Manage plan/.test(toast.t) && /hello@vault-it\.co/.test(toast.t), '4 on a plan, a plan button opens no checkout and points to Manage plan and the e-mail (' + toast.t + ')');
      // 5  privacy notice
      const legal = await p.evaluate(() => { showPrivacy(); return document.getElementById('legal-modal').innerText; });
      ok(/billing\.stripe\.com/.test(legal) && /Manage plan/.test(legal), '5 the privacy notice names billing.stripe.com and the Manage plan link');
      ok(!/—/.test(legal.replace(/\n/g, ' ').slice(legal.search(/billing\.stripe\.com/) - 400, legal.search(/billing\.stripe\.com/) + 400)), '5 no em dash in the new notice wording');
    }
    await p.ctx.close();
  }

  // ── 2  not on a plan, signed out, the sample ──
  for (const c of [['signed in, not on a plan', { paid: false }], ['signed out', { signedIn: false, paid: true }], ['the sample', { sample: true, paid: true }]]) {
    const p = await open(c[1]); const s = await look(p);
    ok(!s.shown && s.can === false, '2 ' + c[0] + ': no Manage plan link (' + JSON.stringify({ shown: s.shown, can: s.can }) + ')');
    ok(s.mailShown && /^mailto:hello@vault-it\.co/.test(s.mailHref), '3 ' + c[0] + ': the e-mail fallback is still there');
    await p.ctx.close();
  }
  ok(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
