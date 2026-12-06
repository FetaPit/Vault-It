// The line and terms next to a plan say what the Stripe link that button opens really does (QC follow-up (b), 29 Nov 2026; owner, 30 Nov 2026:
// "fix it", on the wording "charged at checkout" that testers' devices saw on two plans whose beta link carries Stripe's 30-day trial).
// While the beta is open, a device with vi_beta=false (not an alpha tester) gets each plan's testerLink. For Vaulter monthly and Pioneer yearly that is a
// no-trial link (monthly_tester, annual), so "Charged at checkout" is true. For Vaulter yearly and Pioneer monthly the beta link is the same one the alpha
// testers get, vaulter_year_beta and pioneer_month_beta, and it carries the 30-day trial (card taken now, first charge on day 31), so the card must say so.
// Only the words change: every button opens exactly the link it opened before.
// Hand-worked: VI_BETA_OPEN, vi_beta=false, vaulter_year -> testerLink 'vaulter_year_beta' === trialLink -> link aFa3cpddAa774uN5KK2VG0d (30-day trial)
//   -> line "Free for 30 days. Cancel any time."; vaulter_month -> testerLink 'monthly_tester' !== trialLink 'monthly_trial' -> aFacMZa1odjj1iB3CC2VG09
//   -> "Charged at checkout. Cancel any time."
// Run: node tests/test_plan_trial_honest.js
require('./lib/vi');
const { chromium } = require('playwright');
const APP = process.env.VI_APP || require('./lib/vi').FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
// written out by hand: the beta links and whether each carries Stripe's 30-day trial
const LINK = {
  vaulter_month: { url: 'https://buy.stripe.com/aFacMZa1odjj1iB3CC2VG09', trial: false },
  vaulter_year:  { url: 'https://buy.stripe.com/aFa3cpddAa774uN5KK2VG0d', trial: true },
  pioneer_month: { url: 'https://buy.stripe.com/8x2cMZflI3IJ0ex1uu2VG0g', trial: true },
  pioneer_year:  { url: 'https://buy.stripe.com/dRm3cp6Pccff2mFa102VG02', trial: false }
};
const seed = () => {
  localStorage.setItem('vi-theme', 'dark'); localStorage.setItem('vi_declined_demo', 'true');
  localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 }));
  localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: 't@t.com', logins: 3 }));
};
(async () => {
  const b = await chromium.launch(); const errs = [];
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(seed); await p.goto(APP); await p.waitForTimeout(1500);
  const R = await p.evaluate(() => { VI_BETA_OPEN = true; localStorage.setItem('vi_beta', 'false'); const o = {};
    ['vaulter_month', 'vaulter_year', 'pioneer_month', 'pioneer_year'].forEach(k => { o[k] = { link: viPlanLink(k), line: viPlanLine(k), terms: viPlanTerms(k) }; });
    return o; });
  for (const [k, w] of Object.entries(LINK)) {
    const r = R[k];
    ok(r.link === w.url, k + ': opens the same beta link as before (' + r.link + ')');
    if (w.trial) ok(/^Free for 30 days\. Cancel any time\.$/.test(r.line) && /Your card is taken now and first charged on day 31/.test(r.terms) && !/charged at checkout/i.test(r.line + r.terms),
      k + ': its link carries the 30-day trial, so the card says so (' + r.line + ' / ' + r.terms + ')');
    else ok(/^Charged at checkout\. Cancel any time\.$/.test(r.line) && !/Free for 30 days/.test(r.line + r.terms),
      k + ': its link charges at checkout, so the card says so (' + r.line + ')');
  }
  // the card wall's lead line above the cards does not contradict them: mixed trial and checkout plans, so it claims neither
  const W = await p.evaluate(() => { try { viWallPaint(); } catch (e) { return 'ERR ' + e.message; } const el = document.getElementById('wall-lead'); return el ? el.textContent : 'MISSING'; });
  ok(/Each plan below says when you pay/.test(W) && !/You pay at checkout/.test(W) && !/free for 30 days/i.test(W), 'card wall lead, not alpha: claims neither trial nor checkout (' + W + ')');
  // the alpha testers (vi_beta=true) and a QR-trial account are unchanged
  const A = await p.evaluate(() => { localStorage.setItem('vi_beta', 'true'); const a = ['vaulter_month', 'vaulter_year', 'pioneer_month', 'pioneer_year'].map(k => viPlanTrial(k));
    _viQrStart = Date.now() - 86400000; const q = ['vaulter_month', 'vaulter_year', 'pioneer_month', 'pioneer_year'].map(k => viPlanTrial(k) + '|' + viPlanLine(k)); _viQrStart = 0; return { a, q }; });
  ok(A.a.every(Boolean), 'alpha testers: every subscription still shows the 30-day trial');
  ok(A.q.every(x => /^false\|Charged at checkout/.test(x)), 'a QR-trial account: no Stripe trial and "Charged at checkout" on every subscription (' + A.q.join(' ; ') + ')');
  await b.close();
  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})();
