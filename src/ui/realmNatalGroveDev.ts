import type { Dir8 } from '../engine/math'
import { context2d, createCanvas } from '../engine/pixelart'
import { GROVE_HOST } from '../render/realmLayout'
import { realmWinter } from '../render/realmNatalArt'
import { drawSudowoodoDress, groveWorn, trailLights } from '../render/realmNatalGrove'
import { GROVE_PIECES, GROVE_PRESENTS } from '../render/realmNatalGroveLayout'
import { drawPokemon, loadSpecies } from '../render/sprites'

/**
 * `ps.grove` (dev builds): Natal 2026's Christmas grove on the Realm's trail.
 * Stage the day first (`ps.natal('2026-12-14')`, `ps.realm('local')`,
 * `ps.realm('room', 'trail')`) and the dress with `ps.realmNatal`
 * (`('night', true)`, `('eve', true)` the Festa de Natal's extras,
 * `('depth', 1)` the deep snow's pieces). No argument prints what stands today
 * (pieces, presents, lights, the exterior the entrance's wreath follows);
 * `('sudowoodo')` resolves a PNG data URL of Sudowoodo dressed in its eight
 * directions (`('sudowoodo', 8)` at that scale), to check the dress wherever
 * it's read from its sprite. The entrance follows your base's exterior: change
 * it in `ps.base()` (the editor's exterior picker) and walk back to the trail.
 */
export const groveDev = async (what?: 'sudowoodo', value?: number) => {
  if (what === 'sudowoodo') {
    const scale = Math.max(1, Math.min(12, Math.round(value ?? 6)))
    const s = await loadSpecies(GROVE_HOST.dex)
    const cell = { w: 44, h: 60 }
    const small = createCanvas(cell.w * 8, cell.h)
    const g = context2d(small)
    g.fillStyle = '#e6eef8'
    g.fillRect(0, 0, small.width, small.height)
    for (let dir = 0; dir < 8; dir++) {
      const x = dir * cell.w + cell.w / 2
      const y = cell.h - 10
      drawPokemon(g, s, 'Idle', dir as Dir8, 0, x, y)
      drawSudowoodoDress(g, dir as Dir8, x, y, 0)
    }
    const big = createCanvas(small.width * scale, small.height * scale)
    const b = context2d(big)
    b.imageSmoothingEnabled = false
    b.drawImage(small, 0, 0, big.width, big.height)
    return big.toDataURL('image/png')
  }
  const standing = (p: { eve?: true; deep?: number }) => (!p.eve || realmWinter.eve) && (p.deep === undefined || realmWinter.depth >= p.deep)
  return {
    winter: realmWinter.on,
    night: realmWinter.night,
    eve: realmWinter.eve,
    depth: realmWinter.depth,
    exterior: groveWorn(),
    pieces: GROVE_PIECES.filter(standing).length,
    presents: GROVE_PRESENTS.filter(standing).length,
    lights: trailLights().length,
  }
}
