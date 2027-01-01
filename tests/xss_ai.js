require('./lib/vi');   // serves file:// app URLs over http (tests/lib/vi.js)
// Model and edge-function output is data, never markup (owner, 11 Dec 2026, from the AI security review).
// Every reply is mocked: markup and event handlers in each text field, and in each number sent as a string. After each
// screen is drawn nothing may have run and nothing may have become an element or a handler.
const { chromium } = require('playwright');
const P = '\'"><img src=x onerror="window.__xss=(window.__xss||[]).concat(1)"><script>window.__xss=[2]</script><b data-xss="1" onfocus="window.__xss=[3]" autofocus x="';
const S = '<img src=x data-xss>';   // short enough to survive the app's 40 character cut on source names
let fails = 0;
const ok = (c, msg) => { if (!c) { fails++; console.log('FAIL ' + msg); } else console.log('ok   ' + msg); };

(async () => {
  const b = await chromium.launch();
  const page = await (await b.newContext({ viewport: { width: 1280, height: 1000 } })).newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  page.on('dialog', d => d.dismiss());
  let claude = { status: 200, body: '' }, meshy = () => ({ status: 200, body: '{}' });
  await page.route('https://api.anthropic.com/**', r => r.fulfill({ status: claude.status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: claude.body }));
  await page.route('**/functions/v1/**', r => {
    let q = {}; try { q = r.request().postDataJSON() || {}; } catch (e) {}
    const a = /house-3d/.test(r.request().url()) ? meshy(q) : { status: 200, body: '{}' };
    r.fulfill({ status: a.status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: a.body });
  });
  await page.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('vi_declined_demo', 'true'); localStorage.setItem('vi_session', JSON.stringify({ email: 't@t.com', expiry: Date.now() + 1e10 }));
    localStorage.setItem('vi_user', JSON.stringify({ name: 'Tess', email: 't@t.com' }));
    localStorage.setItem('pos_al1', JSON.stringify({
      stocks: [{ id: 4, pie: 1, sym: 'AAPL', name: '', units: 2, avgCost: 100, price: 150 }], stockPies: [{ id: 1, name: 'ISA' }], activePie: 'all',
      otherAssets: [{ id: 5, name: 'Guitar', value: 900 }], liabilities: [{ id: 7, name: 'Car', value: 5000 }], cashAccounts: [], crypto: [], metals: {} }));
    localStorage.setItem('pos_biz1', JSON.stringify({ clients: [], leads: [], streams: [], incomeStreams: [{ id: 11, name: 'Tutoring', type: 'service', status: 'idea', monthlyIncome: 50, steps: [] }] }));
  });
  await page.goto(require('./lib/vi').FILE_URL); await page.waitForTimeout(2000);
  await page.addStyleTag({ content: '#welcome-overlay,#login-overlay{display:none!important}' });

  // nothing ran, nothing was parsed as an element
  async function clean(label) {
    await page.waitForTimeout(250);
    const r = await page.evaluate(() => ({
      ran: (window.__xss || []).length,
      where: [...document.querySelectorAll('img[src="x"],[data-xss],[onfocus*="__xss"]')].slice(0, 4).map(n => { let p = n.parentElement, s = []; for (let i = 0; i < 3 && p; i++) { s.push(p.id || String(p.className).split(' ')[0] || p.tagName); p = p.parentElement; } return s.join('<'); }) }));
    ok(!r.ran && !r.where.length, label + (r.ran ? ' | script ran' : '') + (r.where.length ? ' | markup in ' + r.where.join(', ') : ''));
    await page.evaluate(() => { window.__xss = []; document.querySelectorAll('img[src="x"],[data-xss],[onfocus*="__xss"]').forEach(n => n.remove()); });
  }
  // shows: where the reply must be readable as plain text, so a step cannot pass by drawing nothing
  const step = async (label, fn, shows) => {
    try { await fn(); } catch (e) { ok(false, label + ' did not run: ' + e.message.split('\n')[0]); }
    if (shows) { await page.waitForTimeout(100); ok(await page.evaluate(([sel, t]) => [...document.querySelectorAll(sel)].some(n => (n.textContent + ' ' + (n.value || '') + ' ' + (n.getAttribute('title') || '')).includes(t)), shows), label + ': the reply is on screen as text'); }
    await clean(label);
  };
  // one stand-in for every edge function reached through _fnInvoke
  const mockFn = replies => page.evaluate(replies => {
    window._supaClient = window._supaClient || {};   // signed-in client stand-in: nothing leaves the page
    window._fnInvoke = async (name, body) => {
      const k = name === 'stock-quotes' ? (body.search ? 'search' : body.history ? 'history' : 'quotes') : name;
      return JSON.parse(JSON.stringify(replies[k] || { data: {}, error: null }));
    };
  }, replies);
  const data = d => ({ data: d, error: null });
  const day = 86400, now = Math.floor(Date.now() / 1000);
  const hist = { AAPL: { currency: P, t: [String(now - 20 * day), String(now - day)], c: ['140', P] } };
  await mockFn({
    search: data({ results: [{ symbol: 'AAPL' + P, name: P, exchange: P, type: P }] }),
    quotes: data({ quotes: { AAPL: { price: '150', currency: 'GBP', name: P, changePct: P, symbol: P } }, misses: { AAPL: [P] } }),
    history: data({ series: hist }),
  });

  await step('stock-quotes: search results', async () => {
    await page.evaluate(() => { showTab('assets'); showSubtab('al', 'stocks', null); });
    await page.waitForTimeout(300);
    await page.evaluate(() => { document.getElementById('stk-sym').value = 'appl'; stkSuggest('appl'); });
    await page.waitForTimeout(600);
  }, ['#stk-suggest', 'data-xss']);
  await step('stock-quotes: live prices, names and change', async () => { await page.evaluate(async () => { await stkRefresh(true); stkRender(); }); }, ['#stk-holdings .stk-nm', 'data-xss']);
  const live = await page.evaluate(() => alState.stocks.filter(h => h.sym === 'AAPL').map(h => [typeof h.price, typeof h.px, typeof h.change]));
  ok(live.length === 1 && live[0].every(t => t === 'number'), 'stock-quotes: numbers sent as strings are stored as numbers ' + JSON.stringify(live));
  await step('stock-quotes: price history chart', async () => { await page.evaluate(async () => { await stkChartRender(); }); });
  await step('stock-quotes: tree map', async () => { await page.evaluate(() => { stkSetAlloc('tree'); }); await page.waitForTimeout(300); });

  const shot = (holdings, extra) => data(Object.assign({ portfolio: P, platform: P, accountValue: P, currency: P, holdings }, extra));
  await mockFn({
    'portfolio-vision': shot([
      { name: P, ticker: 'MSFT', value: '1000', shares: '3', pl: '10', weightPct: P, candidates: [{ symbol: 'MSFT', name: P, exchange: P, type: P }] },
      { name: 'Two ' + P, ticker: P, value: P, shares: P, pl: P, candidates: [{ symbol: P, name: P, exchange: P, type: P }] },
    ]),
    quotes: data({ quotes: { MSFT: { price: '300', currency: 'GBP', name: P, changePct: '1' } } }),
  });
  const pick = () => page.evaluate(async () => { window.stkShotDownscale = async () => ({ media_type: 'image/jpeg', data: 'AAAA' }); await stkShotPicked({ files: [{}], value: '' }); });
  await step('portfolio-vision: review window', pick, ['.stk-shot-tbl', 'data-xss']);
  await step('portfolio-vision: added holdings', async () => { await page.evaluate(() => stkShotConfirm()); await page.waitForTimeout(500); });
  const added = await page.evaluate(() => alState.stocks.filter(h => h.sym === 'MSFT').map(h => [typeof h.units, h.units, typeof h.avgCost, typeof h.price]));
  ok(added.length === 1 && added[0][0] === 'number' && added[0][1] === 3 && added[0][2] === 'number' && added[0][3] === 'number',
    'portfolio-vision: numbers sent as strings are stored as numbers ' + JSON.stringify(added));
  for (const [label, err] of [['limit message', { error: 'limit', message: P }], ['failure detail', { error: 'vision_failed', detail: P, upstream: P }]]) {
    await page.evaluate(err => { window._fnInvoke = async () => ({ data: null, error: { message: err.detail || '', context: { json: async () => err } } }); }, err);
    await step('portfolio-vision: ' + label, pick, ['.stk-shot-err', 'data-xss']);
  }
  await page.evaluate(() => stkShotClose());

  await mockFn({ 'secondhand-estimate': data({ status: 'ok', value: '100', low: '50', high: '150', n: P, haircut: P, condFactor: P, combine: P, checked: P,
    sources: [{ label: S, n: P, median: P }], guides: [{ label: P }] }) });
  for (const [label, open] of [['belonging', () => { showSubtab('al', 'other', null); wiLinkOpen(5); document.querySelector('input[name="wi-lk"][value="market"]').checked = true; wiLinkKind(); }],
                               ['liability', () => { showSubtab('al', 'liabilities', null); wiLiabOpen(7); }]]) {
    await step('secondhand-estimate: ' + label, async () => {
      await page.evaluate(open); await page.evaluate(async () => { await wiMkSearch(); }); await page.evaluate(() => wiMkApply());
      await page.evaluate(() => { try { wiLinkClose(); } catch (e) {} renderAlTab(); document.querySelectorAll('details').forEach(d => d.open = true); });
    }, ['.wi-work, .wi-sub', 'data-xss']);
  }

  for (const [label, reply] of [['answer', { ok: true, answer: '**' + P + '**\n' + P, show: P }], ['unsure', { ok: true, unsure: true, answer: P, show: P }]]) {
    await mockFn({ 'help-ask': data(reply) });
    await step('help-ask: ' + label, async () => {
      await page.evaluate(() => window._supaUser = window._supaUser || { id: 'u1' });
      await page.evaluate(() => { viHelpOpen('ask'); document.getElementById('vh-q').value = 'zzqx plover ' + Math.random().toString(36).slice(2); viHelpAsk(); });
      await page.waitForTimeout(500);
    }, label === 'answer' ? ['#vh-log .vh-msg.bot', 'data-xss'] : null);
  }
  await page.evaluate(() => viHelpClose());

  // house-3d (Meshy) is locked in the app today; unlocked here so its replies are still covered
  const meshyRun = () => page.evaluate(async () => {
    HB_DESIGN_LOCKED = false; window.viGateDesign = () => false; localStorage.setItem('meshy_api_key', 'msy_test'); localStorage.removeItem('vi_hb_meshy');
    for (const id of ['meshy-prompt', 'meshy-status']) if (!document.getElementById(id)) { const e = document.createElement(id === 'meshy-prompt' ? 'input' : 'div'); e.id = id; document.body.appendChild(e); }
    document.getElementById('meshy-prompt').value = 'a cottage'; await generateMeshyModel();
  });
  meshy = () => ({ status: 400, body: JSON.stringify({ error: P }) });
  await step('house-3d: error message', meshyRun, ['#meshy-status', 'data-xss']);
  meshy = q => ({ status: 200, body: JSON.stringify(q.action === 'create' ? { id: P } : { status: 'FAILED', progress: P, error: P, thumbnail: P, glb: P }) });
  await step('house-3d: task status', meshyRun, ['#meshy-status', 'data-xss']);

  // the AI plan on an income stream (the model is asked straight from the browser with the owner's own key)
  const plan = () => page.evaluate(async () => { localStorage.setItem('claude_api_key', 'sk-test'); showTab('entrepreneur'); renderIncomeStreams(); await generateStreamSteps(11); renderIncomeStreams(); });
  claude = { status: 200, body: JSON.stringify({ content: [{ type: 'text', text: JSON.stringify([{ text: P }, { step: P }, { text: 7 }, P]) }] }) };
  await step('AI plan: steps', plan, ['#steps-11', 'data-xss']);
  claude = { status: 200, body: P };
  await step('AI plan: unreadable reply', plan);
  claude = { status: 401, body: JSON.stringify({ error: { message: P } }) };
  await step('AI key test: error message', () => page.evaluate(async () => {
    let r = document.getElementById('test-claude-result'); if (!r) { r = document.createElement('div'); r.id = 'test-claude-result'; document.body.appendChild(r); }
    await testApiKey('claude');
  }), ['#test-claude-result', 'data-xss']);

  // every tab again with what was saved along the way
  await step('every tab with the saved results', async () => {
    const tabs = await page.evaluate(() => [...new Set([...document.querySelectorAll('[onclick]')].map(e => (/showTab\('([^']+)'/.exec(e.getAttribute('onclick')) || [])[1]).filter(Boolean))]);
    for (const t of tabs) { await page.evaluate(t => showTab(t), t); await page.waitForTimeout(200); }
    const subs = await page.evaluate(() => [...document.querySelectorAll('[onclick]')].map(e => (/showSubtab\('([^']+)','([^']+)'/.exec(e.getAttribute('onclick')) || []).slice(1)).filter(a => a.length));
    for (const [g, id] of subs) { await page.evaluate(([g, id]) => showSubtab(g, id, null), [g, id]); await page.waitForTimeout(100); }
  });

  ok(!errs.length, 'no page errors ' + JSON.stringify(errs.slice(0, 5)));
  console.log(fails ? 'FAILURES ' + fails : 'PASS xss_ai');
  await b.close(); process.exit(fails ? 1 : 0);
})();
