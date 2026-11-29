// Scoring for the vision trial. Pure functions, no network. Money is compared in whole pence.
'use strict'
const pence = (v) => (typeof v === 'number' && isFinite(v) ? Math.round(v * 100) : null)
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '')
const sameName = (a, b) => { const x = norm(a), y = norm(b); return !!x && !!y && (x === y || x.startsWith(y) || y.startsWith(x)) }
const FIELDS = ['value', 'shares', 'pl', 'weightPct']

// Same acceptance rule as supabase/functions/portfolio-vision: an object with a holdings array of named rows.
function schemaValid(r) {
  if (!r || !Array.isArray(r.holdings)) return false
  return r.holdings.every((h) => h && typeof h.name === 'string' && h.name.trim() &&
    FIELDS.every((f) => h[f] == null || (typeof h[f] === 'number' && isFinite(h[f]))) &&
    (h.ticker == null || typeof h.ticker === 'string'))
}

function scoreSample(truth, got) {
  const s = { schemaValid: schemaValid(got), truthRows: truth.holdings.length, gotRows: 0, matched: 0, duplicates: 0, extras: 0,
    figuresTotal: 0, figuresExact: 0, figuresWrong: 0, figuresMissing: 0, fabricated: 0,
    tickersTotal: 0, tickersRight: 0, tickersWrong: 0, accountValueExact: null, wrongFigures: [] }
  if (!s.schemaValid) { s.figuresTotal = truth.holdings.reduce((n, h) => n + FIELDS.filter((f) => h[f] != null).length, 0); s.figuresMissing = s.figuresTotal; s.tickersTotal = truth.holdings.filter((h) => h.ticker).length; return finish(s) }
  const rows = got.holdings; s.gotRows = rows.length
  const used = new Set()
  for (const t of truth.holdings) {
    const idx = rows.findIndex((g, i) => !used.has(i) && sameName(t.name, g.name))
    const nTrue = FIELDS.filter((f) => t[f] != null).length
    s.figuresTotal += nTrue
    if (t.ticker) s.tickersTotal++
    if (idx < 0) { s.figuresMissing += nTrue; continue }
    used.add(idx); s.matched++
    const g = rows[idx]
    for (const f of FIELDS) {
      if (t[f] == null) { if (g[f] != null) s.fabricated++; continue }
      if (g[f] == null) s.figuresMissing++
      else if (pence(g[f]) === pence(t[f])) s.figuresExact++
      else { s.figuresWrong++; s.wrongFigures.push(`${t.name}.${f}: want ${t[f]} got ${g[f]}`) }
    }
    if (t.ticker) { const gt = g.ticker ? String(g.ticker).toUpperCase() : null; if (gt === t.ticker.toUpperCase()) s.tickersRight++; else if (gt) s.tickersWrong++ }
  }
  rows.forEach((g, i) => { if (used.has(i)) return; if (truth.holdings.some((t) => sameName(t.name, g.name))) s.duplicates++; else s.extras++ })
  if (truth.accountValue != null) s.accountValueExact = pence(got.accountValue) === pence(truth.accountValue)
  return finish(s)
}
// A sample is exact only if every row was found once, every figure is to the penny, nothing invented, nothing extra.
function finish(s) {
  s.exact = s.schemaValid && s.matched === s.truthRows && s.duplicates === 0 && s.extras === 0 && s.figuresExact === s.figuresTotal && s.fabricated === 0 && s.accountValueExact !== false
  return s
}

function aggregate(list) {
  const sum = (k) => list.reduce((n, s) => n + (s[k] || 0), 0)
  const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : null)
  return { runs: list.length, schemaValidPct: pct(list.filter((s) => s.schemaValid).length, list.length),
    exactSamplePct: pct(list.filter((s) => s.exact).length, list.length),
    figuresExactPct: pct(sum('figuresExact'), sum('figuresTotal')), figuresWrong: sum('figuresWrong'), figuresMissing: sum('figuresMissing'), fabricated: sum('fabricated'),
    holdingsRecallPct: pct(sum('matched'), sum('truthRows')), duplicates: sum('duplicates'), extras: sum('extras'),
    tickersRightPct: pct(sum('tickersRight'), sum('tickersTotal')), tickersWrong: sum('tickersWrong') }
}
module.exports = { scoreSample, aggregate, schemaValid, pence }
