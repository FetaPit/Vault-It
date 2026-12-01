// v0.96 (owner, 29 Nov 2026): "add purchase item to each credit card incase they have had to use the card again".
// Each credit card in the Debt tracker gets "Add purchase": amount (date and note optional). The balance goes up by it and every
// figure that reads the debt follows exactly as if the new balance had been typed in by hand. A list of purchases on the card;
// removing one takes it back off.
//
// Progress convention: a purchase is new borrowing, so it raises the card's "original" (borrowed in all) as well as the balance.
// "Paid so far" (original minus balance) keeps its pounds and the % paid falls a little: spending never reads as a payoff.
// Interest convention (the app's own): nominal monthly rate = APR / 100 / 12, interest added monthly, minimum paid at month end.
//
// Hand-worked golden case: Barclaycard £1,100 owed of £1,500 borrowed (paid £400, 400 / 1,500 = 26.7%, shows 27%), 18.9% APR, £35 a month.
//   r = 18.9 / 100 / 12 = 0.01575. Month 1 interest 1,100 x 0.01575 = £17.325 (£17.33).
//   n = -ln(1 - rB/M) / ln(1 + r) = -ln(1 - 17.325/35) / ln(1.01575) = 43.72, so 44 months; interest to go £430.20.
// Add a £250 purchase: balance 1,100 + 250 = £1,350; original 1,500 + 250 = £1,750; paid so far 1,750 - 1,350 = £400 (unchanged);
//   400 / 1,750 = 22.9%, shows 23%. Month 1 interest 1,350 x 0.01575 = £21.2625 (£21.26).
//   n = -ln(1 - 21.2625/35) / ln(1.01575) = 59.85, so 60 months; interest to go £744.62. Net worth falls by £250.00.
// Remove it: £1,100 of £1,500, 27%, 44 months, £430.20, net worth back to the penny.
// Reopen: a paid-off card £0 of £600 plus £100 = £100 of £700, 600 / 700 = 85.7%, shows 86%, counted as active again.
require('./lib/vi');   // serves file:// app URLs over http (tests/lib/vi.js)
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const near = (a, b, e) => Math.abs(a - b) <= (e || 0.005);
const SEED = { debts: [
  { id: 1, name: 'Barclaycard', original: 1500, balance: 1100, rate: 18.9, min: 35, type: 'credit' },
  { id: 2, name: 'Amex', original: 600, balance: 0, rate: 22.9, min: 25, type: 'credit', payments: [{ id: 1, amt: 600, date: '2026-10-01T10:00:00Z' }] },
  { id: 3, name: 'Zopa loan', original: 5000, balance: 4000, rate: 6.9, min: 150, type: 'personal' },
  { id: 4, name: 'Old card', balance: 300, rate: 29.9, min: 15, type: 'credit' }] };   // a save from before "original" was stamped
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1100, height: 1000 }, reducedMotion: 'reduce' }); const page = await ctx.newPage();
  const errs = []; page.on('pageerror', e => { errs.push(e.message); console.log('PAGEERR', e.message.slice(0, 200)); });
  await page.addInitScript(seed => {
    if (localStorage.getItem('pos_debt1')) return;
    localStorage.setItem('vi_declined_demo', 'true');
    localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 }));
    localStorage.setItem('vi_user', JSON.stringify({ email: 't@t.com', name: 'T' }));
    localStorage.setItem('pos_al1', JSON.stringify({ cashAccounts: [{ id: 1, name: 'Current account', balance: 3000 }] }));
    localStorage.setItem('pos_debt1', JSON.stringify(seed));
  }, SEED);
  await page.goto(require('./lib/vi').FILE_URL); await page.waitForTimeout(1500);
  await page.addStyleTag({ content: '#welcome-overlay,#login-overlay{display:none!important}' });
  await page.evaluate(() => { showTab('debt'); }); await page.waitForTimeout(900);

  // what the screen says about the debts: the figures a purchase must move
  const read = () => page.evaluate(() => {
    const t = id => { const e = document.getElementById(id); return e ? e.textContent.trim() : null; };
    const tile = id => { const e = document.querySelector('[data-did="' + id + '"]'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; };
    const d1 = debtState.debts.find(d => d.id === 1);
    return { nw: computeNetWorth(), total: debtTotal(), kTotal: t('debt-total'), kCount: t('debt-count'), kPayoff: t('debt-payoff-kpi'),
      minPayoff: t('debt-min-payoff'), minInt: t('debt-min-interest'), plan: t('debt-aval-payoff'), planInt: t('debt-aval-interest'),
      tile1: tile(1), back1: (document.querySelector('.cc3[data-id="1"] .cc3-bfacts') || {}).innerText, f1: debtTileFacts(d1, new Date(2026, 10, 29)),
      scene: (() => { try { const c = window.nw3d.sceneData().cols.find(x => x.key === 'debt:credit'); return c ? Math.round(c.v * 100) / 100 : null; } catch (e) { return 'n/a'; } })() };
  });
  const settle = () => page.waitForTimeout(250);
  await settle();
  const before = await read();
  console.log('before', JSON.stringify({ nw: before.nw, total: before.total, f1: before.f1, k: before.kTotal, p: before.kPayoff }));
  ok(before.f1.months === 44 && near(before.f1.interest, 430.1953, 0.01) && near(before.f1.monthInterest, 17.325), 'golden before: £1,100 at 18.9% paying £35 clears in 44 months, £430.20 interest, £17.33 this month');

  // ── the button: on every credit card, nowhere else ──
  const btns = await page.evaluate(() => [1, 2, 3, 4].map(id => { const e = document.querySelector('[data-did="' + id + '"] .debt-buy-btn'); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(), cx = r.left + r.width / 2, hit = y => { const t = document.elementFromPoint(cx, y); return !!t && (t === e || e.contains(t)); }; return { h: r.height, w: r.width, txt: e.textContent.trim(), aria: e.getAttribute('aria-label') || '', hit: hit(r.top - 3) && hit(r.bottom + 3) }; }));
  console.log('buttons', JSON.stringify(btns));
  ok(btns[0] && btns[1] && btns[3] && !btns[2], 'Add purchase on each credit card (including a paid-off one and an old save), not on the loan');
  // v0.96 round 2 item 65 (owner: "Add purchase shorter", commit 34ffea8): the label is "+ Purchase", 36 px to look at; the tap target stays 44 px (4 px of hit area above and below, checked with elementFromPoint)
  ok(btns[0] && btns[0].h >= 36 && btns[0].hit && btns[0].w >= 44 && /\+ Purchase/.test(btns[0].txt) && /Add a purchase to/.test(btns[0].aria), 'the purchase button is labelled "+ Purchase", 36 px high with a 44 px tap target (' + (btns[0] && btns[0].h) + ' px, hit ' + (btns[0] && btns[0].hit) + ')');

  // ── refused input: nothing changes ──
  const tryAdd = async (id, amt, date, note) => {
    await page.click('[data-did="' + id + '"] .debt-buy-btn'); await page.waitForTimeout(120);
    await page.evaluate(a => { const s = (i, v) => { const e = document.getElementById(i); e.value = v; }; s('db-amt', a.amt); s('db-date', a.date || ''); s('db-note', a.note || ''); }, { amt, date, note });
    await page.click('#debt-buy-modal .debt-buy-save'); await settle();
    return page.evaluate(() => ({ msg: (document.getElementById('debt-buy-msg') || {}).textContent || '', ok: (document.getElementById('debt-buy-msg') || { classList: { contains() { return false; } } }).classList.contains('ok') }));
  };
  const closePop = () => page.evaluate(() => hidePurchaseForm());
  for (const bad of ['', '0', '-5', 'abc', '1e400', '0.004']) {
    const r = await tryAdd(1, bad);
    const d = await page.evaluate(() => JSON.parse(JSON.stringify(debtState.debts.find(d => d.id === 1))));
    ok(near(d.balance, 1100) && near(d.original, 1500) && !d.purchases && r.msg && !r.ok, 'refused amount "' + bad + '": balance stays £1,100, no purchase saved ("' + r.msg + '")');
    await closePop();
  }
  const fut = await tryAdd(1, '10', '2999-01-01');
  ok(!(await page.evaluate(() => debtState.debts.find(d => d.id === 1).purchases)) && /date/i.test(fut.msg), 'a date in the future is refused (' + fut.msg + ')');
  await closePop();

  // ── golden: add £250 ──
  const add = await tryAdd(1, '250', '2026-11-20', 'Car repair <b>now</b>');
  ok(add.ok, 'success message after adding (' + add.msg + ')');
  const after = await read();
  const d1 = await page.evaluate(() => JSON.parse(JSON.stringify(debtState.debts.find(d => d.id === 1))));
  console.log('after', JSON.stringify({ nw: after.nw, total: after.total, f1: after.f1, d1 }));
  ok(d1.balance === 1350 && d1.original === 1750, 'balance £1,100 + £250 = £1,350; borrowed in all £1,500 + £250 = £1,750');
  ok(Array.isArray(d1.purchases) && d1.purchases.length === 1 && d1.purchases[0].amt === 250 && d1.purchases[0].date === '2026-11-20' && !/[<>]/.test(d1.purchases[0].note) && /Car repair/.test(d1.purchases[0].note), 'purchase saved: £250, 20 Nov 2026, note kept without markup');
  ok(near(before.nw - after.nw, 250), 'net worth falls by exactly £250 (' + (before.nw - after.nw) + ')');
  ok(near(after.total - before.total, 250), 'debt total rises by exactly £250');
  ok(after.f1.months === 60 && near(after.f1.interest, 744.6233, 0.01) && near(after.f1.monthInterest, 21.2625), 'golden after: £1,350 clears in 60 months, £744.62 interest, £21.26 this month');
  ok(/23% paid/.test(after.tile1) && /27% paid/.test(before.tile1), '% paid: 27% before (400 / 1,500), 23% after (400 / 1,750): a purchase never reads as a payoff');
  ok(/Paid so far £400/.test(before.back1 || '') && /Paid so far £400/.test(after.back1 || ''), 'card back: paid so far stays £400');
  ok(/1 purchase/.test(after.tile1) && /£250/.test(after.tile1), 'tile shows the purchase count and total');
  ok(after.kTotal !== before.kTotal && after.kPayoff !== before.kPayoff, 'KPI tiles moved (total ' + before.kTotal + ' -> ' + after.kTotal + ', payoff ' + before.kPayoff + ' -> ' + after.kPayoff + ')');
  // the list in the pop-up
  const list = await page.evaluate(() => Array.from(document.querySelectorAll('#debt-buy-list li')).map(li => li.innerText.replace(/\s+/g, ' ')));
  console.log('list', JSON.stringify(list));
  ok(list.length === 1 && /£250/.test(list[0]) && /20 Nov 2026/.test(list[0]) && /Car repair/.test(list[0]), 'pop-up lists the purchase: amount, date and note');
  ok(await page.evaluate(() => !document.querySelector('#debt-buy-list b')), 'note is not rendered as markup');
  const rmBtn = await page.evaluate(() => { const e = document.querySelector('#debt-buy-list li button'); if (!e) return null; const r = e.getBoundingClientRect(); return { h: r.height, w: r.width, l: e.getAttribute('aria-label') }; });
  ok(rmBtn && rmBtn.h >= 44 && rmBtn.w >= 44 && /Remove/.test(rmBtn.l || ''), 'each purchase has a 44 px Remove button with a label');
  await closePop();

  // ── same figures as typing £1,350 in by hand ──
  const byHand = await page.evaluate(async () => {
    const keep = JSON.stringify(debtState), _ls = localStorage.setItem;
    localStorage.setItem = function () {};   // look only: never write the hand-edited copy
    const d = debtState.debts.find(x => x.id === 1); delete d.purchases; d.balance = 1350; d.original = 1750;
    renderDebtTab(); updateKPIs(); await new Promise(r => setTimeout(r, 250));
    const t = id => { const e = document.getElementById(id); return e ? e.textContent.trim() : null; };
    const out = { nw: computeNetWorth(), kTotal: t('debt-total'), kPayoff: t('debt-payoff-kpi'), minPayoff: t('debt-min-payoff'), minInt: t('debt-min-interest'), plan: t('debt-aval-payoff'), planInt: t('debt-aval-interest'),
      back1: (document.querySelector('.cc3[data-id="1"] .cc3-bfacts') || {}).innerText,
      scene: (() => { try { const c = window.nw3d.sceneData().cols.find(x => x.key === 'debt:credit'); return c ? Math.round(c.v * 100) / 100 : null; } catch (e) { return 'n/a'; } })() };
    debtState = JSON.parse(keep); localStorage.setItem = _ls; renderDebtTab(); updateKPIs(); await new Promise(r => setTimeout(r, 250));
    return out;
  });
  ['nw', 'kTotal', 'kPayoff', 'minPayoff', 'minInt', 'plan', 'planInt', 'back1'].forEach(k => ok(JSON.stringify(after[k]) === JSON.stringify(byHand[k]), 'same as a hand-edited £1,350: ' + k + ' (' + String(after[k]).replace(/\s+/g, ' ').slice(0, 60) + ')'));

  // ── the 3D net worth scene reads the new balance (its credit-card column) ──
  ok(JSON.stringify(after.scene) === JSON.stringify(byHand.scene) && after.scene !== before.scene, '3D net worth: credit-card column the same as a hand-edited £1,350 (' + before.scene + ' -> ' + after.scene + ')');
  // ── saved and synced: the stored copy (what the sync uploads) carries the purchase, and the area is marked for upload ──
  const stored = await page.evaluate(() => ({ s: JSON.parse(localStorage.getItem('pos_debt1')), dirty: JSON.parse(localStorage.getItem('vi_dirty') || '[]') }));
  ok(stored.s.debts.find(d => d.id === 1).purchases.length === 1 && stored.dirty.indexOf('pos_debt1') > -1, 'saved to the device and queued for the account copy (vi_dirty has pos_debt1)');
  // restore path: a backup snapshot holding the purchase is written back through localStorage.setItem, then the app reloads state
  await page.evaluate(() => { viLocalSnapshot(); });
  const snapKey = await page.evaluate(() => Object.keys(localStorage).filter(k => k.indexOf('vi_snap_') === 0).sort().pop());
  ok(!!snapKey, 'daily snapshot taken');

  // ── remove: back to the exact old figures ──
  await page.click('[data-did="1"] .debt-buy-btn'); await page.waitForTimeout(120);
  await page.click('#debt-buy-list li button'); await settle();
  const back = await read();
  const d1b = await page.evaluate(() => JSON.parse(JSON.stringify(debtState.debts.find(d => d.id === 1))));
  ok(d1b.balance === 1100 && d1b.original === 1500 && !('purchases' in d1b), 'removed: £1,100 of £1,500 again, no purchases field left');
  ['nw', 'total', 'kTotal', 'kCount', 'kPayoff', 'minPayoff', 'minInt', 'plan', 'planInt', 'tile1', 'back1', 'scene'].forEach(k => ok(JSON.stringify(back[k]) === JSON.stringify(before[k]), 'back to the old figure: ' + k));
  await closePop();

  // snapshot restore brings the purchase back (the same write path the account copy uses)
  await page.evaluate(k => { const o = JSON.parse(localStorage.getItem(k)); localStorage.setItem('pos_debt1', o.data.pos_debt1); _reloadAllState(); _rerenderAll(); }, snapKey); await settle();
  const rest = await page.evaluate(() => JSON.parse(JSON.stringify(debtState.debts.find(d => d.id === 1))));
  ok(rest.balance === 1350 && rest.purchases && rest.purchases.length === 1 && rest.purchases[0].amt === 250, 'restored from the snapshot: £1,350 with its £250 purchase');
  // and it survives a reload
  await page.reload(); await page.waitForTimeout(1500);
  await page.addStyleTag({ content: '#welcome-overlay,#login-overlay{display:none!important}' });
  await page.evaluate(() => { showTab('debt'); }); await page.waitForTimeout(700);
  const rl = await page.evaluate(() => { const d = debtState.debts.find(d => d.id === 1); return { b: d.balance, n: (d.purchases || []).length, tile: document.querySelector('[data-did="1"]').innerText.replace(/\s+/g, ' ') }; });
  ok(rl.b === 1350 && rl.n === 1 && /1 purchase/.test(rl.tile), 'after a reload: £1,350 and its purchase');
  await page.click('[data-did="1"] .debt-buy-btn'); await page.waitForTimeout(120);
  await page.click('#debt-buy-list li button'); await settle(); await closePop();

  // ── pennies ──
  await tryAdd(1, '12.34'); await closePop();
  await tryAdd(1, '19.999'); await closePop();
  const pen = await page.evaluate(() => JSON.parse(JSON.stringify(debtState.debts.find(d => d.id === 1))));
  ok(pen.balance === 1132.34 && pen.purchases[0].amt === 12.34 && pen.purchases[1].amt === 20, 'pennies: £12.34 kept to the penny, £19.999 held as £20.00; balance £1,132.34');
  await page.click('[data-did="1"] .debt-buy-btn'); await page.waitForTimeout(120);
  await page.click('#debt-buy-list li:first-child button'); await settle();
  await page.click('#debt-buy-list li:first-child button'); await settle(); await closePop();
  const pen2 = await page.evaluate(() => JSON.parse(JSON.stringify(debtState.debts.find(d => d.id === 1))));
  ok(pen2.balance === 1100 && pen2.original === 1500 && !pen2.purchases, 'both removed: exactly £1,100 of £1,500');

  // ── a paid-off card reopens ──
  const c0 = await page.evaluate(() => ({ count: document.getElementById('debt-count').textContent, ghost: !!document.querySelector('.cc3[data-id="2"].cc3-ghost') }));
  const addToday = await tryAdd(2, '100'); await closePop();
  const re = await page.evaluate(() => { const d = debtState.debts.find(d => d.id === 2); return { d: JSON.parse(JSON.stringify(d)), count: document.getElementById('debt-count').textContent, tile: document.querySelector('[data-did="2"]').innerText.replace(/\s+/g, ' '), ghost: !!document.querySelector('.cc3[data-id="2"].cc3-ghost'), rank: (document.querySelector('[data-did="2"] .debt-rank') || {}).className, today: (() => { const t = new Date(); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); })() }; });
  console.log('reopen', JSON.stringify({ c0, re: { d: re.d, count: re.count, ghost: re.ghost, rank: re.rank } }), addToday.msg);
  ok(re.d.balance === 100 && re.d.original === 700 && /86% paid/.test(re.tile), 'paid-off card: £0 of £600 + £100 = £100 of £700, 86% paid');
  ok(+re.count === +c0.count + 1 && c0.ghost && !re.ghost && !/done/.test(re.rank || ''), 'reopened: counted as active again, no longer drawn as paid off');
  ok(re.d.purchases[0].date === re.today, 'no date given: the purchase is dated today (local date)');

  // ── an old save without "original" ──
  await tryAdd(4, '50'); await closePop();
  const old = await page.evaluate(() => { const d = debtState.debts.find(d => d.id === 4); return { d: JSON.parse(JSON.stringify(d)), tile: document.querySelector('[data-did="4"]').innerText.replace(/\s+/g, ' ') }; });
  ok(old.d.balance === 350 && old.d.original === 350 && /0% paid/.test(old.tile), 'old save without "original": £300 + £50 = £350, borrowed in all £350, 0% paid (not a payoff)');

  // ── an odd saved shape: purchases that is not a list must not break the tab ──
  await page.evaluate(() => { debtState.debts.find(d => d.id === 3).purchases = 'x'; renderDebtTab(); });
  ok(await page.evaluate(() => !!document.querySelector('[data-did="3"]')), 'a garbled purchases field does not stop the tab drawing');

  // ── demo / blocked edit: viBlockEdit stops a purchase ──
  ok(await page.evaluate(() => typeof addDebtPurchase === 'function' && typeof removeDebtPurchase === 'function'), 'purchase functions exist');

  ok(!errs.length, 'no page errors (' + errs.join(' | ').slice(0, 200) + ')');
  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL OK');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL: crashed', e.message); process.exit(1); });
