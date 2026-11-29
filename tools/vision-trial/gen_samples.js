// Draws SYNTHETIC investing-app screenshots (made-up holdings and figures, no real user data) plus the exact answer for each.
// Usage: node tools/vision-trial/gen_samples.js   -> tools/vision-trial/samples/*.png and truth.json
'use strict'
const fs = require('fs'), path = require('path')
const OUT = path.join(__dirname, 'samples')
const gbp = (n, sign) => (n < 0 ? '-' : sign ? '+' : '') + '£' + Math.abs(n).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const H = (name, shown, ticker, value, shares, pl, weightPct) => ({ name, shown, ticker, value, shares, pl, weightPct })

const SETS = [
  { id: 'dark-pie', theme: 'dark', title: 'Fully Future Focused', platform: 'Pie app A', accountValue: 1298.43, cols: ['value', 'pl', 'weightPct'],
    rows: [H('Figma', 'Figma', 'FIG', 277.79, null, -6.08, 21.39), H('Take-Two Interactive', 'Take-Two Interact…', 'TTWO', 452.1, null, 31.55, 34.82), H('Nvidia', 'Nvidia', 'NVDA', 301.12, null, 12.4, 23.19), H('Palantir Technologies', 'Palantir Techno…', 'PLTR', 160.9, null, -2.26, 12.39), H('Shopify', 'Shopify', 'SHOP', 106.52, null, 0.88, 8.2)] },
  { id: 'light-shares', theme: 'light', title: 'Stocks ISA', platform: 'Broker B', accountValue: 14250.07, cols: ['value', 'shares', 'pl'],
    rows: [H('Vanguard FTSE All-World UCITS ETF', 'Vanguard FTSE All-World', 'VWRL.L', 6120.5, 55.2314, 842.17, null), H('iShares Core S&P 500', 'iShares Core S&P 500', 'CSP1.L', 4310.0, 9.85, 1204.9, null), H('Legal & General Group', 'Legal & General Group', 'LGEN.L', 1684.33, 700, -118.67, null), H('Tesco', 'Tesco', 'TSCO.L', 1423.0, 400, 96.4, null), H('Rolls-Royce Holdings', 'Rolls-Royce Holdings', 'RR.L', 712.24, 91, 288.1, null)] },
  { id: 'dark-thousands', theme: 'dark', title: 'Growth portfolio', platform: 'Broker C', accountValue: 128904.5, cols: ['value', 'pl', 'weightPct'],
    rows: [H('Microsoft', 'Microsoft', 'MSFT', 42110.88, null, 9120.0, 32.67), H('Apple', 'Apple', 'AAPL', 30001.05, null, -1500.5, 23.27), H('Amazon', 'Amazon', 'AMZN', 21500.0, null, 4010.99, 16.68), H('Alphabet Class A', 'Alphabet Class A', 'GOOGL', 19888.77, null, 2200.0, 15.43), H('Broadcom', 'Broadcom', 'AVGO', 15403.8, null, -321.45, 11.95)] },
  // two overlapping screenshots of one scrolled list: B repeats the last two rows of A, and each has a cut-off row at an edge
  { id: 'scrolled-pair', theme: 'dark', title: 'Dividend list', platform: 'Pie app A', accountValue: 3025.9, cols: ['value', 'pl'], pair: true,
    rows: [H('Unilever', 'Unilever', 'ULVR.L', 612.4, null, 22.1), H('BP', 'BP', 'BP.L', 488.75, null, -14.3), H('Shell', 'Shell', 'SHEL.L', 540.0, null, 40.0), H('National Grid', 'National Grid', 'NG.L', 433.3, null, -3.05), H('GSK', 'GSK', 'GSK.L', 501.45, null, 18.9), H('Diageo', 'Diageo', 'DGE.L', 450.0, null, -60.0)] },
]

