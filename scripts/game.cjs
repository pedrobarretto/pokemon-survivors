// Usage: node game.cjs <outdir> <device> <tag> <mode: run|arena|coop> [trail]
const pw = require('/home/pedro/.t3/worktrees/pokemon-survivors/pedro-wav-165-rastros-t-d3e62d0cdc473c03/node_modules/playwright')
const [OUT, DEV, TAG, MODE, TRAIL = 'heartTrail'] = process.argv.slice(2)
const COLORS = { heartTrail: ['#e83878', '#ffc0d8', '#f870a8', '#c02050', '#f898b8'], rainbowTrail: ['#e83838', '#f89030', '#f8d830', '#48c048', '#3888f0', '#8850d0'], starTrail: ['#f8d030', '#a8d8f8', '#f8a8e0'] }
;(async () => {
  const engine = pw.chromium
  const opts = DEV === 'android' ? pw.devices['Pixel 7'] : DEV === 'iphone' ? pw.devices['iPhone 14'] : { viewport: { width: 1440, height: 900 } }
  const browser = await engine.launch()
  const ctx = await browser.newContext({ ...opts, recordVideo: { dir: `${OUT}/video-${DEV}-${TAG}-${MODE}`, size: opts.viewport } })
  const page = await ctx.newPage()
  page.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 200)))
  await page.goto('http://localhost:5178/')
  await page.waitForFunction(() => window.ps, null, { timeout: 60000 })
  await page.waitForTimeout(2500)
  if (MODE === 'run') await page.evaluate(() => ps.startRun('charmander'))
  else if (MODE === 'arena') await page.evaluate(() => ps.versus('charmander', 'quick'))
  else if (MODE === 'coop') await page.evaluate(() => ps.coop('create', 1))
  await page.waitForTimeout(MODE === 'coop' ? 4000 : 8000)
  if (MODE === 'coop') { await page.evaluate(() => ps.coop('start')); await page.waitForTimeout(9000) }
  if (MODE === 'arena') await page.waitForTimeout(8000)
  // Close any pick screen (the opening move pick, level-ups) by choosing its first card.
  for (let i = 0; i < 4; i++) {
    const card = page.locator('.levelup .card, .levelup button').first()
    if (await card.count() && await card.isVisible().catch(() => false)) { await card.click().catch(() => {}); await page.waitForTimeout(800) } else break
  }
  if (process.env.Q) await page.evaluate((q) => q === 'safe2' ? ps.safeMode(2) : ps.quality(q), process.env.Q)
  console.log('look:', await page.evaluate((t) => JSON.stringify(ps.look({ trail: t })), TRAIL))
  const count = (colors) => page.evaluate((colors) => {
    const rgb = colors.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)))
    const cv = [...document.querySelectorAll('canvas')].filter((c) => c.width > 0).sort((a, b) => b.width * b.height - a.width * a.height)[0]
    const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data
    let n = 0
    for (let i = 0; i < d.length; i += 4) if (rgb.some(([r, g, b]) => d[i] === r && d[i + 1] === g && d[i + 2] === b)) n++
    return n
  }, colors)
  const still = []
  for (let i = 0; i < 5; i++) { still.push(await count(COLORS[TRAIL])); await page.waitForTimeout(120) }
  await page.keyboard.down('ArrowRight')
  const walk = []
  for (let i = 0; i < 16; i++) {
    if (i === 8) { await page.keyboard.up('ArrowRight'); await page.keyboard.down('ArrowDown') }
    walk.push(await count(COLORS[TRAIL])); await page.waitForTimeout(120)
    if (i === 10) await page.screenshot({ path: `${OUT}/${DEV}-${TAG}-${MODE}${process.env.Q ? '-' + process.env.Q : ''}.png` })
  }
  await page.keyboard.up('ArrowDown')
  const fx = await page.evaluate(() => JSON.stringify(ps.look()?.fx ?? null))
  const lean = await page.evaluate(() => JSON.stringify(ps.look()?.lean))
  console.log(MODE, 'still:', JSON.stringify(still), 'walking:', JSON.stringify(walk), 'fx:', fx, 'lean:', lean)
  await ctx.close()
  await browser.close()
})()
