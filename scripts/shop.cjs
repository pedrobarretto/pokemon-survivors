// Usage: node shop.cjs <outdir> <device: android|iphone|desktop> <tag>
const pw = require('/home/pedro/.t3/worktrees/pokemon-survivors/pedro-wav-165-rastros-t-d3e62d0cdc473c03/node_modules/playwright')
const [OUT, DEV, TAG] = process.argv.slice(2)
const COLORS = { heart: ['#e83878', '#ffc0d8', '#f870a8', '#c02050', '#f898b8'], rainbow: ['#e83838', '#f89030', '#f8d830', '#48c048', '#3888f0', '#8850d0'], star: ['#f8d030', '#a8d8f8', '#f8a8e0'] }
;(async () => {
  const engine = pw.chromium
  const opts = DEV === 'android' ? pw.devices['Pixel 7'] : DEV === 'iphone' ? pw.devices['iPhone 14'] : { viewport: { width: 1440, height: 900 } }
  const browser = await engine.launch()
  const ctx = await browser.newContext({ ...opts, recordVideo: { dir: `${OUT}/video-${DEV}-${TAG}`, size: opts.viewport } })
  const page = await ctx.newPage()
  await page.goto('http://localhost:5178/')
  await page.waitForFunction(() => window.ps, null, { timeout: 60000 })
  await page.waitForTimeout(2500)
  await page.evaluate(() => { ps.gems('fake', 1250); ps.boutique('open') })
  await page.waitForTimeout(3000)
  const count = (colors) => page.evaluate((colors) => {
    const rgb = colors.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)))
    return [...document.querySelectorAll('.gem-stage-canvas')].map((cv) => {
      const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data
      let n = 0
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 0 && rgb.some(([r, g, b]) => Math.abs(d[i] - r) < 3 && Math.abs(d[i + 1] - g) < 3 && Math.abs(d[i + 2] - b) < 3)) n++
      return n
    })
  }, colors)
  const sample = async (colors, label) => {
    const frames = []
    for (let i = 0; i < 12; i++) { frames.push(await count(colors)); await page.waitForTimeout(150) }
    console.log(label, JSON.stringify(frames))
  }
  // Today's vitrine pick (a trail) and the main stage.
  const vit = page.locator('.gem-vitrine-item').first()
  await vit.scrollIntoViewIfNeeded()
  await sample([...COLORS.rainbow, ...COLORS.star, ...COLORS.heart], 'vitrine (all trail colors), per stage canvas:')
  await vit.screenshot({ path: `${OUT}/${DEV}-${TAG}-vitrine.png` })
  // Pick Heart Trail in the catalog: the big stage tries it on.
  const heart = page.locator('.gem-item', { hasText: 'Heart Trail' }).first()
  if (await heart.count()) {
    await heart.scrollIntoViewIfNeeded()
    await heart.click()
    await page.waitForTimeout(1500)
    const st = page.locator('.gem-try, .gem-stage:not(.vitrine)').first()
    await st.scrollIntoViewIfNeeded()
    await sample(COLORS.heart, 'heart trail chosen, per stage canvas:')
    await st.screenshot({ path: `${OUT}/${DEV}-${TAG}-heart-stage.png` })
  } else console.log('no Heart Trail card found')
  // The Look tab: one big stage, the worn look.
  await page.locator('.boutique-page.locker').click()
  await page.waitForTimeout(1500)
  await page.screenshot({ path: `${OUT}/${DEV}-${TAG}-look-tab.png` })
  await ctx.close()
  await browser.close()
})()
