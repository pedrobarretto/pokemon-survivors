// WAV-160 measurement: a nightmare Legend run with Blacephalon in a boss wave, >200 projectiles,
// on Playwright's "iPad Pro 11" profile (Safari UA, touch, DPR 2). Samples the canvases the caches
// hold (`ps.canvases()`) every 10 s. Usage: node measure.mjs <label> <minutes> <outDir> [port] [video]
import { createRequire } from 'node:module'
import { mkdirSync, writeFileSync, appendFileSync } from 'node:fs'
const repo = process.env.REPO
const require = createRequire(`${repo}/package.json`)
const { chromium, devices } = require('playwright')

const [label = 'run', minutes = '10', outDir = '.', port = '5176', video = ''] = process.argv.slice(2)
mkdirSync(outDir, { recursive: true })
const logPath = `${outDir}/${label}.jsonl`
writeFileSync(logPath, '')

const browser = await chromium.launch({ args: ['--enable-precise-memory-info'] })
const ctx = await browser.newContext({ ...devices['iPad Pro 11'], ...(video && { recordVideo: { dir: video, size: { width: 417, height: 597 } } }) })
const page = await ctx.newPage()
page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 200)))
await page.goto(`http://localhost:${port}/`)
await page.waitForFunction(() => window.ps, null, { timeout: 120000 })
await page.waitForTimeout(3000)

await page.evaluate(() => {
  ps.captureAll()
  const s = JSON.parse(localStorage.getItem('ps:save'))
  s.difficulty = 'nightmare'
  localStorage.setItem('ps:save', JSON.stringify(s))
  ps.legend('blacephalon')
})
const settle = async () => {
  for (let i = 0; i < 40; i++) {
    const ph = await page.evaluate(() => ps.run()?.game?.phase ?? null)
    if (ph === 'playing') return true
    if (ph) { await page.keyboard.press('ArrowDown').catch(() => {}); await page.keyboard.press('Enter').catch(() => {}) }
    await page.waitForTimeout(1000)
  }
  return false
}
await page.waitForFunction(() => ps.run()?.game, null, { timeout: 120000 })
await page.waitForTimeout(1500)
console.log('settled', await settle())

const setup = await page.evaluate(() => {
  const g = ps.run().game
  ps.awaken()
  return { difficulty: g.difficulty, legend: g.player.legend?.id ?? null, phase: g.phase }
})
console.log('setup', setup)
await page.waitForTimeout(1500)
console.log('settled', await settle())
await page.evaluate(() => {
  const g = ps.run().game
  for (const id of ['mindBlown', 'ember', 'hex', 'willOWisp', 'fireSpin', 'shadowClaw', 'flameCharge', 'snarl', 'flamethrower', 'heatWave', 'swift', 'pinMissile', 'rockBlast', 'iceShard', 'waterShuriken', 'magicalLeaf', 'icicleSpear'])
    try { ps.learn(id, 8) } catch {}
  for (const m of g.player.moves) m.level = 8
  g.time = 355
  // The page keeps the run going on its own: never dies, never levels up, a boss always in, a crowd to shoot.
  const bosses = ['snorlax', 'entei', 'zapdos', 'regirock', 'suicune', 'moltres', 'registeel', 'raikou', 'articuno', 'regice', 'onix']
  let next = 0
  let lastBoss = 0
  window.__frames = 0
  const count = () => { window.__frames++; requestAnimationFrame(count) }
  requestAnimationFrame(count)
  // No level-ups: their pick screens hold the fight.
  setInterval(() => {
    const g = ps.run()?.game
    if (!g) return
    g.player.xp = 0
    g.player.xpNext = 1e12
    g.player.hp = g.player.stats.maxHp
    g.player.iframes = 5
  }, 100)
  setInterval(() => {
    const r = ps.run()
    if (!r) return
    const g = r.game
    g.player.hp = g.player.stats.maxHp; g.player.iframes = 5
    g.player.xp = 0
    const now = performance.now()
    const boss = g.enemies.find((e) => e.id === g.bossId)
    if (!boss || now - lastBoss > 60000) {
      try { ps.boss(bosses[next++ % bosses.length]) } catch (e) { console.warn(e) }
      lastBoss = now
    }
    const b = g.enemies.find((e) => e.id === g.bossId)
    if (b && b.hp < b.maxHp * 0.3) b.hp = b.maxHp * 0.6
    // A crowd that lasts: the horde's foes heal back to half, so the moves keep finding targets.
    for (const e of g.enemies) if (e.id !== g.bossId && e.hp < e.maxHp * 0.5) e.hp = e.maxHp * 0.5
    if (g.enemies.length < 200) ps.spawn(['rattata', 'zubat', 'geodude', 'gastly'][Math.floor(now / 1000) % 4], 40)
    // Spitters keep the shots coming: the projectile count (attacks + hazards) stays past 200.
    if (g.attacks.length + g.hazards.length < 220 && Math.floor(now / 1000) % 3 === 0) ps.spitter(undefined, 6)
  }, 1000)
})

