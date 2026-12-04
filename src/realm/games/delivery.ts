import { playSfx } from '../../engine/audio'
import { context2d, createCanvas, fromStrings, lazy } from '../../engine/pixelart'
import { natalGamesWords } from '../../i18n/natal/minigames'
import { detail } from '../../render/quality'
import { drawPokemon, loadSpecies, sprites } from '../../render/sprites'
import { h } from '../../ui/dom'
import { COUNT_IN, burst, drawCount, drawFx, drawIcon, drawText, plate, secondsLeft, stepFx, textWidth, type Particle, type Popup } from './arcadeKit'
import { DELIVERY, DELIVERY_FEATS, comboMult, deliveryFeats, deliveryPoints, deliverySpeed, fallen, goldEvery, landing, lead, nextChimney, type ChimneyKind } from './delivery.rules'
import type { GameInput, GameRun, SoloCtx, SoloGame } from './frame'
import { gameSheet } from './gameSheet'
import { natalGamesDev } from './natalGames'

/**
 * Entrega Expressa (`MINIGAMES.delivery`), at Natal's winter stall on the
 * trail: Delibird flies over the rooftops for
 * 60 s (`delivery.rules.ts`) and a tap drops the present it holds. The
 * present falls as the street goes by under it, so it's let go a little
 * before the chimney; down one, the house's windows light up. Deliveries in
 * a row raise a multiplier that a present on the roof, or a house left
 * without one, drops. A golden chimney is narrower and worth triple.
 *
 * The night is drawn whole on a canvas that follows the stage (`fluid`): the
 * same street upright (a tall sky over it) and sideways. Only numbers and
 * capitals are drawn; the words are the kit's banner at the foot, over the
 * houses' fronts, where nothing is played.
 *
 * Touch: tap anywhere. Keys: Space, Enter or ↓.
 */

const DELIBIRD = 225

/** How far below the canvas's play band Delibird's present starts, and how tall a chimney stands on its roof. */
const HOLD = 34
const STACK = { min: 9, more: 5 } as const

/** How much street a phone held upright shows ahead of Delibird (px); a wide screen shows more, never less. */
const AHEAD = 150

/** How far behind the round's first chimney the last house already served stands (px): behind Delibird, however wide the screen. */
const BEHIND = 150

/** How long into the round the next chimney wears the marker that says when to let go (s). */
const TEACH = 10

/** How long before the present is back in hand that a tap still counts (s). */
const EARLY = 0.14

const C = {
  ink: '#101428',
  snow: '#f6fbff',
  snowLo: '#c6dcf0',
  brick: '#b4483c',
  brickLo: '#7c2c2c',
  brickHi: '#d86a54',
  gold: '#f8d030',
  goldLo: '#b8860b',
  goldHi: '#fff4a8',
  lit: '#ffd870',
  dark: '#1c2848',
} as const

/** The houses' walls: face, shade (the eaves' shadow, the trim) and frame. */
const WALLS = [
  ['#8a4a44', '#663434', '#f0e0c8'],
  ['#4a6a8c', '#34506e', '#e8eef8'],
  ['#5c7a52', '#42603c', '#f0e8c8'],
  ['#8c7046', '#6a5232', '#f4ead0'],
  ['#6a5a86', '#4c4066', '#ece4f4'],
  ['#9a6040', '#74442c', '#f4e4cc'],
] as const

/** The presents' wrappings: paper, its shade and the ribbon. */
const WRAPS = [
  ['#e84848', '#a82830', '#f8e060'],
  ['#3c9c58', '#286c40', '#f04848'],
  ['#4878e0', '#2c50a8', '#f8f8f8'],
  ['#f0c030', '#b08010', '#e84848'],
  ['#c860c8', '#8c3c90', '#f8f8f8'],
] as const

const PRESENT_ROWS = ['..rr.rr..', '...rrr...', 'ppprrrppp', 'ppprrrpps', 'rrrrrrrrr', 'ppprrrpps', 'ppprrrpps', 'ppprrrsss', '.sssrrss.'] as const
const PRESENTS = lazy(() => WRAPS.map(([p, s, r]) => fromStrings(PRESENT_ROWS, { p, s, r })))

