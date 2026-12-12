import { describe, expect, it } from 'vitest'
import { NATAL_ICONS, PRESENT_COLORS, PRESENT_ICON } from './data/natalIcons'

const files = new Set(Object.keys(import.meta.glob('../public/assets/items/*.png')).map((path) => path.slice(path.indexOf('/assets/') + 8)))
const icons = Object.entries(NATAL_ICONS)

describe("Natal 2026's item icons", () => {
  it('has the picture of every icon', () => {
    expect(icons.filter(([, def]) => !files.has(def.file)).map(([id]) => id)).toEqual([])
  })

  it('names each file after its icon, so no two share one', () => {
    expect(icons.filter(([id, def]) => def.file !== `items/${id}.png`).map(([id]) => id)).toEqual([])
  })

  it('has the colors of every drawn present, the currency among them', () => {
    // The presents are drawn from their colors; the wreath, the other drawn icon, has its own art in the script.
    const drawn = icons.filter(([, def]) => def.source === 'drawn' && def.group === 'present').map(([id]) => id)
    expect(Object.keys(PRESENT_COLORS).sort()).toEqual(drawn.sort())
    expect(drawn).toContain(PRESENT_ICON)
    expect(icons.filter(([, def]) => def.source === 'drawn' && def.group !== 'present').map(([id]) => id)).toEqual(['wreath'])
  })
})
