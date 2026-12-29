import type { BossPattern, HazardVisual } from './bosses'
import type { EnemyId } from './enemies'

/**
 * The other attacks a wave boss knows (WAV-55). Each fight draws, stage by
 * stage (`game/bossPlan.ts`), whether a slot of its kit plays the attack
 * written in `BOSS_PATTERNS` or `BOSS_PHASES`, or the one here.
 *
 * An alternate is only a shape: it takes the `every`, the `damage` and the
 * gates (stance, HP, distance) of the attack it stands in for, so a fight
 * varies in what it asks of the player and never in how hard it hits. One
 * that is harder to get out of (a cage, a charge) rests longer (`rest`).
 */
export type KitSlot = 'ranged' | 'close' | 'far' | 'rage'
export const KIT_SLOTS = ['ranged', 'close', 'far', 'rage'] as const satisfies readonly KitSlot[]

type Shaped = Exclude<BossPattern, { kind: 'trail' | 'summon' | 'guard' | 'timeStop' }>
type ShapeOf<P> = P extends unknown ? Omit<P, 'every' | 'damage' | 'stance' | 'below' | 'from' | 'far' | 'share' | 'plate' | 'sleep'> : never
/** An attack without its weight or its gates; `rest` times the pause of the one it stands in for. */
export type AttackShape = ShapeOf<Shaped> & { rest?: number }

/* ---------------- Building blocks ---------------- */

/** Circles along the player's path. */
const path = (visual: HazardVisual, count: number, radius: number, delay = 1.1): AttackShape => ({ kind: 'strikes', target: 'player', count, spread: 0, radius, delay, visual, lead: 1 })
/** One blow all around the boss. */
const slam = (visual: HazardVisual, radius: number, delay = 1.25): AttackShape => ({ kind: 'strikes', target: 'self', count: 1, spread: 0, radius, delay, visual })
/** The boss leaps to where the player is heading. */
const leap = (visual: HazardVisual, radius: number): AttackShape => ({ kind: 'strikes', target: 'player', count: 1, spread: 0, radius, delay: 1.3, visual, lead: 1, leap: true })
/** A fan of aimed shots. */
const fan = (visual: HazardVisual, count: number, arc: number, speed = 105, radius = 5): AttackShape => ({ kind: 'volley', count, arc, speed, windup: 0.9, radius, visual })
/** A ring out of the boss with a way through. */
const burst = (visual: HazardVisual, count: number, speed = 68): AttackShape => ({ kind: 'ring', count, speed, radius: 5, visual, gap: 0.9 })
/** A ring closing on the player with a way out. */
const closing = (visual: HazardVisual, count: number, around = 92): AttackShape => ({ kind: 'ring', count, speed: 58, radius: 5, visual, around, windup: 1, gap: 1.1, rest: 1.5 })
/** Charges down marked lanes. */
const charge = (count: number, speed: number, width: number, windup = 0.95): AttackShape => ({ kind: 'dash', windup, speed, width, count, rest: 1.4 })
/** A straight beam at the player. */
const ray = (visual: HazardVisual, width: number, length = 250): AttackShape => ({ kind: 'beam', source: 'boss', count: 1, spread: 0, windup: 1.1, duration: 0.6, width, length, visual })
/** Parallel lances from past the screen's edge. */
const lances = (visual: HazardVisual, count: number): AttackShape => ({ kind: 'beam', source: 'edge', count, spread: 60, windup: 1.2, duration: 0.45, width: 12, length: 520, visual })
/** The boss vanishes and lands on its mark by the player. */
const blink = (visual: HazardVisual, radius: number): AttackShape => ({ kind: 'teleport', to: 'player', windup: 1.1, radius, visual })
/** The boss goes under and bursts out where its wake stops. */
const burrow = (visual: HazardVisual, radius: number): AttackShape => ({ kind: 'dive', hide: 1.6, windup: 0.9, radius, visual })
/** A ring of patches that shuts the player in for a moment. */
const cage = (visual: HazardVisual, radius = 46, count = 10, size = 9): AttackShape => ({ kind: 'cage', radius, count, size, windup: 1.2, ttl: 2.2, visual, rest: 2.4 })
/** Copies of the boss streaking through where the player stands. */
const mirages = (visual: HazardVisual): AttackShape => ({ kind: 'phantoms', origin: 'ring', count: 3, gap: 0.5, windup: 0.9, speed: 180, width: 12, radius: 110, visual })
/** Gusts that shove. */
const gusts = (visual: HazardVisual): AttackShape => ({ kind: 'gust', count: 3, arc: 0.8, speed: 90, windup: 0.9, radius: 6, reach: 22, push: 110, visual })
/** A pass from off screen and back. */
const pass = (width: number): AttackShape => ({ kind: 'swoop', windup: 0.85, speed: 250, width, count: 1, reach: 150 })

/**
 * Every wave boss's alternates. Onix, Snorlax and Natal 2026's bosses have one
 * for each slot an attack of theirs can give up; the map's legendaries for
 * their two stances, drawn again in each phase. The Noite das Bruxas' bosses
 * have none yet: theirs vary in rhythm and order alone.
 */
