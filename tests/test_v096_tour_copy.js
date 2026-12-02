// v0.96 tour refresh (owner, 2 Dec 2026: "since we've changed the UI, has the tour been adapted, if anything is affecting the
// explanation of the app?"). The tour and the help answers now match the v0.96 screens:
//   1. Vaulter: the roadmap step is no longer skipped; it points at the Overview "Part of Pioneer" gate with Pioneer wording
//   2. Pro keeps the roadmap card step; Entrepreneur and Wealth Roadmap steps say they are part of Pioneer
//   3. Settings is under the profile card (not "at the bottom"); house says hologram, chip and Your house plan; nav explains PRO / USP;
//      assets uses the tile names; Budget mentions the Mortgage line; Feedback mentions the phone icon
//   4. no stale phrases (at the bottom, ghost, valuables) in any step or FAQ; Lifetime ISA answer states no figure
//   5. FAQ: Simplified view, house builder, Settings, theme, and two new answers (Budget mortgage, PRO / Part of Pioneer)
// Run: node tests/test_v096_tour_copy.js
require('./lib/vi');   // serves file:// app URLs over http (tests/lib/vi.js)
const { chromium } = require('playwright'); const routeThree = require('./three_route');
const APP = process.env.VI_APP || require('./lib/vi').FILE_URL;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const ROWS = {
  vaulter: { is_pioneer: true, plan: 'monthly', tier: 'vaulter', billing: 'month', pro_kept: false },
  pro: { is_pioneer: true, plan: 'yearly', tier: 'pioneer', billing: 'year', pro_kept: false },
};
const strip = h => String(h).replace(/<[^>]+>/g, '');

async function tourAs(b, row, view) {
  const ctx = await b.newContext({ viewport: { width: 1100, height: 900 } });
  await routeThree(ctx); await ctx.route(/open\.er-api\.com|challenges\.cloudflare\.com|supabase\.co|google\.com\/s2/, r => r.abort());
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('vi-theme', 'dark'); localStorage.setItem('vi_tester_note', '1'); localStorage.setItem('vi_tour_done', 'done'); });
  await p.goto(APP + (APP.includes('?') ? '&' : '?') + 'bypass=websummit'); await p.waitForTimeout(2500);
  await p.evaluate(() => { document.querySelectorAll('#welcome-overlay,#login-overlay').forEach(e => { e.classList.add('hidden'); e.style.display = 'none'; }); });
  await p.evaluate(([r, v]) => { try { viPaidApply(Object.assign({ is_pioneer: false, is_founder: false, plan: null, is_beta: false }, r)); } catch (e) {} try { viSetView(v); } catch (e) {} }, [row, view]);
  await p.waitForTimeout(800);
  await p.evaluate(() => viTourStart()); await p.waitForTimeout(800);
  const seen = []; let guard = 0;
  while (guard++ < 30) {
    // the card repaints after a tab switch: wait until the title on screen is the current step's
    await p.waitForFunction(() => { const t = document.getElementById('vi-tour'); if (!t || !t.classList.contains('on')) return true; const s = viHelp.tour.steps[viHelp.tour.i]; return document.getElementById('vt-title').textContent === s.title && (!(s.sel || s.find) || !!viHelp.tour.el); }, null, { timeout: 4000 }).catch(() => {});
    const info = await p.evaluate(() => {
      const t = document.getElementById('vi-tour'); if (!t || !t.classList.contains('on')) return null;
      const s = viHelp.tour.steps[viHelp.tour.i];
      return { id: s.id, title: document.getElementById('vt-title').textContent, body: document.getElementById('vt-body').textContent, found: !!viHelp.tour.el,
        target: viHelp.tour.el ? (viHelp.tour.el.id || viHelp.tour.el.className || '').toString().slice(0, 60) : '' };
    });
    if (!info) break; seen.push(info);
    await p.waitForTimeout(500); await p.evaluate(() => document.getElementById('vt-next').click()); await p.waitForTimeout(700);
  }
  const kb = await p.evaluate(() => viHelp.kb.map(k => ({ q: k.q, a: k.a, act: k.act || null })));
  const all = await p.evaluate(() => viHelp.steps.map(s => ({ id: s.id, title: s.title, body: s.body })));
  await ctx.close(); return { seen, kb, all, errs };
}

