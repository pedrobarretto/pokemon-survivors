// Builds the WAV-160 measurement chart (canvases and canvas MB over 10 min, before vs after) as HTML and PNG.
// Usage: REPO=... node chart.mjs <before.jsonl> <after.jsonl> <out.html> <out.png>
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const require = createRequire(`${process.env.REPO}/package.json`)
const { chromium } = require('playwright')
const [beforePath, afterPath, outHtml, outPng] = process.argv.slice(2)
const read = (p) => readFileSync(p, 'utf8').trim().split('\n').map((l) => JSON.parse(l))
const before = read(beforePath)
const after = read(afterPath)

const W = 760, H = 250, L = 52, R = 120, T = 16, B = 34
const panel = (title, key, cap, capLabel, unit) => {
  const maxY = Math.max(cap * 1.15, ...before.map((s) => s[key]), ...after.map((s) => s[key]))
  const yMax = Math.ceil(maxY / (unit === 'MB' ? 5 : 25)) * (unit === 'MB' ? 5 : 25)
  const x = (t) => L + (t / 600) * (W - L - R)
  const y = (v) => T + (1 - v / yMax) * (H - T - B)
  const ticks = []
  const step = unit === 'MB' ? 5 : 50
  for (let v = 0; v <= yMax; v += step) ticks.push(v)
  const line = (data, cls) => `<polyline class="${cls}" points="${data.map((s) => `${x(s.t).toFixed(1)},${y(s[key]).toFixed(1)}`).join(' ')}"/>`
  const dots = (data, cls, name) => data.map((s) => `<circle class="hit" cx="${x(s.t).toFixed(1)}" cy="${y(s[key]).toFixed(1)}" r="7"><title>${name} · ${s.t}s: ${s[key]} ${unit} · ${s.projectiles} projéteis</title></circle>`).join('')
  const lastB = before.at(-1), lastA = after.at(-1)
  return `<figure><figcaption>${title}</figcaption><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}">
  ${ticks.map((v) => `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text class="tick" x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join('')}
  ${[0, 120, 240, 360, 480, 600].map((t) => `<text class="tick" x="${x(t)}" y="${H - 12}" text-anchor="middle">${t / 60} min</text>`).join('')}
  <line class="cap" x1="${L}" x2="${W - R}" y1="${y(cap)}" y2="${y(cap)}"/>
  <text class="cap-label" x="${W - R + 6}" y="${y(cap) + 4}">${capLabel}</text>
  ${line(before, 'before')}${line(after, 'after')}
  <text class="direct" x="${W - R + 6}" y="${y(lastB[key]) + 4}">antes</text>
  <text class="direct" x="${W - R + 6}" y="${y(lastA[key]) + 4}">depois</text>
  ${dots(before, 'before', 'antes')}${dots(after, 'after', 'depois')}
  </svg></figure>`
}
const stat = (data, key) => ({ avg: (data.reduce((a, s) => a + s[key], 0) / data.length).toFixed(1), max: Math.max(...data.map((s) => s[key])) })
const row = (label, k, unit) => {
  const b = stat(before, k), a = stat(after, k)
  return `<tr><td>${label}</td><td>${b.avg} / ${b.max}${unit}</td><td>${a.avg} / ${a.max}${unit}</td></tr>`
}
const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>WAV-160 medição</title>
<style>
:root { --surface-1:#fff; --text-primary:#1a1a1a; --text-secondary:#6b6b6b; --grid:#e6e6e6; --series-1:#257de0; --series-2:#f47230; --cap:#8a8a8a; }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { --surface-1:#191919; --text-primary:#efefef; --text-secondary:#9c9c9c; --grid:#2c2c2c; --series-1:#338ced; --series-2:#e76624; --cap:#8a8a8a; } }
body { margin:0; padding:16px; background:var(--surface-1); color:var(--text-primary); font:14px/1.4 system-ui,sans-serif; max-width:800px; }
h1 { font-size:18px; margin:0 0 4px } p { color:var(--text-secondary); margin:0 0 12px }
figure { margin:0 0 12px } figcaption { font-weight:600; margin-bottom:4px } svg { width:100%; height:auto; display:block }
.grid { stroke:var(--grid); stroke-width:1 } .tick, .cap-label { fill:var(--text-secondary); font-size:11px } .direct { fill:var(--text-primary); font-size:12px }
.cap { stroke:var(--cap); stroke-width:1.5; stroke-dasharray:5 4 }
polyline { fill:none; stroke-width:2; stroke-linejoin:round } .before { stroke:var(--series-2) } .after { stroke:var(--series-1) }
.hit { fill:transparent } .hit:hover { fill:var(--text-secondary); fill-opacity:.3 }
.legend { display:flex; gap:16px; margin-bottom:8px; color:var(--text-secondary) } .sw { display:inline-block; width:14px; height:3px; border-radius:2px; vertical-align:middle; margin-right:6px }
table { border-collapse:collapse; margin-top:8px } td, th { padding:4px 12px 4px 0; text-align:left } th { color:var(--text-secondary); font-weight:500 }
</style></head><body>
<h1>WAV-160: canvases em pesadelo, onda de chefe, &gt;200 projéteis</h1>
<p>Emulação de iPad Safari (Playwright "iPad Pro 11", 834×1194 @2x, toque). Blacephalon desperto, pesadelo, um chefe com barra de HP sempre em campo (trocado a cada minuto), horda e cuspidores repostos, 10 min, amostra a cada 5 s de <code>ps.canvases()</code>.</p>
<div class="legend"><span><span class="sw" style="background:var(--series-2)"></span>antes (release/2026-11-30)</span><span><span class="sw" style="background:var(--series-1)"></span>depois (WAV-160)</span><span><span class="sw" style="background:var(--cap)"></span>teto do perfil compacto</span></div>
${panel('Canvases guardados pelos caches', 'canvases', 150, 'teto 150', '')}
${panel('MB de canvas guardados', 'mb', 24, 'teto 24 MB', 'MB')}
<table><tr><th>média / máx</th><th>antes</th><th>depois</th></tr>${row('canvases', 'canvases', '')}${row('MB de canvas', 'mb', ' MB')}${row('projéteis', 'projectiles', '')}</table>
</body></html>`
writeFileSync(outHtml, html)
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 832, height: 900 }, deviceScaleFactor: 2, colorScheme: 'light' })
await page.goto(`file://${outHtml}`)
await page.screenshot({ path: outPng, fullPage: true })
await browser.close()