export const BOSS_ALTERNATES: Partial<Record<EnemyId, Partial<Record<KitSlot, AttackShape>>>> = {
  onix: { ranged: closing('rock', 8), close: charge(1, 210, 18), far: burrow('slam', 26), rage: cage('rock') },
  snorlax: { ranged: fan('rock', 3, 0.5, 100, 6), close: charge(1, 190, 24), far: charge(3, 230, 20), rage: closing('rock', 12) },

  bearticBoss: { ranged: closing('ice', 8), close: charge(2, 220, 16), far: burrow('ice', 26), rage: cage('ice') },
  froslassBoss: { ranged: path('ice', 3, 12), close: slam('shadow', 36), far: ray('ice', 9), rage: cage('ice') },
  jynxBoss: { ranged: fan('psychic', 3, 0.6, 100), close: burst('ice', 8, 62), far: blink('psychic', 26), rage: closing('psychic', 12) },
  glalieBoss: { ranged: closing('ice', 10), close: slam('ice', 36), far: leap('ice', 26), rage: mirages('ice') },
  cetitanBoss: { ranged: fan('ice', 4, 0.7), close: charge(1, 210, 20), far: leap('slam', 30) },
  abomasnowBoss: { ranged: path('grass', 4, 14, 1.2), close: slam('slam', 46), far: ray('ice', 10), rage: closing('ice', 12) },
  mamoswineBoss: { ranged: fan('ice', 4, 0.7, 105, 6), close: slam('slam', 48), far: charge(3, 240, 18), rage: lances('ice', 3) },
  avaluggBoss: { ranged: path('ice', 4, 14, 1.2), close: burst('ice', 12), rage: lances('ice', 3) },
  walreinBoss: { ranged: path('water', 4, 14, 1.2), close: burst('water', 12), far: ray('water', 11), rage: closing('water', 12) },
  baxcaliburBoss: { ranged: path('ice', 4, 14, 1.2), close: slam('dragon', 46), far: pass(18), rage: closing('dragon', 12) },
  delibirdNoel: { ranged: closing('gift', 10), close: slam('gift', 36), far: blink('ice', 24), rage: mirages('ice') },
  ironBundleBoss: { ranged: path('water', 4, 14, 1.2), close: slam('water', 42), far: pass(16), rage: cage('ice', 50, 12, 10) },

  articuno: { ranged: fan('ice', 4, 0.8, 95), close: gusts('ice') },
  zapdos: { ranged: fan('thunder', 3, 0.5, 130), close: burst('thunder', 10, 78) },
  moltres: { ranged: fan('fire', 4, 0.8, 95), close: burst('fire', 10, 62) },
  raikou: { ranged: fan('thunder', 4, 0.7, 130), close: charge(1, 280, 16) },
  entei: { ranged: fan('fire', 5, 0.9), close: charge(1, 250, 20) },
  suicune: { ranged: path('water', 4, 14), close: charge(1, 260, 16) },
  regirock: { ranged: fan('rock', 3, 0.5, 100, 6), close: charge(1, 170, 20) },
  regice: { ranged: fan('ice', 5, 0.9, 100), close: gusts('ice') },
  registeel: { ranged: fan('steel', 4, 0.8, 95), close: charge(1, 170, 20) },
  regigigas: { ranged: closing('rock', 14, 100), close: charge(1, 180, 24, 1.1) },
  regieleki: { ranged: path('thunder', 4, 13), close: burst('thunder', 12, 100) },
  regidrago: { ranged: path('dragon', 3, 16), close: burst('dragon', 12, 64) },
  zeraora: { ranged: fan('thunder', 4, 0.6, 130), close: charge(1, 280, 16) },
  mew: { ranged: fan('psychic', 3, 0.6, 100), close: blink('psychic', 34) },
  celebi: { ranged: fan('grass', 4, 0.8, 95), close: burst('grass', 10, 78) },
  jirachi: { ranged: ray('steel', 16, 320), close: burst('psychic', 10, 76) },
  mewtwo: { ranged: fan('psychic', 4, 0.8, 100), close: blink('psychic', 40) },
}

/** The slot of the kit a pattern fills, or null for what a boss never swaps: a pin, a trail, its adds, the Nightmare extra, an attack that fires in any stance. */
export const slotOf = (p: BossPattern): KitSlot | null => {
  if (p.from !== undefined || !('damage' in p) || p.kind === 'trail' || p.damage <= 0 || (p.kind === 'strikes' && p.share !== undefined)) return null
  if (p.below !== undefined) return 'rage'
  if (p.far !== undefined) return 'far'
  // A long beam is a phase's showpiece: the stance's staple attack is the one that gives way.
  return p.stance !== undefined && p.kind !== 'beam' ? p.stance : null
}

/** Whether a shape would feel like the attack it stands in for. */
const alike = (p: BossPattern, shape: AttackShape) =>
  p.kind === shape.kind && !(p.kind === 'strikes' && shape.kind === 'strikes' && p.target !== shape.target) && !(p.kind === 'ring' && shape.kind === 'ring' && (p.around === undefined) !== (shape.around === undefined))

/** For each pattern of a kit, the attack that may take its turn (the first pattern of each slot only), or null. */
export const alternatesOf = (id: EnemyId, patterns: readonly BossPattern[]): readonly (BossPattern | null)[] => {
  const known = BOSS_ALTERNATES[id]
  const filled = new Set<KitSlot>()
  return patterns.map((p) => {
    const slot = slotOf(p)
    if (slot === null || filled.has(slot)) return null
    filled.add(slot)
    const shape = known?.[slot]
    if (!shape || !('damage' in p) || alike(p, shape)) return null
    const { rest = 1, ...attack } = shape
    const { stance, below, far, damage } = p
    return { ...attack, every: p.every * rest, damage, ...(stance ? { stance } : {}), ...(below !== undefined ? { below } : {}), ...(far !== undefined ? { far } : {}) }
  })
}
