// Side-by-side vision trial. Sends the production prompt and the synthetic samples to each configured provider, scores the replies.
//   node tools/vision-trial/run.js [--providers anthropic,scaleway] [--repeats 3] [--out tools/vision-trial/results] [--dry]
// A provider with no key in the environment is skipped (never prompted for, never read from a file). --dry uses a perfect fake reader
// to prove the harness itself. Real runs write results/<timestamp>.json and .md (git-ignored: they hold model output only, no secrets).
'use strict'
const fs = require('fs'), path = require('path')
const { TOOL, PROMPT } = require('./prompt'), { scoreSample, aggregate } = require('./score'), providers = require('./providers')
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }
const DIR = path.join(__dirname, 'samples'), PRICES = JSON.parse(fs.readFileSync(path.join(__dirname, 'prices.json'), 'utf8'))
const median = (a) => { const s = a.filter((x) => x != null).sort((x, y) => x - y); return s.length ? s[Math.floor((s.length - 1) / 2)] : null }
const cost = (name, i, o) => { const p = PRICES[name]; return p && p.inPerM != null && p.outPerM != null && i != null ? (i * p.inPerM + o * p.outPerM) / 1e6 : null }

async function trial(provider, truth, repeats) {
  const perSample = {}, scores = [], lat = [], costs = []
  for (const t of truth) {
    const images = t.images.map((f) => ({ media_type: 'image/png', data: fs.readFileSync(path.join(DIR, f)).toString('base64') }))
    perSample[t.id] = []
    for (let k = 0; k < repeats; k++) {
      let r; try { r = await provider.ask(images, PROMPT, TOOL) } catch (e) { r = { error: String(e.message || e), ms: null } }
      const s = scoreSample(t, r.result); s.error = r.error || null; scores.push(s); perSample[t.id].push(s)
      lat.push(r.ms); const c = cost(provider.name, r.inTokens, r.outTokens); if (c != null) costs.push(c / images.length)
      process.stdout.write(s.exact ? '.' : 'x')
    }
  }
  process.stdout.write('\n')
  return { provider: provider.name, model: provider.model, ...aggregate(scores), medianLatencyMs: median(lat), costPerImage: costs.length ? costs.reduce((a, b) => a + b, 0) / costs.length : null,
    currency: PRICES[provider.name]?.currency, perSample: Object.fromEntries(Object.entries(perSample).map(([k, v]) => [k, { exact: v.filter((s) => s.exact).length + '/' + v.length, wrong: [...new Set(v.flatMap((s) => s.wrongFigures))].slice(0, 6) }])) }
}

function dryProvider(truth) {   // reads the answer straight from the truth file: the harness should score it 100%
  return { name: 'dry', model: 'truth-file', configured: true, async ask(images) { const t = truth.find((x) => x.images.length === images.length && x.images.every((f, i) => images[i].data === fs.readFileSync(path.join(DIR, f)).toString('base64'))); return { result: { portfolio: t.portfolio, platform: t.platform, accountValue: t.accountValue, currency: 'GBP', holdings: t.holdings }, ms: 1, inTokens: 0, outTokens: 0 } } }
}

;(async () => {
  const truth = JSON.parse(fs.readFileSync(path.join(DIR, 'truth.json'), 'utf8')), repeats = +arg('repeats', 3)
  const all = { anthropic: providers.anthropic(), scaleway: providers.scaleway() }
  const picked = process.argv.includes('--dry') ? [dryProvider(truth)] : arg('providers', 'anthropic,scaleway').split(',').map((n) => all[n]).filter(Boolean)
  const rows = []
  for (const p of picked) { if (!p.configured) { console.log(`skip ${p.name}: no API key in the environment`); continue } console.log(`run ${p.name} (${p.model})`); rows.push(await trial(p, truth, repeats)) }
  if (!rows.length) { console.log('nothing ran'); return }
  const md = ['| provider | model | exact samples | figures exact | wrong | missing | invented | rows found | duplicates | extra | tickers right | schema valid | median ms | cost per image |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|',
    ...rows.map((r) => `| ${r.provider} | ${r.model} | ${r.exactSamplePct}% | ${r.figuresExactPct}% | ${r.figuresWrong} | ${r.figuresMissing} | ${r.fabricated} | ${r.holdingsRecallPct}% | ${r.duplicates} | ${r.extras} | ${r.tickersRightPct}% (${r.tickersWrong} wrong) | ${r.schemaValidPct}% | ${r.medianLatencyMs} | ${r.costPerImage == null ? 'prices not entered' : r.costPerImage.toFixed(5) + ' ' + r.currency} |`)].join('\n')
  console.log('\n' + md)
  const out = arg('out', path.join(__dirname, 'results')); fs.mkdirSync(out, { recursive: true })
  const stamp = new Date().toISOString().replace(/[:.]/g, '-'); fs.writeFileSync(path.join(out, stamp + '.json'), JSON.stringify({ at: stamp, repeats, rows }, null, 2)); fs.writeFileSync(path.join(out, stamp + '.md'), md + '\n')
})()