(async () => {
  const b = await chromium.launch();
  const V = await tourAs(b, ROWS.vaulter, 'adv'), P = await tourAs(b, ROWS.pro, 'adv'), S = await tourAs(b, ROWS.vaulter, 'simple');
  const get = (r, id) => r.seen.find(s => s.id === id);
  const ids = r => r.seen.map(s => s.id).join(',');
  console.log('vaulter steps:', ids(V)); console.log('pro steps:', ids(P)); console.log('simple steps:', ids(S));

  // 1. Vaulter keeps a roadmap step, on the gate, with Pioneer wording
  const vg = get(V, 'fire-gate');
  ok(!!vg && vg.found && /ov-roadmap-gate/.test(vg.target), '1 Vaulter: the roadmap step shows, focused on the Overview gate (' + (vg && vg.target) + ')');
  ok(vg && /part of Pioneer/.test(vg.body) && /level, XP and badges are open on every plan/i.test(vg.body), '1 Vaulter: the gate step says it is part of Pioneer and that level, XP and badges are open');
  ok(!get(V, 'fire'), '1 Vaulter: the Pro roadmap card step does not run');
  const pf = get(P, 'fire');
  ok(!!pf && pf.found && /fire-roadmap-card/.test(pf.target) && /Milestones from your first log/.test(pf.body), '2 Pro: keeps the roadmap card step as before');
  ok(!get(P, 'fire-gate'), '2 Pro: no gate step');

  // 2. Pioneer wording on biz, ach, debt, for every plan
  for (const [n, R] of [['Vaulter', V], ['Pro', P]]) {
    const biz = get(R, 'biz'), ach = get(R, 'ach'), debt = get(R, 'debt');
    ok(biz && /Part of Pioneer/.test(biz.body), '2 ' + n + ': Entrepreneur step says it is part of Pioneer');
    ok(ach && /part of Pioneer/.test(ach.body) && !/Every roadmap step/.test(ach.body), '2 ' + n + ': Wealth Roadmap step says the full roadmap is part of Pioneer');
    ok(debt && !/roadmap/i.test(debt.body), '2 ' + n + ': Debt step no longer promises a roadmap step');
  }

  // 3. new step texts
  const st = get(V, 'settings'), hs = get(V, 'house'), nv = get(V, 'nav'), asx = get(V, 'assets'), bd = get(V, 'budget'), fb = get(V, 'feedback');
  ok(st && /under your profile card/.test(st.body) && /Side panel and Settings/.test(st.title), '3 Settings step: under the profile card');
  ok(hs && /hologram/.test(hs.body) && /Home type button on the picture/.test(hs.body) && !/top left|top right/.test(hs.body) && /Your house plan/.test(hs.body), '3 House step: hologram, Home type button (no corner named), Your house plan');
  ok(nv && /PRO badge marks a Pioneer feature/.test(nv.body) && /USP/.test(nv.body), '3 Nav step: PRO and USP badges');
  ok(asx && /wealth inventory/.test(asx.body) && /liabilities/.test(asx.body) && /precious metals/.test(asx.body), '3 Assets step: tile names');
  ok(bd && /mortgage/i.test(bd.body), '3 Budget step: mentions the mortgage');
  ok(fb && /phone/.test(fb.body) && /icon/.test(fb.body), '3 Feedback step: phone icon');
  ok(get(S, 'fire-gate') && !get(S, 'biz') && !get(S, 'ach') && get(S, 'ach-simple'), '3 Simplified (Vaulter): gate step shows, biz and ach stay hidden, ach-simple shows');
  ok(S.seen.every(s => s.found || !/^(fire-gate)$/.test(s.id)), '3 Simplified: gate step is focused');

  // 4. no stale phrases in any step or FAQ (all steps, not only the ones seen)
  const STALE = [/at the bottom/i, /\bghost\b/i, /valuables/i, /Tap Feedback on any screen/];
  for (const [n, R] of [['Vaulter', V], ['Pro', P]]) {
    const texts = R.all.map(s => s.id + ': ' + s.title + ' ' + s.body).concat(R.kb.map(k => 'FAQ ' + k.q + ': ' + k.q + ' ' + strip(k.a)));
    const bad = []; texts.forEach(t => STALE.forEach(re => { if (re.test(t)) bad.push(re + ' in ' + t.slice(0, 50)); }));
    ok(!bad.length, '4 ' + n + ': no stale phrases (at the bottom, ghost, valuables)' + (bad.length ? ' ' + bad.join(' | ') : ''));
  }
  // 5. FAQ
  const faq = q => V.kb.find(k => k.q === q); const fa = q => { const k = faq(q); return k ? strip(k.a) : ''; };
  ok(/under your profile card/.test(fa('Where are Settings?')), '5 FAQ Where are Settings');
  ok(/Wealth Roadmap tab/.test(fa('What is Simplified and Advanced view?')) && !/Achievements tab/.test(fa('What is Simplified and Advanced view?')), '5 FAQ Simplified and Advanced: Wealth Roadmap tab');
  const hb = fa('How does the house builder work?');
  ok(/hologram/.test(hb) && /Budget/.test(hb) && /Overpayments are never added/.test(hb), '5 FAQ house builder: hologram, Budget mortgage, overpayments by hand');
  const lisa = fa('Does a Lifetime ISA help?');
  ok(/25%/.test(lisa) && /yearly limit/.test(lisa) && /paid in/.test(lisa) && /balance/.test(lisa) && !/£/.test(lisa) && !/\d{3}/.test(lisa), '5 FAQ Lifetime ISA: 25%, yearly limit, asks paid in and balance, no figure');
  ok(/Night is the default/.test(fa('Can I make the text bigger or reduce motion?')) && /follow your device/.test(fa('Can I make the text bigger or reduce motion?')), '5 FAQ theme: Night default, follow my device');
  const mq = faq('How does my mortgage work in the Budget?');
  ok(mq && /Budget/.test(strip(mq.a)) && /by hand/.test(strip(mq.a)) && mq.act && mq.act[0].show === 'budget', '5 FAQ new: Budget mortgage, with a Show me');
  const pq = V.kb.find(k => /PRO/.test(k.q) && /Part of Pioneer/.test(k.q));
  ok(pq && /Pioneer is the Pro plan/.test(strip(pq.a)), '5 FAQ new: what PRO / Part of Pioneer means');
  ok(!/Pro ?\/ ?Pioneer|em dash|—/.test(JSON.stringify(V.kb.map(k => k.a)) + JSON.stringify(V.all)), '5 no em dashes in the help copy');
  ok(V.errs.concat(P.errs, S.errs).length === 0, 'no page errors ' + V.errs.concat(P.errs, S.errs).join('; '));
  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
