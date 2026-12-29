// The icons of the held items drawn for the game (WAV-53): Scope Lens, Rocky
// Helmet and Razor Fang, our own pixel art in the size and shading of the
// other items', into `public/assets/items/<id>.png`. `node scripts/item-icons.mjs`
// (`-- --only razorFang` makes one). The Shell Bell's was already there.
import { writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { writePng } from './png.mjs'

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public/assets/items')

/** Each icon: its ink by letter (`o` the outline) and its rows, all as wide as there are rows. */
const ICONS = {
  // A brass-rimmed magnifier: glass lit from the top left with a red crosshair (the Wide Lens has none), a red grip.
  scopeLens: {
    ink: { o: '#302830', a: '#f8e8a0', b: '#d8a840', c: '#987020', g: '#f0ffff', h: '#a8e0f8', i: '#68b0e0', j: '#4080b8', r: '#f07860', s: '#c83830', t: '#882028' },
    rows: [
      '......oooooo........',
      '....ooabaabcoo......',
      '...oabbooooobbo.....',
      '..oabohhrhhioobo....',
      '..obohghrhhiiobo....',
      '.oaohgghrhiiijoco...',
      '.oboggghrhiiijobo...',
      '.oarrrrrsrrrrroco...',
      '.obohhhhriiiijoco...',
      '.obohhhiriiijjoco...',
      '.oaohhiiriijjjoco...',
      '..obohiirijjjobo....',
      '..obboiirjjjobco....',
      '...occbooooobbooo...',
      '....ooccbbccoosbbo..',
      '......oooooo.orrsso.',
      '..............orssto',
      '...............ossto',
      '................ooo.',
      '....................',
    ],
  },
  // A round helmet of rough stone with three blunt spikes and a dark visor.
  rockyHelmet: {
    ink: { o: '#302820', a: '#f0dcb8', b: '#d0a878', c: '#a87848', d: '#785030', e: '#503420', v: '#282028', w: '#584858' },
    rows: [
      '.........oo.........',
      '........oabo........',
      '........oaco........',
      '..oo...oabbdo...oo..',
      '..oao.ooabbdoo.obo..',
      '..oaboaaabbbccobdo..',
      '...obaaabbbbbccdo...',
      '...oaaabbcbbbbcdo...',
      '..oaaabbbbbbcbbcdo..',
      '..oabbbcbbbbbbbcdo..',
      '.oaabbbbbbbbbbbccdo.',
      '.oabbcbbbbbcbbbccdo.',
      '.oabbbbbbbbbbbcccdo.',
      '.obbbooooooooooccdo.',
      '.obbowwvvvvvvvvocdo.',
      '.obbovvvvvvvvvvocdo.',
      '.obcoovvvvvvvvoodeo.',
      '..occcoooooooocddo..',
      '...ooddddddddddoo...',
      '.....oooooooooo.....',
    ],
  },
  // A single curved fang, ivory, its root still red.
  razorFang: {
    ink: { o: '#302830', a: '#ffffff', b: '#f0e8d0', c: '#d0c098', d: '#988860', r: '#f08070', s: '#c84040', t: '#802830' },
    rows: [
      '...ooooo............',
      '..orrrssoo..........',
      '.orrrssssto.........',
      '.orrssssstto........',
      '.osoossosstto.......',
      '.ooaaooaoossto......',
      '..oaaabbbooooo......',
      '..oaaabbbbbcco......',
      '..oaaaabbbbccdo.....',
      '...oaaabbbbbcdo.....',
      '...oaaaabbbbccdo....',
      '....oaaabbbbbcdo....',
      '....oaaaabbbbccdo...',
      '.....oaaabbbbbcdo...',
      '......oaaabbbbccdo..',
      '.......oaaabbbbcdo..',
      '........ooaabbbccdo.',
      '..........ooabbbcdo.',
      '............oooabcdo',
      '...............ooooo',
    ],
  },
}

const rgb = (hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16))

/** An icon's rows as a square of RGBA bytes. */
const drawn = (id) => {
  const { ink, rows } = ICONS[id]
  const size = rows.length
  const out = new Uint8Array(size * size * 4)
  rows.forEach((row, y) => {
    if (row.length !== size) throw new Error(`${id} row ${y}: ${row.length} wide, not ${size}`)
    for (let x = 0; x < size; x++) {
      if (row[x] === '.') continue
      if (!ink[row[x]]) throw new Error(`${id} row ${y}: no ink '${row[x]}'`)
      out.set([...rgb(ink[row[x]]), 255], (y * size + x) * 4)
    }
  })
  return { size, out }
}

const only = process.argv.indexOf('--only')
for (const id of only > 0 ? [process.argv[only + 1]] : Object.keys(ICONS)) {
  const { size, out } = drawn(id)
  await writeFile(join(OUT, `${id}.png`), writePng(size, size, out))
  console.log(`${id}.png ${size}x${size}`)
}
