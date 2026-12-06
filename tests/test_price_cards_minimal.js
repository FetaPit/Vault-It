// Price cards, minimal (owner, 28 Nov 2026: "show the original amount struck out ... we need to reduce the amount of copy to a minimum
// as its to complex to scan"; picks "Vaulter £3.99/mo (£5.99 struck), Pioneer £5.99/mo (£7.99 struck) ... keep the yearly option as
// £49.99. pionerr struck price yearly is 59.99"; second round: after the beta Pioneer is £7.99 a month and £59.99 a year, the beta
// prices end at launch, 22 Feb 2027, Vaulter yearly £39.99 (£49.99 struck), Lifetime £99 (£199 struck), Household coming soon).
// The picked card: name and icon, the price with the after-beta price struck through, ONE line "Free for 30 days. Cancel any time."
// (Lifetime: "One payment."), 3 short bullets, one button, and a small "How billing works" disclosure holding the full terms.
//
// Hand-worked (src/app/paywall/stripe-config.js): the beta is open while Date.now() < Date.parse('2027-02-22T00:00:00Z').
//   Pioneer yearly in the beta: viPlanTester = true, so now = tester 49.99 -> viMoney -> "£49.99"; struck = price 59.99 -> "£59.99",
//   labelled "after beta" (screen readers: "£59.99 after the beta"). The other cards the same way:
//   Vaulter month 3.99 / 5.99, Pioneer month 5.99 / 7.99, Vaulter year 39.99 / 49.99, Lifetime 99 / 199 (viMoney drops ".00": "£99").
//   At 2027-02-22T00:00:00Z (launch day, UK midnight, GMT in February) the beta is closed: viPlanTester = false, the card shows the
//   price alone (Pioneer yearly "£59.99"), nothing struck. Pioneer's after-beta links (pioneer_month_799, pioneer_year_5999) were empty on 28 Nov
//   ("Coming soon"); since 29 Nov they are the live links (30-day trial, card now), so the Pioneer cards say "Free for 30 days. Cancel any time.".
//   One second earlier (21 Feb 23:59:59 UTC) the beta prices still show.
//
//   1  the wall at 390 and 1100, Night and Daylight, Yearly and Monthly: each paid card shows the beta price and the struck after-beta
//      price (never "was"), the one line, exactly 3 bullets, one button, and "How billing works" that opens on the full terms
//   2  the clock after the beta: no struck price anywhere on the wall; the price alone; Pioneer on sale with the new links (29 Nov)
//   3  edge: one second before the close the beta prices and struck prices still show
//   4  the Back Vault-It modal shows the same plans, names, prices and bullets as the wall, and on a phone it is reachable
//      (Settings, "See the plans") and visible, with the FCA line, no sideways scroll
// Run: node tests/test_price_cards_minimal.js
const vi = require('./lib/vi');
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const CLOSE = Date.parse('2027-02-22T00:00:00Z');
// the owner's figures, written out by hand so a slip in the config cannot hide itself: [now, struck after the beta, unit]
const WANT = {
  vaulter_year: ['£39.99', '£49.99', '/yr'], pioneer_year: ['£49.99', '£59.99', '/yr'],
  vaulter_month: ['£3.99', '£5.99', '/mo'], pioneer_month: ['£5.99', '£7.99', '/mo'], founder: ['£99', '£199', 'once']
};
const LINE = 'Free for 30 days. Cancel any time.';
const seed = (o) => {
  if (o.at) { const shift = o.at - Date.now(), real = Date.now; Date.now = () => real() + shift; }   // the clock, before the app's scripts read it
  localStorage.setItem('vi-theme', o.theme); localStorage.setItem('vi_declined_demo', 'true'); localStorage.setItem('vi_tester_note', '1');
  localStorage.setItem('vi_session', JSON.stringify({ email: 'tester@example.com', expiry: Date.now() + 1e10 })); localStorage.setItem('vi_last_email', 'tester@example.com');
  localStorage.setItem('vi_user', JSON.stringify({ name: 'T', email: 'tester@example.com', goal: '2', logins: 3 }));
};
// every card in a container: what a person sees on it
const readCards = (p, root) => p.evaluate((root) => {
  const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none';
  const tx = (e) => e ? e.textContent.replace(/\s+/g, ' ').trim() : '';
  return [...document.querySelectorAll(root + ' .wall-plans .wall-plan[data-tier-card]')].map((c) => {
    const btns = [...c.querySelectorAll('button')].filter(vis), s = [...c.querySelectorAll('s')].filter(vis), det = c.querySelector('details.wall-terms');
    const price = c.querySelector('[data-wall-price]'), after = price && price.querySelector('.vi-tier-after'), sr = after && after.querySelector('.vi-sr');
    return {
      tier: c.getAttribute('data-tier-card'), plan: btns[0] ? btns[0].getAttribute('data-plan') : '', name: tx(c.querySelector('[data-plan-name]')),
      now: price ? tx(price.firstChild && price.firstChild.nodeType === 3 ? { textContent: price.firstChild.nodeValue } : null) : '',
      unit: price && price.querySelector('.vi-unit') ? tx(price.querySelector('.vi-unit')) : '',
      struck: s.map(tx), afterSeen: after && vis(after) ? tx(after.querySelector('[aria-hidden="true"]:not(s)')) : '', sr: tx(sr),
      line: vis(c.querySelector('[data-plan-line]')) ? tx(c.querySelector('[data-plan-line]')) : '',
      bullets: [...c.querySelectorAll('.wall-plan-list li')].filter(vis).map(tx), buttons: btns.length,
      btnText: btns[0] ? tx(btns[0]) : '', btnOff: btns[0] ? (btns[0].disabled || btns[0].getAttribute('aria-disabled') === 'true') : null,
      summary: det && vis(det) ? tx(det.querySelector('summary')) : '', open: !!(det && det.open),
      termsSeen: det ? vis(det.querySelector('[data-plan-terms]')) && det.open : false, was: /\bwas\b/i.test(c.textContent),
      want: btns[0] && VI_PLANS[btns[0].getAttribute('data-plan')] ? { terms: viPlanTerms(btns[0].getAttribute('data-plan')) } : null
    };
  });
}, root);
const openTerms = (p, root) => p.evaluate((root) => { const out = [];
  document.querySelectorAll(root + ' .wall-plans details.wall-terms > summary').forEach((s) => { s.click(); const d = s.parentNode, t = d.querySelector('[data-plan-terms]');
    out.push({ open: d.open, seen: t.getClientRects().length > 0 && t.offsetHeight > 0, text: t.textContent.replace(/\s+/g, ' ').trim() }); s.click(); });
  return out; }, root);