function page(set, rows, cutTop, cutBottom) {
  const dark = set.theme === 'dark', bg = dark ? '#0f1318' : '#ffffff', fg = dark ? '#e8edf2' : '#14181c', mut = dark ? '#8a96a3' : '#5b6670', line = dark ? '#222a33' : '#e3e7eb'
  const cell = (c, h) => c === 'value' ? `<b>${gbp(h.value)}</b>` : c === 'shares' ? `<span>${h.shares} sh</span>` : c === 'pl' ? `<span style="color:${h.pl < 0 ? '#e5484d' : '#2fa56b'}">${gbp(h.pl, true)}</span>` : `<span>${h.weightPct.toFixed(2)}%</span>`
  const body = rows.map((h, i) => {
    const row = `<div class="r"><div class="n">${h.shown}</div><div class="c">${set.cols.map((c) => cell(c, h)).join('')}</div></div>`
    // a row clipped by the screen edge: only its lower (top cut) or upper (bottom cut) part is visible
    if (cutTop && i === 0) return `<div style="height:26px;overflow:hidden"><div style="margin-top:-38px">${row}</div></div>`
    if (cutBottom && i === rows.length - 1) return `<div style="height:26px;overflow:hidden">${row}</div>`
    return row
  }).join('')
  return `<html><body style="margin:0;background:${bg};color:${fg};font:15px system-ui,sans-serif;width:390px">
<style>.r{display:flex;justify-content:space-between;align-items:center;padding:14px 16px;border-bottom:1px solid ${line};height:62px;box-sizing:border-box}.n{font-weight:600;max-width:150px}.c{display:flex;gap:14px;text-align:right}.c b{font-size:16px}</style>
<div style="padding:18px 16px 8px"><div style="color:${mut};font-size:12px">${set.platform}</div><div style="font-size:20px;font-weight:700">${set.title}</div><div style="font-size:26px;font-weight:700;margin-top:4px">${gbp(set.accountValue)}</div></div>${body}</body></html>`
}

;(async () => {
  const { chromium } = require('playwright')
  fs.mkdirSync(OUT, { recursive: true })
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 390, height: 700 }, deviceScaleFactor: 2 })
  const truth = []
  for (const set of SETS) {
    const shots = set.pair ? [{ rows: set.rows.slice(0, 4), cutBottom: false }, { rows: set.rows.slice(2), cutTop: false }] : [{ rows: set.rows }]
    const files = []
    for (let i = 0; i < shots.length; i++) {
      // the paired shots also show a half row at the edge, which the prompt says to skip, so it is NOT in the truth
      const extra = set.pair ? (i === 0 ? [H('Rio Tinto', 'Rio Tinto', 'RIO.L', 999.99, null, 1.11)] : [H('Barclays', 'Barclays', 'BARC.L', 888.88, null, 2.22)]) : []
      const rows = i === 0 && set.pair ? [...shots[i].rows, ...extra] : i === 1 && set.pair ? [...extra, ...shots[i].rows] : shots[i].rows
      await pg.setContent(page(set, rows, set.pair && i === 1, set.pair && i === 0))
      const f = `${set.id}${set.pair ? '-' + (i + 1) : ''}.png`
      await pg.locator('body').screenshot({ path: path.join(OUT, f) }); files.push(f)
    }
    truth.push({ id: set.id, images: files, portfolio: set.title, platform: set.platform, accountValue: set.accountValue, currency: 'GBP',
      holdings: set.rows.map(({ name, ticker, value, shares, pl, weightPct }) => ({ name, ticker, value, shares: set.cols.includes('shares') ? shares : null, pl: set.cols.includes('pl') ? pl : null, weightPct: set.cols.includes('weightPct') ? weightPct : null })) })
  }
  await b.close()
  fs.writeFileSync(path.join(OUT, 'truth.json'), JSON.stringify(truth, null, 2) + '\n')
  console.log('wrote', truth.length, 'samples to', OUT)
})()
