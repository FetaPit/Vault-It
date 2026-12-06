// Self-serve cancel (owner, 6 Dec 2026, "Build self-serve cancel now"): cancelling is not email-only, and a reminder goes out before the first charge.
//   1  wording: the sign-up page, plan cards, plan terms, help, welcome, campaign modal and the terms all say "Cancel any time online before day 31
//      for no charge" (or, for terms text, that you can cancel online) and name the Stripe portal route; no sentence says cancelling is by email only
//   2  the sign-up page links the portal (billing.stripe.com, exact URL, rel noopener) and keeps hello@vault-it.co only as a fallback
//   3  the reminder rule (supabase/functions/_shared/renewal-reminder-rule.ts), London calendar days, hand-worked below
//   4  the reminder email: FCA line, company footer, portal link, no em dash, the real amount and date, no invented claims
//   5  the webhook records the subscription facts (cancel flag, trial end, price) without changing stripe_apply
// Hand-worked: a card trial started 1 Dec 2026 14:00 ends and is first charged on 31 Dec 2026 14:00 (day 30 + 1). 3 days before = 28 Dec (London).
//   28 Dec yes; 27 Dec no; 29 Dec yes (catch-up, still before the charge); 31 Dec no (charge day); cancelled no; already sent no.
//   A yearly plan renewing 1 Mar 2027 09:00 (GMT) is due on 26 Feb 2027; a monthly plan is never reminded.
// Run: node tests/test_self_serve_cancel.js
const fs = require('fs'), path = require('path'), vm = require('vm'), esbuild = require('esbuild');
const ROOT = require('./lib/vi').ROOT;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const PORTAL = 'https://billing.stripe.com/p/login/4gM9AN3D0gvv5yR7SS2VG00';
const PHRASE = /Cancel any time online before day 31 for no charge/;

async function load(file) {
  const r = await esbuild.build({ entryPoints: [path.join(ROOT, file)], bundle: true, write: false, format: 'cjs', platform: 'neutral', logLevel: 'silent' });
  const mod = { exports: {} };
  vm.runInNewContext(r.outputFiles[0].text, { module: mod, exports: mod.exports, console, URL, Intl, Math, JSON, Date, Object, String, Number, Array, isNaN, Set }, { filename: file });
  return mod.exports;
}