/** The moon, with a few craters. */
const MOON = lazy(() => {
  const r = 11
  const c = createCanvas(r * 2 + 1, r * 2 + 1)
  const g = context2d(c)
  for (let dy = -r; dy <= r; dy++) {
    const span = Math.round(Math.sqrt(r * r - dy * dy))
    g.fillStyle = '#f4f0d8'
    g.fillRect(r - span, r + dy, span * 2 + 1, 1)
  }
  g.fillStyle = '#dcd6b4'
  for (const [x, y, s] of [[6, 7, 3], [13, 12, 4], [9, 16, 2], [15, 5, 2]] as const) g.fillRect(x, y, s, s - 1)
  g.fillStyle = '#fffdf0'
  g.fillRect(5, 3, 5, 1)
  g.fillRect(3, 5, 2, 4)
  return c
})

/** A cheap, steady number in [0, 1): where the sky's stars and the far town's windows go. */
const noise = (x: number, y: number) => {
  let n = (x * 374761393 + y * 668265263) | 0
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

/** The sky: bands from deep night down to the glow over the roofs, stars, the moon and an aurora; painted once per screen size. */
const skies = new Map<string, HTMLCanvasElement>()
const skyArt = (w: number, hgt: number, horizon: number) => {
  const key = `${w}x${hgt}:${horizon}`
  const hit = skies.get(key)
  if (hit) return hit
  const c = createCanvas(w, hgt)
  const g = context2d(c)
  const bands = ['#090d26', '#0c1230', '#10183c', '#141f4a', '#1a2858', '#213266', '#2a3e76', '#364c86']
  const band = Math.ceil(horizon / bands.length)
  bands.forEach((col, i) => {
    g.fillStyle = col
    g.fillRect(0, i * band, w, band + (i === bands.length - 1 ? hgt : 0))
  })
  // The aurora: soft green ribbons high in the sky, dithered thin.
  for (let x = 0; x < w; x++) {
    const top = Math.round(horizon * 0.2 + Math.sin(x / 23) * 7 + Math.sin(x / 9 + 2) * 3)
    const tall = Math.round(10 + Math.sin(x / 15 + 1) * 5)
    for (let y = 0; y < tall; y++) {
      if ((x + y) % 2) continue
      g.fillStyle = y < tall / 3 ? 'rgba(120,240,190,0.2)' : 'rgba(80,200,200,0.11)'
      g.fillRect(x, top + y, 1, 1)
    }
  }
  for (let i = 0; i < Math.ceil((w * horizon) / 520); i++) {
    g.fillStyle = noise(i, 3) < 0.25 ? '#ffffff' : '#8fa4d8'
    g.fillRect(Math.floor(noise(i, 1) * w), Math.floor(noise(i, 2) * horizon * 0.9), 1, 1)
  }
  g.drawImage(MOON(), Math.round(w * 0.72), Math.max(4, Math.round(horizon * 0.16)))
  if (skies.size > 4) skies.clear()
  skies.set(key, c)
  return c
}

/** A strip of the far town, repeating every `FAR.w` px: snowy hills, pines and small houses with a lit window or two. */
const FAR = { w: 240, h: 46 } as const
const farArt = lazy(() => {
  const c = createCanvas(FAR.w, FAR.h)
  const g = context2d(c)
  for (let x = 0; x < FAR.w; x++) {
    const hill = Math.round(18 + Math.sin((x / FAR.w) * Math.PI * 4) * 6 + Math.sin((x / FAR.w) * Math.PI * 10 + 1) * 3)
    g.fillStyle = '#56679c'
    g.fillRect(x, hill, 1, 2)
    g.fillStyle = '#3c4c7e'
    g.fillRect(x, hill + 2, 1, FAR.h - hill)
  }
  for (let i = 0; i < 9; i++) {
    const x = Math.floor(noise(i, 11) * (FAR.w - 20))
    const y = 20 + Math.floor(noise(i, 12) * 8)
    if (i % 3 === 0) {
      // A pine, its boughs tipped with snow.
      for (let r = 0; r < 4; r++) {
        g.fillStyle = '#24345c'
        g.fillRect(x + 4 - r, y + r * 3, r * 2 + 2, 3)
        g.fillStyle = '#7a8cba'
        g.fillRect(x + 4 - r, y + r * 3, r + 1, 1)
      }
      continue
    }
    const wide = 12 + Math.floor(noise(i, 13) * 8)
    g.fillStyle = '#26365e'
    g.fillRect(x, y + 5, wide, FAR.h)
    g.fillStyle = '#7a8cba'
    g.fillRect(x - 1, y + 3, wide + 2, 2)
    g.fillRect(x + 1, y + 2, wide - 2, 1)
    g.fillStyle = noise(i, 14) < 0.7 ? '#e8b850' : '#1a2646'
    g.fillRect(x + 3, y + 9, 2, 3)
    if (wide > 14) g.fillRect(x + wide - 6, y + 9, 2, 3)
  }
  return c
})

/** A chimney and the house under it: where it stands on the street (world px), how far its mouth is below the present's start, and what came of it. */
type House = {
  x: number
  dy: number
  kind: ChimneyKind
  /** The house's walls, from `left` to `right`, and how tall its chimney stands over the roof. */
  left: number
  right: number
  stack: number
  wall: number
  state: 'open' | 'served' | 'missed'
  /** When it was served (the game's clock), for the windows coming on. */
  at: number
}

/** A present in the air: seconds since it left, how far it has fallen, its wrapping; `out` once it bounced off a roof (it tumbles away with the street). */
type Falling = { t: number; y: number; wrap: number; out: { vx: number; vy: number; x: number } | null }

/** Paints a house (walls, eaves, snow on the roof, the chimney) with its chimney's mouth on row 0 and its walls from column 2: `wide` across, `tall` down, the chimney `at` px along the roof, its windows `lit` once served. */
const paintHouse = (g: CanvasRenderingContext2D, wide: number, tall: number, stack: number, wall: number, kind: ChimneyKind, at: number, lit: boolean) => {
  const [face, shade, frame] = WALLS[wall]!
  const half = DELIVERY.chimneys[kind].half
  const roof = stack
  // The walls, their trim under the eaves and a frame down each corner.
  g.fillStyle = face
  g.fillRect(2, roof + 6, wide, tall)
  g.fillStyle = shade
  g.fillRect(2, roof + 6, wide, 3)
  g.fillRect(2, roof + 6, 1, tall)
  g.fillRect(wide + 1, roof + 6, 1, tall)
  for (let y = roof + 14; y < tall; y += 5) for (let x = 4 + ((y / 5) % 2) * 5; x < wide - 2; x += 10) g.fillRect(x, y, 4, 1)
  // Windows: dark until the present lands, then warm.
  const cols = Math.max(1, Math.floor((wide - 6) / 16))
  const gap = (wide - cols * 8) / (cols + 1)
  for (let row = 0; row * 18 + roof + 14 < tall; row++)
    for (let i = 0; i < cols; i++) {
      const wx = Math.round(2 + gap + i * (8 + gap))
      const wy = roof + 13 + row * 18
      g.fillStyle = frame
      g.fillRect(wx - 1, wy - 1, 10, 11)
      g.fillStyle = lit ? C.lit : C.dark
      g.fillRect(wx, wy, 8, 9)
      g.fillStyle = lit ? '#fff4c0' : '#2a3a62'
      g.fillRect(wx + 1, wy + 1, 2, 3)
      g.fillStyle = frame
      g.fillRect(wx + 3, wy, 1, 9)
      g.fillRect(wx, wy + 4, 8, 1)
      // Snow on the sill.
      g.fillStyle = C.snow
      g.fillRect(wx - 1, wy + 9, 10, 1)
    }
  // The eaves: a dark slab a little wider than the walls, snow heaped on it.
  g.fillStyle = C.ink
  g.fillRect(0, roof + 3, wide + 4, 4)
  g.fillStyle = shade
  g.fillRect(1, roof + 4, wide + 2, 2)
  g.fillStyle = C.snow
  g.fillRect(0, roof, wide + 4, 3)
  g.fillRect(1, roof - 1, wide + 2, 1)
  g.fillStyle = C.snowLo
  g.fillRect(0, roof + 2, wide + 4, 1)
  for (let x = 3; x < wide; x += 7) g.fillRect(x + ((x * 5) % 3), roof + 3, 2, 1)
  // A string of lights under the eaves.
  for (let x = 4, i = 0; x < wide; x += 6, i++) {
    g.fillStyle = ['#ff5a5a', '#f8d030', '#58d878', '#58b8f8'][i % 4]!
    g.fillRect(x, roof + 7 + (i % 2), 2, 2)
  }
  // The chimney: bricks (gold for the golden one), a rim with snow on it and the dark mouth.
  const gold = kind === 'gold'
  const cx = at + 2
  g.fillStyle = C.ink
  g.fillRect(cx - half - 1, 2, half * 2 + 2, roof)
  g.fillStyle = gold ? C.gold : C.brick
  g.fillRect(cx - half, 3, half * 2, roof - 2)
  g.fillStyle = gold ? C.goldLo : C.brickLo
  for (let y = 5; y < roof; y += 3) {
    g.fillRect(cx - half, y, half * 2, 1)
    for (let x = cx - half + ((y / 3) % 2 ? 2 : 5); x < cx + half; x += 6) g.fillRect(x, y - 2, 1, 2)
  }
  g.fillStyle = gold ? C.goldHi : C.brickHi
  g.fillRect(cx - half, 3, 1, roof - 3)
  g.fillStyle = C.ink
  g.fillRect(cx - half - 2, 0, half * 2 + 4, 4)
  g.fillStyle = C.snow
  g.fillRect(cx - half - 2, 0, half * 2 + 4, 2)
  g.fillStyle = C.snowLo
  g.fillRect(cx - half - 1, 2, half * 2 + 2, 1)
  g.fillStyle = '#080a14'
  g.fillRect(cx - half + 1, 0, half * 2 - 2, 2)
}

/** Where the street's play band stands on a canvas `w` × `hgt`: Delibird's x, the row its present starts on, and the canvas's own top of it. */
const bandOf = (w: number, hgt: number) => {
  const need = HOLD + DELIVERY.fall.max + 30
  // Upright, the band sits low under a tall sky; sideways it takes the whole height.
  const top = Math.max(2, Math.floor((hgt - need) * 0.5))
  return { bird: Math.round(Math.min(w * 0.35, Math.max(40, w - AHEAD))), top, hold: top + HOLD }
}

const start = (ctx: SoloCtx): GameRun => {
  const w$ = natalGamesWords().delivery
  void loadSpecies(DELIBIRD).catch(() => {})
  const view = { w: 190, h: 320 }
  const sheet = gameSheet(ctx.stage, view, { x: 0, y: 0 })
  const line = (text: string, small = false) => h('p', small ? { class: 'mg-small' } : {}, text)
  let said = ''
  /** The banner's height at the canvas's foot as last measured (game px), for the way the screen is held. */
  let foot = 0
  let dropped = false

  let clock = 0
  let played = 0
  /** How far the street has gone by (px). */
  let road = 0
  let score = 0
  let combo = 0
  let bestCombo = 0
  let delivered = 0
  let perfects = 0
  let golden = 0
  /** Chimneys that got their present or went by without one. */
  let seen = 0
  /** Seconds until the next present is in hand; a tap this close to it is kept. */
  let reload = 0
  let early = 0
  let wrap = 0
  let dip = 0
  let flash = 0
  let lastTick = -1
  let ended: number | null = null
  /** Dev: how far off the autopilot's next drop is (px). */
  let aim = 0
  let sinceGold = 0
  let goldAt = goldEvery(Math.random())
  const street: House[] = []
  const falling: Falling[] = []
  const parts: Particle[] = []
  const pops: Popup[] = []
  const flakes = Array.from({ length: 34 }, (_, i) => ({ x: noise(i, 31), y: noise(i, 32), v: 0.22 + noise(i, 33) * 0.3 }))
  const bragged = new Set<string>()
  const brag = (feat: string) => {
    if (bragged.has(feat)) return
    bragged.add(feat)
    ctx.brag(feat)
  }

  /** Stands a house on the street with its chimney at `x`: its walls start where an alley parts it from the last one, whose far wall was only a guess until now (and off the screen). */
  const stand = (x: number, dy: number, kind: ChimneyKind, state: House['state']) => {
    const last = street.at(-1)
    const half = DELIVERY.chimneys[kind].half
    let left = x - half - 8 - Math.floor(Math.random() * 16)
    if (last) {
      const lo = last.x + DELIVERY.chimneys[last.kind].half + 6
      const split = lo + Math.floor(Math.random() * Math.max(1, x - half - 6 - lo))
      last.right = split - 1
      left = split + 2
    }
    street.push({ x, dy, kind, left, right: x + half + 24, stack: STACK.min + Math.floor(Math.random() * (STACK.more + 1)), wall: Math.floor(Math.random() * WALLS.length), state, at: -10 })
  }

  /**
   * Builds the street ahead up to `until`: a house per chimney, the first at
   * `firstAt`. Behind it stand the houses Delibird has already been to,
   * their windows lit, so the round doesn't open on an empty lot.
   */
  const build = (until: number, firstAt: number) => {
    if (street.length === 0) {
      const fall = () => DELIVERY.fall.min + Math.floor(Math.random() * (DELIVERY.fall.max - DELIVERY.fall.min + 1))
      for (let back = 4; back >= 0; back--) stand(firstAt - BEHIND - back * 76, fall(), 'brick', 'served')
    }
    for (;;) {
      const last = street.at(-1)!
      if (last.x > until) return
      const next = nextChimney(played, sinceGold, goldAt, Math.random)
      if (next.kind === 'gold') {
        sinceGold = 0
        goldAt = goldEvery(Math.random())
      } else sinceGold += 1
      stand(last.state === 'served' && last.at < 0 ? firstAt : last.x + next.gap, next.dy, next.kind, 'open')
    }
  }

  const drop = () => {
    reload = DELIVERY.reload
    early = 0
    dip = 0.16
    falling.push({ t: 0, y: 0, wrap, out: null })
    wrap = (wrap + 1 + Math.floor(Math.random() * (WRAPS.length - 1))) % WRAPS.length
    playSfx('zip', 60)
    dropped = true
  }

  /**
   * Says the banner's words for where the round stands: how to play until the
   * first present, then what scores. Where the banner would cover the lowest
   * chimneys (a phone held sideways), it only shows while the round counts in.
   */
  const say = (hgt: number) => {
    const covers = hgt - foot < band.hold + DELIVERY.fall.max + STACK.min + STACK.more + 2
    const state = ended !== null || (covers && clock >= COUNT_IN) ? 'none' : dropped ? 'tips' : 'hint'
    if (state === said) return
    said = state
    if (state === 'none') return sheet.hide()
    sheet.show('banner', state === 'hint' ? [line(w$.hint), line(w$.hintMore, true)] : [line(w$.gold), line(w$.streak, true)])
  }

  const miss = (x: number, y: number) => {
    if (combo >= 5) pops.push({ x, y: y - 8, text: '-', color: '#c8c8d0', age: 0, big: false })
    if (combo > 0) playSfx('denied')
    combo = 0
  }

  const serve = (house: House, how: 'perfect' | 'in', x: number, y: number) => {
    const perfect = how === 'perfect'
    const mult = comboMult(combo)
    const pts = deliveryPoints(house.kind, perfect, combo)
    score += pts
    combo += 1
    bestCombo = Math.max(bestCombo, combo)
    delivered += 1
    house.state = 'served'
    house.at = clock
    seen += 1
    if (perfect) perfects += 1
    const gold = house.kind === 'gold'
    if (gold) {
      golden += 1
      if (golden >= 5) brag(DELIVERY_FEATS.golden5)
    }
    burst(parts, x, y, gold ? [C.gold, C.goldHi, '#ffffff'] : perfect ? ['#ffffff', C.lit, '#ff9a9a'] : ['#ffffff', C.snowLo], gold ? 20 : perfect ? 14 : 8, gold ? 90 : 60)
    pops.push({ x, y: y - 12, text: `+${pts}`, color: gold ? C.gold : perfect ? '#fff4a8' : '#ffffff', age: 0, big: gold || perfect })
    playSfx(gold ? 'shiny' : perfect ? 'giftOpen' : 'giftPickup', 30)
    if (comboMult(combo) > mult) {
      playSfx('levelUp')
      pops.push({ x, y: y - 26, text: `X${comboMult(combo)}`, color: C.gold, age: 0, big: true })
    }
    if (combo >= 25) brag(DELIVERY_FEATS.combo25)
  }

  let band = bandOf(view.w, view.h)

  const step = (dt: number, input: GameInput) => {
    clock += dt
    stepFx(parts, pops, dt)
    dip = Math.max(0, dip - dt)
    flash = Math.max(0, flash - dt)
    if (ended !== null) {
      ended += dt
      return
    }
    if (clock < COUNT_IN) {
      if (clock - dt < 0.01 || Math.floor(clock / 0.9) !== Math.floor((clock - dt) / 0.9)) playSfx(clock >= 2.7 ? 'select' : 'tick')
      return
    }
    played += dt
    road += deliverySpeed(played) * dt
    reload = Math.max(0, reload - dt)
    early = Math.max(0, early - dt)

    if (input.pointer.pressed || input.pressed('Space') || input.pressed('Enter') || input.pressed('ArrowDown')) early = reload > 0 ? (reload <= EARLY ? EARLY : 0) : EARLY
    // Dev: the autopilot lets go when the next chimney is as far ahead as its fall needs, give or take a pixel or two.
    if (natalGamesDev.autopilot && reload <= 0) {
      const next = street.find((s) => s.state === 'open' && s.x - road > band.bird)
      if (next && next.x - road - band.bird <= lead(played, next.dy) + aim) {
        early = EARLY
        aim = (Math.random() - 0.5) * 7
      }
    }
    if (early > 0 && reload <= 0) drop()

    // The presents in the air: each falls on Delibird's line while the street slides by under it.
    const mine = road + band.bird
    let k = 0
    for (const f of falling) {
      f.t += dt
      if (f.out) {
        // Bounced off a roof: tumbling away with the street.
        f.out.vy += 420 * dt
        f.out.x -= (deliverySpeed(played) + f.out.vx) * dt
        f.y += f.out.vy * dt
        if (f.t < 1.2) falling[k++] = f
        continue
      }
      const before = f.y
      f.y = fallen(f.t)
      const under = street.find((s) => mine >= s.left - 2 && mine <= s.right + 2)
      if (under) {
        const dx = mine - under.x
        if (under.state === 'open' && before < under.dy && f.y >= under.dy) {
          const how = landing(dx, under.kind)
          if (how !== 'miss') {
            serve(under, how, band.bird, band.hold + under.dy)
            continue
          }
        }
        if (before > under.dy + under.stack + 3) {
          // Fell down the alley and the next wall caught it.
          miss(band.bird, band.hold + f.y)
          continue
        }
        if (f.y >= under.dy + under.stack - 2) {
          // On the roof: a puff of snow, and the present skids off.
          burst(parts, band.bird, band.hold + under.dy + under.stack, ['#ffffff', C.snowLo], 7, 40, 120)
          miss(band.bird, band.hold + under.dy + under.stack)
          f.out = { vx: -30 + Math.random() * 20, vy: -70, x: band.bird }
          f.y = under.dy + under.stack - 3
          f.t = 0
          falling[k++] = f
          continue
        }
      } else if (f.y > view.h) {
        // Down an alley.
        miss(band.bird, view.h - 30)
        continue
      }
      falling[k++] = f
    }
    falling.length = k

    // A house Delibird has flown past without a present: the combo drops (a golden one is only a chance missed).
    for (const s of street) {
      if (s.state !== 'open' || s.x - road > band.bird - 16) continue
      // A present still on its way down to it counts as on time.
      if (falling.some((f) => !f.out && f.y < s.dy)) continue
      s.state = 'missed'
      seen += 1
      if (s.kind === 'brick') miss(s.x - road, band.hold + s.dy - 4)
    }
    while (street.length && street[0]!.right - road < -40) street.shift()

    const left = secondsLeft(played, DELIVERY.round)
    if (left <= 10 && left !== lastTick && left > 0) {
      lastTick = left
      playSfx('tick')
    }
    if (played >= DELIVERY.round) {
      ended = 0
      flash = 0.12
      playSfx('treeBell')
    }
  }

  const draw = (g: CanvasRenderingContext2D) => {
    const w = g.canvas.width
    const hgt = g.canvas.height
    if (w > hgt !== view.w > view.h) foot = 0
    view.w = w
    view.h = hgt
    sheet.track()
    band = bandOf(w, hgt)
    foot = Math.max(foot, hgt - sheet.free().h)
    say(hgt)
    // The street is built here, once the canvas's size is known (the first step comes before the first frame): the first chimney stands where this screen shows it coming.
    if (ended === null) build(road + w + 80, band.bird + Math.min(AHEAD - 20, w - band.bird - 20))
    const horizon = band.hold + 40
    g.drawImage(skyArt(w, hgt, horizon), 0, 0)
    // The far town, slow.
    const far = farArt()
    const fx = -Math.floor((road * 0.22) % FAR.w)
    for (let x = fx; x < w; x += FAR.w) g.drawImage(far, x, horizon - 14)
    g.fillStyle = '#3c4c7e'
    g.fillRect(0, horizon - 14 + FAR.h, w, hgt)

    // The street's houses.
    for (const s of street) {
      const x = Math.round(s.left - road)
      const wide = s.right - s.left
      if (x > w || x + wide + 4 < 0) continue
      const mouth = band.hold + s.dy
      const tall = Math.max(8, hgt - mouth)
      g.save()
      g.translate(x - 2, mouth)
      paintHouse(g, wide, tall, s.stack, s.wall, s.kind, Math.round(s.x - s.left), s.state === 'served')
      g.restore()
      if (s.kind === 'gold' && s.state === 'open' && Math.floor(clock * 6 + s.x) % 3 === 0) {
        g.fillStyle = '#ffffff'
        g.fillRect(Math.round(s.x - road) - 5 + (Math.floor(clock * 6) % 10), mouth + 3 + (Math.floor(clock * 4 + s.x) % Math.max(1, s.stack - 4)), 1, 1)
      }
      if (s.state === 'served' && !detail.lean && clock - s.at < 1.4) {
        // A puff of smoke: someone's home.
        const life = (clock - s.at) / 1.4
        g.globalAlpha = 0.6 * (1 - life)
        g.fillStyle = '#e8eef8'
        const size = 2 + Math.round(life * 3)
        g.fillRect(Math.round(s.x - road - size / 2 + life * 6), Math.round(mouth - 4 - life * 16), size, size)
        g.globalAlpha = 1
      }
    }

    // The first chimneys wear a marker: let go when the chimney is under it (how far ahead it stands is the fall's lead).
    if (ended === null && clock >= COUNT_IN && played < TEACH) {
      const next = street.find((s) => s.state === 'open' && s.x - road > band.bird - 4)
      if (next && Math.floor(clock * 5) % 2 === 0) {
        const x = Math.round(band.bird + lead(played, next.dy))
        const y = band.hold + next.dy - 13
        g.fillStyle = C.ink
        g.fillRect(x - 4, y - 1, 9, 3)
        g.fillRect(x - 3, y + 2, 7, 2)
        g.fillRect(x - 1, y + 4, 3, 2)
        g.fillStyle = C.gold
        g.fillRect(x - 3, y, 7, 2)
        g.fillRect(x - 2, y + 2, 5, 1)
        g.fillRect(x - 1, y + 3, 3, 1)
        g.fillRect(x, y + 4, 1, 1)
      }
    }

    // Delibird, bobbing as it flaps, the present it holds under it.
    const bob = Math.round(Math.sin(clock * 7) * 2) + (dip > 0 ? 2 : 0)
    const s = sprites(DELIBIRD)
    const by = band.hold - 6 + bob
    drawPokemon(g, s, 'Walk', 2, clock * 1.4, band.bird, by)
    if (reload <= 0 && ended === null) g.drawImage(PRESENTS()[wrap]!, band.bird - 4, band.hold - 4 + bob)
    for (const f of falling) {
      const art = PRESENTS()[f.wrap]!
      g.drawImage(art, Math.round((f.out ? f.out.x : band.bird) - 4), Math.round(band.hold + f.y - 4))
    }
    drawFx(g, parts, pops)

    // Snow in the wind of the flight.
    const n = detail.lean ? flakes.length / 2 : flakes.length
    const wind = 0.4 + deliverySpeed(played) / 160
    g.fillStyle = '#ffffff'
    for (let i = 0; i < n; i++) {
      const f = flakes[i]!
      const y = ((f.y + clock * f.v) % 1) * hgt
      const x = (((f.x - clock * f.v * wind) % 1) + 1) % 1
      g.globalAlpha = 0.3 + (i % 3) * 0.2
      g.fillRect(Math.round(x * w), Math.round(y), i % 4 === 0 ? 2 : 1, 1)
    }
    g.globalAlpha = 1

    // HUD: the score on the left, the clock in the middle, the multiplier on the right.
    const score$ = String(score)
    plate(g, 3, 3, textWidth(score$) + 14, 11)
    drawIcon(g, 'star', 5, 5)
    drawText(g, score$, 13, 5, '#ffffff')
    const secs = clock < COUNT_IN ? DELIVERY.round : secondsLeft(played, DELIVERY.round)
    const clock$ = String(secs)
    const cw = textWidth(clock$) + 12
    plate(g, Math.round(w / 2 - cw / 2), 3, cw, 11)
    drawIcon(g, 'clock', Math.round(w / 2 - cw / 2) + 2, 5)
    drawText(g, clock$, Math.round(w / 2 - cw / 2) + 10, 5, secs <= 10 && Math.floor(clock * 4) % 2 === 0 ? '#ff6060' : '#ffffff')
    const mult = comboMult(combo)
    const mult$ = `X${mult}`
    const mw = textWidth(mult$) + 6 + DELIVERY.combo.step * 3
    plate(g, w - 3 - mw, 3, mw, 11)
    drawText(g, mult$, w - mw, 5, mult >= 5 ? '#ff8a8a' : mult >= 3 ? '#f8a830' : mult >= 2 ? C.gold : '#c8d0e0')
    // The pips to the next multiplier.
    const pips = mult >= DELIVERY.combo.max ? DELIVERY.combo.step : combo % DELIVERY.combo.step
    for (let i = 0; i < DELIVERY.combo.step; i++) {
      g.fillStyle = i < pips ? C.gold : '#4a5270'
      g.fillRect(w - 4 - (DELIVERY.combo.step - i) * 3, 7, 2, 3)
    }

    if (clock < COUNT_IN) drawCount(g, clock, w, Math.min(hgt, band.hold * 2 + 60))
    if (flash > 0) {
      g.fillStyle = `rgba(255,255,255,${(flash / 0.12) * 0.5})`
      g.fillRect(0, 0, w, hgt)
    }
    if (ended !== null) {
      g.fillStyle = `rgba(12,16,34,${Math.min(0.5, ended)})`
      g.fillRect(0, 0, w, hgt)
      drawText(g, 'TIME!', w / 2, Math.round(hgt * 0.4), C.gold, 'center', 3)
    }
  }

  return {
    step,
    draw,
    over: () =>
      ended !== null && ended > 1.2
        ? { score, feats: deliveryFeats({ bestCombo, golden }), notes: [w$.delivered(delivered, seen), w$.perfect(perfects), w$.combo(bestCombo)] }
        : null,
    dispose: () => sheet.dispose(),
  }
}

/** The canvas for a stage of this CSS size: as large a pixel as the street allows, whole device pixels. */
const fluid = (stageW: number, stageH: number) => {
  const dpr = window.devicePixelRatio || 1
  const tall = stageH >= stageW
  const need = tall ? { w: 184, h: 300 } : { w: 300, h: 160 }
  const raw = Math.min(stageW / need.w, stageH / need.h, 4)
  const k = Math.max(1, Math.floor(raw * dpr) / dpr)
  return { w: Math.floor(stageW / k), h: Math.floor(stageH / k) }
}

/** Entrega Expressa (`MINIGAMES.delivery`): Delibird over the rooftops; the night fills the screen whichever way the phone is held. */
export const delivery: SoloGame = {
  size: { w: 190, h: 320 },
  fluid,
  start,
}