if (video) await page.evaluate(() => {
  const hud = document.createElement('div')
  hud.style.cssText = 'position:fixed;left:8px;bottom:120px;z-index:99999;background:rgba(0,0,0,.75);color:#fff;font:bold 15px monospace;padding:6px 10px;border-radius:6px;pointer-events:none;white-space:pre'
  document.body.append(hud)
  setInterval(() => {
    const c = ps.canvases()
    const g = ps.run()?.game
    hud.textContent = `canvases ${c.total.canvases} / ${c.budget?.canvases ?? '-'}\nMB ${(c.total.bytes / 1048576).toFixed(1)} / ${c.budget ? (c.budget.bytes / 1048576).toFixed(0) : '-'}\nprojéteis ${g ? g.attacks.length + g.hazards.length : '-'}`
  }, 500)
})
const t0 = Date.now()
let lastFrames = 0
let lastAt = Date.now()
const end = t0 + Number(minutes) * 60_000
let shot = 0
const samples = []
while (Date.now() < end) {
  // Pick screens (a chest, a ball): the first card, within a second or so.
  for (let i = 0; i < 5; i++) {
    await page.waitForTimeout(1000)
    const phase = await page.evaluate(() => ps.run()?.game?.phase ?? null)
    if (phase && phase !== 'playing') await settle()
  }
  const s = await page.evaluate(() => {
    const r = ps.run()
    const g = r?.game
    const c = ps.canvases()
    return {
      time: g ? Math.round(g.time) : null,
      phase: g?.phase ?? null,
      canvases: c.total.canvases,
      mb: +(c.total.bytes / 1048576).toFixed(2),
      projectiles: g ? g.attacks.length + g.hazards.length : null,
      enemies: g?.enemies.length ?? null,
      boss: g?.enemies.find((e) => e.id === g.bossId)?.kind ?? null,
      lean: ps.quality().drawing,
      pressed: c.room?.pressed ?? null,
      checks: c.checks ?? null,
      frames: window.__frames,
      heap: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
      top: c.by.map((h) => `${h.canvases}/${(h.bytes / 1048576).toFixed(2)}MB ${h.at.replace(/^at\s+/, '').replace(/https?:\/\/[^/]+\//, '').replace(/\?[^:]*/, '')}`),
    }
  })
  const now = Date.now()
  s.t = Math.round((now - t0) / 1000)
  s.fps = Math.round(((s.frames - lastFrames) * 1000) / (now - lastAt))
  lastFrames = s.frames
  lastAt = now
  delete s.frames
  samples.push(s)
  if (process.env.SHOTS && shot++ < 3) await page.screenshot({ path: `${outDir}/${label}-${shot}.png` })
  appendFileSync(logPath, JSON.stringify(s) + '\n')
  console.log(`${s.t}s run ${s.time}s ${s.phase} canv ${s.canvases} ${s.mb}MB proj ${s.projectiles} en ${s.enemies} boss ${s.boss} fps ${s.fps} ${s.lean} pressed ${s.pressed} sheds ${s.checks?.sheds}/${s.checks?.checks} ms ${s.checks?.ms?.toFixed(0)}`)
}
const max = (k) => Math.max(...samples.map((s) => s[k]))
const avg = (k) => +(samples.reduce((a, s) => a + s[k], 0) / samples.length).toFixed(1)
const summary = { label, samples: samples.length, canvases: { avg: avg('canvases'), max: max('canvases') }, mb: { avg: avg('mb'), max: max('mb') }, projectiles: { avg: avg('projectiles'), max: max('projectiles') }, last: samples.at(-1) }
writeFileSync(`${outDir}/${label}.summary.json`, JSON.stringify(summary, null, 2))
console.log(JSON.stringify(summary))
await ctx.close()
await browser.close()