(async () => {
  // 1 + 2  wording
  const landing = read('landing.html'), legal = read('src/app/shell/legal.js'), help = read('src/app/help/help.js'), cfg = read('src/app/paywall/stripe-config.js');
  const welcome = read('src/app/welcome/welcome.html'), modal = read('src/app/paywall/offer-modals.html'), wall = read('src/app/paywall/plan-wall.js'), set = read('src/app/settings/settings.html');
  const goTerms = (landing.match(/class="go-terms"[\s\S]*?<\/p>/g) || []).filter((t) => /30 days free/.test(t));
  ok(goTerms.length >= 2 && goTerms.every((t) => PHRASE.test(t) && t.includes(PORTAL)), '1 every sign-up page trial line says the phrase and links the portal (' + goTerms.length + ' lines)');
  ok(PHRASE.test(landing.match(/<summary>What does it cost\?<\/summary>[\s\S]*?<\/details>/)[0]), '1 the sign-up page cost answer says the phrase');
  ok(!/To cancel, email hello@vault-it\.co/.test(landing) && !/cancel, email hello@vault-it\.co/i.test(landing), '1 no "to cancel, email" on the sign-up page');
  ok(/application\/ld\+json[^\n]*Cancel any time online before day 31 for no charge/.test(landing), '1 the page data (FAQ) matches the page');
  ok(/rel="noopener[^"]*"/.test(goTerms[0] || '') && landing.includes('href="' + PORTAL + '"'), '2 the portal link is the exact portal URL with rel noopener');
  ok(/hello@vault-it\.co/.test(landing), '2 hello@vault-it.co stays as the fallback');
  ok(/function viPlanTerms[\s\S]*?Cancel any time online before day 31 for no charge/.test(cfg) && !/var cancel = 'To cancel, email/.test(cfg) && !/cancel = 'To cancel, email/.test(cfg), '1 plan terms (viPlanTerms) say the phrase, not email-only');
  ok(/Cancel any time online before day 31 for no charge/.test(welcome) && /Manage plan|cancel online/i.test(welcome), '1 welcome offer screen says the phrase');
  ok(!/To cancel a subscription, email/.test(modal) && /cancel online|Manage plan/i.test(modal), '1 campaign modal is not email-only');
  ok(/Cancel any time online before day ' \+ \(M\.trialDays \+ 1\) \+ ' for no charge/.test(wall), '1 plan wall lead says the phrase');
  ok(/Cancel any time online before day 31 for no charge/.test(help) && !/can cancel at any time by emailing/.test(legal), '1 help answer and terms are not email-only');
  ok(/cancel[^.]{0,80}online/i.test(legal.match(/Paid plans[\s\S]{0,3000}/)[0]) && legal.includes('billing.stripe.com'), '1 the terms say you can cancel online and name the Stripe page');
  ok(!/will (change|cancel) it for you/.test(set) || /Manage plan/.test(set), '1 settings keeps Manage plan first, email as fallback');
  ok(!/—/.test(landing.match(/<p class="go-terms"[\s\S]*?<\/p>/)[0]), '1 no em dash in the changed lines');

  // 3  rule
  const R = await load('supabase/functions/_shared/renewal-reminder-rule.ts');
  const base = { user_id: 'u1', email: 'a@example.com', status: 'trialing', billing: 'month', tier: 'vaulter', cancel_at_period_end: false, charge_at: '2026-12-31T14:00:00Z', amount_pence: 399, sent: [] };
  const due = (o, now) => R.selectRenewalDue([Object.assign({}, base, o)], new Date(now));
  ok(due({}, '2026-12-28T09:00:00Z').length === 1 && due({}, '2026-12-28T09:00:00Z')[0].kind === 'first_charge', '3 28 Dec: first-charge reminder due');
  ok(due({}, '2026-12-27T09:00:00Z').length === 0, '3 27 Dec: too early');
  ok(due({}, '2026-12-29T09:00:00Z').length === 1, '3 29 Dec: catch-up, still before the charge');
  ok(due({}, '2026-12-31T09:00:00Z').length === 0, '3 charge day: not sent');
  ok(due({ cancel_at_period_end: true }, '2026-12-28T09:00:00Z').length === 0, '3 cancelled (ends at period end): no reminder');
  ok(due({ status: 'canceled' }, '2026-12-28T09:00:00Z').length === 0 && due({ status: 'past_due' }, '2026-12-28T09:00:00Z').length === 0, '3 not trialing or active: none');
  ok(due({ sent: ['u1:first_charge:2026-12-31'] }, '2026-12-28T09:00:00Z').length === 0, '3 already sent for that charge date: none');
  ok(due({ status: 'active', billing: 'month' }, '2026-12-28T09:00:00Z').length === 0, '3 a monthly renewal is never reminded');
  const y = due({ status: 'active', billing: 'year', charge_at: '2027-03-01T09:00:00Z', amount_pence: 4999 }, '2027-02-26T09:00:00Z');
  ok(y.length === 1 && y[0].kind === 'yearly_renewal' && y[0].chargeDate === '2027-03-01' && y[0].key === 'u1:yearly_renewal:2027-03-01', '3 yearly renewal due 3 days before, key is user:kind:date');
  ok(due({ status: 'trialing', billing: 'year' }, '2026-12-28T09:00:00Z')[0].kind === 'first_charge', '3 a yearly trial is a first charge reminder, not a renewal');
  ok(due({ charge_at: '2026-07-01T23:30:00Z' }, '2026-06-28T23:30:00Z').length === 1 && due({ charge_at: '2026-07-01T23:30:00Z' }, '2026-06-28T22:59:00Z').length === 0, '3 London day, not the UTC day (23:30 UTC in BST is already 2 July)');
  ok(due({ amount_pence: null }, '2026-12-28T09:00:00Z').length === 0 && due({ amount_pence: 0 }, '2026-12-28T09:00:00Z').length === 0, '3 no price from Stripe: none (no email that names no amount)');
  ok(R.selectRenewalDue([Object.assign({}, base, { email: '' })], new Date('2026-12-28T09:00:00Z')).length === 0, '3 no address: none');

  // 4  email
  const E = await load('supabase/functions/_shared/renewal-reminder-email.ts');
  for (const kind of ['first_charge', 'yearly_renewal']) {
    const m = E.renderRenewalReminder({ kind, planName: 'Pioneer yearly', amount: '£49.99', chargeDate: '2027-03-01', portalUrl: PORTAL });
    const all = m.subject + m.html + m.text;
    ok(/Not regulated by the FCA\. Not financial advice\./.test(m.html) && /Not regulated by the FCA\. Not financial advice\./.test(m.text), '4 ' + kind + ': FCA line in HTML and text');
    ok(m.html.includes(PORTAL) && m.text.includes(PORTAL), '4 ' + kind + ': portal link in HTML and text');
    ok(/£49\.99/.test(all) && /1 March 2027/.test(all), '4 ' + kind + ': the real amount and the date');
    ok(!/—/.test(all) && !/!/.test(m.subject), '4 ' + kind + ': no em dash, no shouting subject');
    ok(/hello@vault-it\.co/.test(m.html) && /Vault-It Ltd, company 17616791, 116 Cannon Street, Lincoln LN2 5EF/.test(m.html), '4 ' + kind + ': company footer and contact');
    ok(!/(limited time|last chance|hurry|only \d+ left)/i.test(all), '4 ' + kind + ': no scarcity wording');
  }
  const f1 = E.renderRenewalReminder({ kind: 'first_charge', planName: 'Vaulter monthly', amount: '£3.99', chargeDate: '2026-12-31', portalUrl: PORTAL });
  ok(/free (trial|days)/i.test(f1.text) && /nothing/i.test(f1.text), '4 first charge email says the trial ends and cancelling before costs nothing');

  // 6  handler (in-memory database and sender)
  const H = await (async () => { const r = await esbuild.build({ entryPoints: [path.join(ROOT, 'supabase/functions/renewal-reminders/index.ts')], bundle: true, write: false, format: 'cjs', platform: 'neutral', logLevel: 'silent',
    plugins: [{ name: 'u', setup(b) { b.onResolve({ filter: /^https:\/\// }, (a) => ({ path: a.path, namespace: 'url' })); b.onLoad({ filter: /.*/, namespace: 'url' }, () => ({ contents: 'export const createClient = () => ({})', loader: 'js' })); } }] });
    const mod = { exports: {} }; vm.runInNewContext(r.outputFiles[0].text, { module: mod, exports: mod.exports, console, URL, Response, Request, Headers, TextEncoder, crypto, Date, Intl, Math, JSON, Promise, Object, String, Number, Array, Map, Set, isNaN, Deno: { env: { get: () => '' }, serve: () => {} } }); return mod.exports; })();
  const claims = new Set(), calls = [];
  const mk = (rows, sentRows, failClaim) => ({ rpc: async (fn, a) => { calls.push(fn);
    if (fn === 'renewal_reminder_candidates') return { data: rows, error: null };
    if (fn === 'renewal_reminder_sent') return { data: sentRows || [], error: null };
    if (fn === 'renewal_reminder_claim') { const k = a.p_user + a.p_key; if (claims.has(k)) return { data: false, error: null }; claims.add(k); return { data: true, error: null }; }
    if (fn === 'renewal_reminder_release') { claims.delete(a.p_user + a.p_key); return { data: null, error: null }; }
    return { data: null, error: { message: 'unknown ' + fn } }; } });
  const rows = [Object.assign({}, base, { user_id: '11111111-1111-1111-1111-111111111111' })];
  const NOW = new Date('2026-12-28T09:00:00Z'), got = [];
  let r1 = await H.run({ db: mk(rows), now: NOW, dry: true, send: async () => true });
  ok(r1.dry && r1.would_send.length === 1 && /^a\*\*\*@example\.com$/.test(r1.would_send[0].email) && !calls.includes('renewal_reminder_claim'), '6 dry run lists masked addresses and claims nothing');
  r1 = await H.run({ db: mk(rows), now: NOW, dry: false, send: async (m) => { got.push(m); return true; } });
  ok(r1.sent === 1 && got.length === 1 && /£3\.99/.test(got[0].text) && got[0].to === 'a@example.com', '6 a real run sends once with the Stripe price');
  r1 = await H.run({ db: mk(rows), now: NOW, dry: false, send: async (m) => { got.push(m); return true; } });
  ok(r1.sent === 0 && r1.skipped === 1 && got.length === 1, '6 a second run sends nothing (claim lost)');
  claims.clear();
  r1 = await H.run({ db: mk(rows), now: NOW, dry: false, send: async () => false });
  ok(r1.failed === 1 && claims.size === 0, '6 a failed send releases the claim');
  r1 = await H.run({ db: mk(rows, [{ user_id: rows[0].user_id, key: rows[0].user_id + ':first_charge:2026-12-31' }]), now: NOW, dry: false, send: async () => true });
  ok(r1.sent === 0, '6 a key already in the send record is not sent again');

  // 5  webhook + migration present
  const hook = read('supabase/functions/stripe-webhook/index.ts');
  ok(/stripe_note_subscription/.test(hook) && /cancel_at_period_end/.test(hook), '5 the webhook records the subscription facts');
  ok(fs.existsSync(path.join(ROOT, 'supabase/migrations/023_renewal_reminders.sql')), '5 migration 023 exists');
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL: crashed', e.message); process.exit(1); });
