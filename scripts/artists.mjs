// Writes src/data/spriteArtists.generated.json: every artist CREDITS.md names for a sprite or a portrait, with the
// link it gives them, for the Laboratório's Ateliê (`src/ui/lab.ts`). Names and links are copied as they are there,
// the most credited first. Left out: "Anonymous" (nobody to name) and our own palette swaps.
// Usage: npm run artists (`npm run credits` runs it too).
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const ROOT = new URL('..', import.meta.url).pathname
const OUT = join(ROOT, 'src/data/spriteArtists.generated.json')

const rows = (await readFile(join(ROOT, 'CREDITS.md'), 'utf8')).split('\n').filter((line) => /^\| \d/.test(line))
/** Artist name -> the link beside it (null without one) and in how many rows it's credited. */
const artists = new Map()
for (const row of rows) {
  // | number | Pokémon | sprite artists | portrait artists |
  const cells = row.slice(2, -2).split(' | ').slice(2)
  for (const cell of cells) {
    if (cell === '—' || cell.startsWith('Pokémon Survivors (')) continue
    for (const credit of cell.split(', ')) {
      const linked = credit.match(/^\[(.+)\]\((https?:\/\/.+)\)/)
      // A note after a name ("shared on Discord as…", "recolored to…") is about that row, not the name.
      const name = (linked ? linked[1] : credit.replace(/ \(.*$/, '')).replace(/\\(.)/g, '$1')
      if (name === 'Anonymous') continue
      const known = artists.get(name) ?? { url: null, credits: 0 }
      artists.set(name, { url: known.url ?? linked?.[2] ?? null, credits: known.credits + 1 })
    }
  }
}

const list = [...artists].sort(([a, x], [b, y]) => y.credits - x.credits || (a < b ? -1 : 1)).map(([name, { url }]) => (url ? { name, url } : { name }))
await writeFile(OUT, `[\n${list.map((a) => `  ${JSON.stringify(a)}`).join(',\n')}\n]\n`)
console.log(`Wrote ${OUT} (${list.length} artists)`)