(async () => {
  const b = await chromium.launch(); const errs = [];
  const open = async (o) => {
    vi.planStub(o.stub || 'off');
    const phone = o.w < 700;
    const ctx = await b.newContext({ viewport: { width: o.w, height: phone ? 844 : 900 }, isMobile: phone, hasTouch: phone });
    await ctx.route(/supabase-js|supabase\.co|googleapis|gstatic|jsdelivr|unpkg/, (r) => r.abort());
    const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(o.w + ' ' + o.theme + ': ' + e.message));
    await p.addInitScript(seed, o); await p.goto(vi.FILE_URL); await p.waitForTimeout(1800);
    await p.addStyleTag({ content: '#welcome-overlay,#login-overlay,#sync-banner,#tester-welcome{display:none!important}' });
    await p.evaluate(() => { window.__opened = []; window.open = function (u) { window.__opened.push(u); return null; }; try { viPlanGate(); } catch (e) {} });
    await p.waitForTimeout(200);
    return { p, ctx };
  };
  const checkBeta = async (p, root, T) => {
    for (const bill of ['year', 'month']) {
      await p.evaluate((b) => viWallBilling(b), bill); await p.waitForTimeout(120);
      const cards = await readCards(p, root), keys = cards.map((c) => c.plan);
      const want = bill === 'year' ? ['vaulter_year', 'pioneer_year', 'founder'] : ['vaulter_month', 'pioneer_month', 'founder'];
      ok(keys.join() === want.join(), T + bill + ': the cards are ' + want.join(', ') + ' (' + keys.join() + ')');
      for (const c of cards) {
        const W = WANT[c.plan] || [], L = c.plan + ': ';
        ok(c.now === W[0] && c.unit === W[2], T + L + 'the price now is ' + W[0] + ' ' + W[2] + ' (' + c.now + ' ' + c.unit + ')');
        ok(c.struck.length === 1 && c.struck[0] === W[1] && c.afterSeen === 'after beta' && c.sr === W[1] + ' after the beta' && !c.was,
          T + L + 'the after-beta price ' + W[1] + ' is struck through, reads "after beta" (screen reader "' + W[1] + ' after the beta"), never "was" (' + JSON.stringify([c.struck, c.afterSeen, c.sr, c.was]) + ')');
        ok(c.line === (c.plan === 'founder' ? 'One payment.' : LINE), T + L + 'one line: "' + (c.plan === 'founder' ? 'One payment.' : LINE) + '" (' + c.line + ')');
        ok(c.bullets.length === 3 && c.bullets.every((x) => x.length > 0 && x.length <= 48), T + L + 'exactly 3 short bullets (' + c.bullets.join(' | ') + ')');
        ok(c.buttons === 1 && !c.btnOff, T + L + 'one button, enabled (' + c.buttons + ', ' + c.btnText + ')');
        ok(c.summary === 'How billing works' && !c.open && !c.termsSeen, T + L + 'a closed "How billing works" control, the full terms behind it (' + c.summary + ')');
      }
      const terms = await openTerms(p, root);
      ok(terms.length === 3 && terms.every((t, i) => t.open && t.seen && t.text === cards[i].want.terms) && /Your card is taken now and first charged on day 31\. Cancel before then and you pay nothing\. To cancel, email hello@vault-it\.co\./.test(terms[0].text) && /One payment, for as long as Vault-It runs the service \(not your lifetime\), charged at checkout\./.test(terms[2].text),
        T + bill + ': "How billing works" reveals the full terms from viPlanTerms (' + terms.map((t) => t.text.slice(0, 50)).join(' | ') + ')');
      ok(terms[2] && /14 days to change your mind \(your legal right, counted from payment\): email hello@vault-it\.co for a full refund\./.test(terms[2].text), T + bill + ': the Lifetime terms give the 14-day cancellation right (Consumer Contracts Regulations)');
    }
    await p.evaluate(() => viWallBilling('year'));
  };

  // ── 1  the wall, in the beta ──
  for (const theme of ['dark', 'light']) for (const w of [390, 1100]) {
    const T = theme + ' ' + w + ' wall: ';
    const { p, ctx } = await open({ theme, w });
    const st = await p.evaluate(() => ({ state: document.getElementById('plan-wall').getAttribute('data-state'), walled: document.documentElement.classList.contains('vi-walled'),
      sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 || document.getElementById('plan-wall').scrollWidth > document.getElementById('plan-wall').clientWidth + 1,
      fca: /Not regulated by the FCA\. Not financial advice\./.test(document.getElementById('plan-wall').innerText), ends: VI_BETA_ENDS_ON, open: VI_BETA_OPEN,
      keep: (document.getElementById('wall-keep') || {}).textContent || '' }));
    ok(st.state === 'plans' && st.walled, T + 'the plans screen is up (' + st.state + ')');
    ok(st.ends === '22 February 2027' && st.open === (Date.now() < CLOSE) && /until 22 February 2027/.test(st.keep), T + 'the beta closes at launch, 22 February 2027, and the wall says so (' + st.keep + ')');
    if (st.open) await checkBeta(p, '#plan-wall', T);
    ok(!st.sideways && st.fca, T + 'no sideways scroll; "Not regulated by the FCA. Not financial advice." on the wall');
    await ctx.close();
  }

  // ── 2  after the beta: the price alone, nothing struck, Pioneer on sale with the 29 Nov links ──
  for (const w of [390, 1100]) {
    const T = 'after the beta ' + w + ': ';
    const { p, ctx } = await open({ theme: 'dark', w, at: CLOSE });
    for (const bill of ['year', 'month']) {
      await p.evaluate((b) => viWallBilling(b), bill); await p.waitForTimeout(120);
      const cards = await readCards(p, '#plan-wall');
      const struck = await p.evaluate(() => [...document.querySelectorAll('#plan-wall s, #plan-wall .vi-tier-after')].filter((e) => e.getClientRects().length > 0).length);
      ok(struck === 0 && cards.every((c) => c.struck.length === 0 && !c.sr), T + bill + ': no struck price on the wall (' + struck + ')');
      ok(cards.every((c) => c.now === WANT[c.plan][1]), T + bill + ': each card shows the after-beta price alone (' + cards.map((c) => c.plan + ' ' + c.now).join(', ') + ')');
      ok(cards.every((c) => !c.btnOff && !/Coming soon/.test(c.btnText)), T + bill + ': every card is on sale now the Pioneer £7.99 / £59.99 links exist (29 Nov), none says "Coming soon" (' + cards.map((c) => c.plan + ' ' + c.btnText).join(', ') + ')');
      ok(cards.filter((c) => /^pioneer/.test(c.plan)).every((c) => c.line === 'Free for 30 days. Cancel any time.' && c.summary === 'How billing works'),
        T + bill + ': Pioneer after the beta says "Free for 30 days. Cancel any time." with its terms (the new links carry the 30-day trial)');
      const lk = await p.evaluate(() => ({ pm: viPlanLink('pioneer_month'), py: viPlanLink('pioneer_year'), tm: viPlanTerms('pioneer_month'), ty: viPlanTerms('pioneer_year') }));
      ok(lk.pm === 'https://buy.stripe.com/00wfZb2yWcffd1jc982VG0k' && lk.py === 'https://buy.stripe.com/bJecMZ0qOgvve5n7SS2VG0l', T + bill + ': Pioneer opens the new £7.99 monthly and £59.99 yearly links (' + lk.pm + ' / ' + lk.py + ')');
      ok(/^Free for 30 days, then £7\.99 a month\. Your card is taken now and first charged on day 31/.test(lk.tm) && /^Free for 30 days, then £59\.99 a year\./.test(lk.ty), T + bill + ': and the terms say the same as the link does: card now, first charge on day 31');
    }
    const keep = await p.evaluate(() => { const k = document.getElementById('wall-keep'); return k ? getComputedStyle(k).display : 'none'; });
    ok(keep === 'none', T + 'the beta-price sentence is gone');
    await ctx.close();
  }

  // ── 3  one second before the close: still the beta ──
  { const { p, ctx } = await open({ theme: 'dark', w: 390, at: CLOSE - 1000 });
    const c = await readCards(p, '#plan-wall');
    ok(c.length === 3 && c[1].now === '£49.99' && c[1].struck[0] === '£59.99' && await p.evaluate(() => VI_BETA_OPEN === true), 'edge 21 Feb 23:59:59 UTC: the beta prices and the struck after-beta prices still show (' + c.map((x) => x.now + '/' + x.struck).join(', ') + ')');
    await ctx.close(); }

  // ── 4  the Back Vault-It modal: the same cards, and on a phone ──
  for (const theme of ['dark', 'light']) for (const w of [390, 1100]) {
    const T = theme + ' ' + w + ' modal: ';
    const { p, ctx } = await open({ theme, w, stub: 'on' });
    // reached the way a person does: the topnav button on a laptop, Settings "See the plans" on a phone (the topnav one is hidden there)
    const how = await p.evaluate(() => { const top = document.getElementById('vi-back-us-btn'), topSeen = !!top && top.getClientRects().length > 0 && getComputedStyle(top).display !== 'none';
      if (topSeen) { top.click(); return 'topnav'; }
      showSettings(); const s = document.querySelector('#settings-modal [data-open-plans]'); if (!s || !s.getClientRects().length) return 'none'; s.click(); return 'settings'; });
    await p.waitForTimeout(250);
    const M = await p.evaluate(() => { const m = document.getElementById('vi-campaign-modal'), r = m.querySelector('.wall-plans').getBoundingClientRect();
      return { seen: !m.classList.contains('hidden') && getComputedStyle(m).display !== 'none', cardsSeen: r.width > 0 && r.height > 0, onTop: (() => { const e = document.elementFromPoint(innerWidth / 2, Math.min(innerHeight - 10, Math.max(10, r.top + 40))); return !!e && m.contains(e); })(),
        fca: /Not regulated by the FCA\. Not financial advice\./.test(m.innerText), sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 || m.scrollWidth > m.clientWidth + 1,
        toggle: m.querySelectorAll('.wall-bill-btn').length }; });
    ok(how !== 'none' && (w < 1024 ? how === 'settings' : how === 'topnav'), T + 'the plans are reachable (' + how + ')');
    ok(M.seen && M.cardsSeen && M.onTop && M.toggle === 2, T + 'the modal and its cards are visible, with the Yearly / Monthly toggle (' + JSON.stringify(M) + ')');
    ok(M.fca && !M.sideways, T + 'the FCA line is in the modal; no sideways scroll');
    await checkBeta(p, '#vi-campaign-modal', T);
    // the same plans, names, prices and bullets as the wall (the wall's markup is the same, painted by the same function)
    const same = await p.evaluate(() => { const pick = (root) => [...document.querySelectorAll(root + ' .wall-plans .wall-plan[data-tier-card]')].map((c) => [c.querySelector('[data-plan]').getAttribute('data-plan'), c.querySelector('[data-plan-name]').textContent, c.querySelector('[data-wall-price]').textContent, [...c.querySelectorAll('.wall-plan-list li')].map((l) => l.textContent).join('|')].join('#'));
      const out = []; for (const b of ['year', 'month']) { viWallBilling(b); out.push([pick('#plan-wall'), pick('#vi-campaign-modal')]); } viWallBilling('year'); return out; });
    ok(same.every(([a, m]) => a.length === 3 && a.join() === m.join()), T + 'the modal shows the wall\'s plans, names, prices and bullets, Yearly and Monthly (' + same.map(([a, m]) => a.join() === m.join()).join() + ')');
    await ctx.close();
  }
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close();
  if (fails) { console.log('FAILURES ' + fails); process.exit(1); }
  console.log('ALL PASSED');
})().catch((e) => { console.error(e); process.exit(1); });
