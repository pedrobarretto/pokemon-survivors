// Usage: node realm.cjs <outdir> <device> <tag>
const pw = require('/home/pedro/.t3/worktrees/pokemon-survivors/pedro-wav-165-rastros-t-d3e62d0cdc473c03/node_modules/playwright')
const [OUT, DEV, TAG] = process.argv.slice(2)
const HEART = ['#e83878', '#ffc0d8', '#f870a8', '#c02050', '#f898b8']
;(async () => {
  const opts = DEV === 'android' ? pw.devices['Pixel 7'] : DEV === 'iphone' ? pw.devices['iPhone 14'] : { viewport: { width: 1440, height: 900 } }
  const browser = await pw.chromium.launch()
  const ctx = await browser.newContext({ ...opts, recordVideo: { dir: `${OUT}/video-${DEV}-${TAG}-realm`, size: opts.viewport } })
  const page = await ctx.newPage()
  page.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 200)))
  await page.goto('http://localhost:5178/')
  await page.waitForFunction(() => window.ps, null, { timeout: 60000 })
  await page.waitForTimeout(2500)
  await page.evaluate(() => { ps.gems('fake', 1250); ps.gems('own', 'heartTrail'); ps.boutique('open') })
  await page.waitForTimeout(2500)
  const card = page.locator('.gem-item', { hasText: 'Heart Trail' }).first()
  await card.scrollIntoViewIfNeeded(); await card.click(); await page.waitForTimeout(800)
  const wear = page.locator('.gem-info button', { hasText: /^(Wear|Equip)/ }).first()
  if (await wear.count()) { await wear.click(); await page.waitForTimeout(800) }
  console.log('equipped:', await page.evaluate(() => JSON.stringify(ps.gems().look)))
  await page.evaluate(() => ps.realm('local'))
  await page.waitForTimeout(9000)
  const count = () => page.evaluate((colors) => {
    const rgb = colors.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)))
    const cv = [...document.querySelectorAll('canvas')].filter((c) => c.width > 0).sort((a, b) => b.width * b.height - a.width * a.height)[0]
    const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data
    let n = 0
    for (let i = 0; i < d.length; i += 4) if (rgb.some(([r, g, b]) => d[i] === r && d[i + 1] === g && d[i + 2] === b)) n++
    return n
  }, HEART)
  const still = []
  for (let i = 0; i < 4; i++) { still.push(await count()); await page.waitForTimeout(150) }
  const walk = []
  for (const key of ['ArrowRight', 'ArrowDown', 'ArrowLeft']) {
    await page.keyboard.down(key)
    for (let i = 0; i < 6; i++) { walk.push(await count()); await page.waitForTimeout(130) }
    if (key === 'ArrowDown') await page.screenshot({ path: `${OUT}/${DEV}-${TAG}-realm.png` })
    await page.keyboard.up(key)
  }
  console.log('realm still:', JSON.stringify(still), 'walking:', JSON.stringify(walk))
  await ctx.close(); await browser.close()
})()
