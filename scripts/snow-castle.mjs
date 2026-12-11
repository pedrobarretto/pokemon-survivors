// Natal 2026's snow castle on the Poké Realm's pier: the sandcastle's own
// art with its sand turned to snow (the bucket, the spade and the flag keep
// their colors), so it stands on the same canvas and feet.
// `node scripts/snow-castle.mjs` writes public/assets/realm/sandcastle-snow.png.
import { writeFile } from 'node:fs/promises'
import { readPng, writePng } from './png.mjs'

const src = await readPng('public/assets/realm/sandcastle.png')
// Snow, darkest first: the shade under a ledge, the walls in shadow, the walls, the lit faces.
const RAMP = [[104, 130, 172], [150, 176, 212], [196, 214, 236], [228, 238, 249], [255, 255, 255]]
const out = Buffer.from(src.rgba)
for (let i = 0; i < out.length; i += 4) {
  const [r, g, b, a] = [out[i], out[i + 1], out[i + 2], out[i + 3]]
  if (a === 0) continue
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  // Sand: warm (red over green over blue) and not the outline's near black.
  const warm = r >= g && g > b && max - min > 14 && !(r > 150 && g < 90)
  // The door and the window, dark in the sand: deep shade in the snow.
  if (warm && max > 40 && max <= 110) {
    out[i] = 70
    out[i + 1] = 92
    out[i + 2] = 136
    continue
  }
  // Sand: warm (red over green over blue) and not the outline's near black.
  if (!warm || max <= 110 || r - b >= 150) continue
  const light = (0.3 * r + 0.59 * g + 0.11 * b) / 255
  const step = RAMP[Math.max(0, Math.min(RAMP.length - 1, Math.floor((light - 0.3) / 0.11)))]
  out[i] = step[0]
  out[i + 1] = step[1]
  out[i + 2] = step[2]
}
await writeFile('public/assets/realm/sandcastle-snow.png', writePng(src.width, src.height, out))
