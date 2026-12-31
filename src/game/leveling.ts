import { retain } from '../engine/math'
import { seasonKitDeltas } from './seasonOneKitRules'
import { kitBDeltas } from './gaKitBRules'
import { kitFDeltas } from './fossilKitRules'
import { kitMADeltas } from './gaKitMARules'
import { kitSCDeltas } from './scKitRules'
import { kitHDeltas, linkDeltas } from './gaHookRules'
import { gaKitADeltas } from './gaKitARules'
import { rocketKitDeltas } from './rocketKitRules'
import { megaKitBDeltas } from './megaKitBRules'
import { winterKitBDeltas } from './winterKitBRules'
import { winterKitADeltas } from './winterKitARules'
import { winterKitCDeltas } from './winterKitCRules'
import { winterKitAEvolves } from './winterKitASystem'
import { rocketEvolves } from './rocketKitSystem'
import { variantDeltas } from './shadow'
import { improvDeltas, isImprovised } from './runChoices'
import type { Rng } from '../engine/rng'
import { evolvedFrom, readyEvolutions } from '../data/evolutions'
import { ITEM_IDS, ITEMS, type ItemDef, type ItemId } from '../data/items'
import type { BranchId } from '../data/branches'
import { PLAYABLE, type PlayableId } from '../data/hatchlings'
import { MEGAS } from '../data/megas'
import { TYPE_COLORS, type PokeType } from '../data/types'
import { abilityDeltas } from './abilities'
import { branchEnded, formAt } from './branch'
import { FRESH_WEIGHT, runLearnset, unlockedAt } from './learnsets'
import { buffDeltas } from './buffs'
import { wingDeltas } from './place'
import { CURSES, type CurseId } from '../data/curses'
import { legendSignature } from '../data/legends'
import { blocksNewMoves } from './curses'
import { inherit, inheritedHeal } from './healInherit'
import { inFamily } from './itemKitRules'
import { readyDuos } from './duoRules'
import { healPlayer } from './combat'
import { burst, shakeScreen } from './effects'
import { rankDeltas } from './meta'
import { learnable } from './kitRules'
import { forkAt, isManual, maxMoveLevel, MOVES, withBranch, type MoveId } from './moves'
import { stanceStats } from './stance'
import { awakeningDeltas } from './legend'
import { applyDeltas, BASE_STATS, boostStats, type StatDelta } from './stats'
import { bagDeltas } from './bag'
import { rulesOf, versusStats } from './versusRules'
import type { VersusState } from './versus'
import { BAG_ITEMS } from '../data/shop'
import { needsSwap, restingItems, swapItems } from './itemDrop'
import { ownAttack, setPhase } from './players'
import type { Game, Offer, OwnedItem, OwnedMove, Player, PrizeSource, Rarity } from './types'

export const MAX_MOVES = 6
export const MAX_ITEMS = 6
/** Selection weight of a level-up for a move already owned (new moves weigh 1, new items 0.8). */
const UPGRADE_WEIGHT = 1.3

/** EXP needed to go from `level` to `level + 1`. */
export const xpFor = (level: number) =>
  Math.floor(5 + (level - 1) * 9 + Math.max(0, level - 20) * 6 + Math.max(0, level - 40) * 10)

export const gainXp = (g: Game, amount: number, growth = g.player.stats.growth) => {
  const p = g.player
  p.xp += amount * growth
  while (p.xp >= p.xpNext) {
    p.xp -= p.xpNext
    p.level++
    p.xpNext = xpFor(p.level)
    g.player.pendingLevelUps++
  }
}

/**
 * What the level-up offers depend on. `stage`: how far the line evolved,
 * which unlocks its stages' moves (every stage when left out). `branch`: where
 * a branching evolution went, which adds its moves to the learnset. `fresh`:
 * whether the moves the last evolution unlocked still weigh double.
 * `banished`: moves forgotten this run (Esquecer) or fused into a duo move,
 * and `banishedItems` the items forgotten, never offered again (kept apart:
 * Metronome is a move and an item). `curses`: the cursed items held (Choice Band
 * stops new moves). `resting`: items dropped lately (`DROP_REST` in `itemDrop.ts`), left out for now.
 */
export type Loadout = {
  starter: PlayableId
  moves: readonly OwnedMove[]
  items: readonly OwnedItem[]
  stage?: number
  branch?: BranchId | null
  fresh?: boolean
  banished?: ReadonlySet<MoveId>
  banishedItems?: ReadonlySet<ItemId>
  resting?: readonly ItemId[]
  curses?: readonly CurseId[]
  /** The Arena's kit (`versusPacing.ts`): it learns new moves on its own screens, so the level-up offers none, nor duo fusions. */
  kit?: boolean
}

export const loadout = (g: Game): Loadout => ({
  starter: g.player.starter,
  moves: g.player.moves,
  items: g.player.items,
  stage: g.player.stage,
  branch: g.player.branch,
  fresh: g.player.freshMoves > 0,
  banished: g.player.banished,
  banishedItems: g.player.banishedItems,
  resting: restingItems(g.player),
  curses: g.player.curses.held,
  kit: g.player.versus !== undefined,
})

/** Every upgrade the player could pick right now, with selection weights. */
export const offerPool = ({ starter, moves, items, stage, branch = null, fresh, banished, banishedItems, resting, curses, kit }: Loadout): Array<readonly [Offer, number]> => {
  const ownedMoves = new Map(moves.map((m) => [m.id, m.level]))
  const ownedItems = new Map(items.map((i) => [i.id, i.level]))
  const learnset = runLearnset(starter, branch, stage)
  // Type items follow the whole line, so a Charcoal can wait for the fire moves an evolution brings.
  const line = runLearnset(starter, branch)
  const learnsetTypes = new Set<PokeType>(line.map((id) => MOVES[id].type))
  const unlocked = fresh && stage !== undefined ? unlockedAt(starter, branch, stage) : []
  // A base move whose evolution is already owned must not come back as a new move.
  const evolvedBases = new Set(moves.flatMap((m) => evolvedFrom(m.id)?.from ?? []))
  const ownedIds = moves.map((m) => m.id)

  const moveOffers = learnset.flatMap((id): Array<readonly [Offer, number]> => {
    if (banished?.has(id)) return []
    const level = ownedMoves.get(id)
    if (level === undefined)
      return !kit && moves.length < MAX_MOVES && !blocksNewMoves(curses) && !evolvedBases.has(id) && learnable(ownedIds, id, isManual)
        ? [[{ kind: 'move', id, level: 1 }, unlocked.includes(id) ? FRESH_WEIGHT : 1]]
        : []
    return level < maxMoveLevel(id) ? [[{ kind: 'move', id, level: level + 1 }, UPGRADE_WEIGHT]] : []
  })
  // Owned moves from outside the learnset (evolved ones) keep growing in the slot they took.
  const grownOffers = moves.flatMap((m): Array<readonly [Offer, number]> =>
    !learnset.includes(m.id) && !banished?.has(m.id) && m.level < maxMoveLevel(m.id) ? [[{ kind: 'move', id: m.id, level: m.level + 1 }, UPGRADE_WEIGHT]] : [],
  )

  // A full build is still offered a held move's paired item, to swap in (`swapItems`): the shell asks which item goes.
  const swaps = swapItems(moves, items)
  const itemOffers = ITEM_IDS.flatMap((id: ItemId): Array<readonly [Offer, number]> => {
    if (banishedItems?.has(id) || resting?.includes(id)) return []
    const level = ownedItems.get(id)
    const def: ItemDef = ITEMS[id]
    if (level === undefined && def.boosts && !learnsetTypes.has(def.boosts)) return []
    // A family's item (Scope Lens…) follows the moves the line learns or the build holds; the Arena has none.
    if (level === undefined && def.family && (kit || ![...line, ...ownedIds].some((move) => inFamily(id, move)))) return []
    if (level === undefined) return items.length < MAX_ITEMS || swaps.includes(id) ? [[{ kind: 'item', id, level: 1 }, 0.8]] : []
    return level < ITEMS[id].levels.length ? [[{ kind: 'item', id, level: level + 1 }, 1]] : []
  })

  return [...moveOffers, ...grownOffers, ...itemOffers]
}

/** Odds of a level-up card coming out rare (two levels at once) or shiny (a free pick); the Shiny Charm doubles the shiny ones. */
export const OFFER_RARITY = { rare: 0.1, shiny: 1 / 64 } as const

/** Shiny card odds for a run with `shinyCharm` ranks. */
export const shinyOfferOdds = (shinyCharm: number) => OFFER_RARITY.shiny * (shinyCharm > 0 ? 2 : 1)

export type RollOptions = {
  /** Roll each card's rarity, with these shiny odds; without it every card is common (the Poké Ball, the opening draft). */
  shiny?: number
  /** Extra odds of a rare card on top of `OFFER_RARITY.rare` (a lucky ability). */
  rare?: number
  /** Leave out upgrades that land on a fork: the Poké Ball picks on its own, and a fork is the player's call. */
  forks?: boolean
  /** Leave out duo fusions (`duoRules.ts`): the Poké Ball picks on its own, and fusing two moves is the player's call. */
  duos?: boolean
  /** Cards already on the table (a slot drawn again): their moves, items and evolutions aren't drawn twice. */
  shown?: readonly Offer[]
}

/** The move or item a card is about, if any (berries and evolutions have none to forget). */
export const offerSubject = (offer: Offer): MoveId | ItemId | null =>
  offer.kind === 'duo' ? offer.to :
  offer.kind === 'move' || offer.kind === 'item' || offer.kind === 'branch' ? offer.id : null

/** The level a card would take its move or item to if it came out rare, or null when it can't. */
const rareLevel = (offer: Offer) => {
  if (offer.kind === 'item') return offer.level + 1 <= ITEMS[offer.id].levels.length ? offer.level + 1 : null
  if (offer.kind !== 'move') return null
  // Two levels at once, but never through a fork: that one is the player's pick.
  const next = offer.level + 1
  return next <= maxMoveLevel(offer.id) && !forkAt(offer.id, offer.level) && !forkAt(offer.id, next) ? next : null
}

/** A card's rarity, from one roll in [0, 1): shiny, then rare (`OFFER_RARITY.rare` plus `rare`), else common. Only moves and items can be lucky. */
export const withRarity = (offer: Offer, roll: number, shinyOdds: number, rare = 0): Offer => {
  if (offer.kind !== 'move' && offer.kind !== 'item') return offer
  if (roll < shinyOdds) return { ...offer, rarity: 'shiny' }
  const level = roll < shinyOdds + OFFER_RARITY.rare + rare ? rareLevel(offer) : null
  return level === null ? offer : { ...offer, level, rarity: 'rare' }
}

/**
 * A prize level-up opens at once (an Alpha's gem, a field mission): every card
 * that can be rare is (two levels; never a fork, that one is the player's
 * call) and, with `shinyFirst`, the first card is shiny (a free pick).
 */
export const openPrizeLevelUp = (g: Game, source: PrizeSource, shinyFirst = false) => {
  g.player.offers = rollOffers(loadout(g), g.rng, 3, { forks: false }).map((o, i) => withRarity(o, 0, shinyFirst && i === 0 ? 1 : 0))
  g.player.pendingLevelUps++
  setPhase(g, 'levelup')
  g.player.prize = source
  g.events.push({ kind: 'levelup' })
}

/**
 * A prize the whole team earned (a field mission, an Alpha's gem): everyone
 * gets the prize level-up. In co-op a player on a screen of their own takes it
 * as a regular level-up once free (`openPendingPicks`), so their screen isn't
 * replaced; one who left gets none.
 */
export const openTeamPrize = (g: Game, source: PrizeSource, shinyFirst = false) => {
  const actor = g.player
  for (const p of g.players) {
    g.player = p
    if (g.coop !== null && p.phase !== 'playing') p.pendingLevelUps += p.gone ? 0 : 1
    else if (!p.gone) openPrizeLevelUp(g, source, shinyFirst)
  }
  g.player = actor
}

/**
 * Ready move evolutions come first, then ready duo fusions, then weighted sampling without replacement,
 * then each card's rarity (one roll per card, in order, so replays agree).
 * Falls back to a healing berry when maxed out.
 */
export const rollOffers = (loadout: Loadout, rng: Rng, count = 3, opts: RollOptions = {}): Offer[] => {
  const shown = opts.shown ?? []
  const taken = new Set(shown.map((o) => (o.kind === 'evolution' ? o.to : offerSubject(o))))
  const duos: Offer[] = opts.duos === false || loadout.kit ? [] : readyDuos(loadout.moves, legendSignature(loadout.starter), loadout.banished).filter(({ to }) => !taken.has(to)).map(({ from, to }) => ({ kind: 'duo', from, to }))
  const pool = offerPool(loadout).filter(([o]) => !taken.has(offerSubject(o)) && (opts.forks !== false || o.kind !== 'move' || !forkAt(o.id, o.level)))
  const evolutions: Offer[] = readyEvolutions(loadout)
    .filter(({ to }) => !taken.has(to))
    .map(({ from, to }) => ({ kind: 'evolution', from, to }))
  const picked: Offer[] = [...evolutions, ...duos].slice(0, count)
  while (picked.length < count && pool.length > 0) {
    const total = pool.reduce((s, [, w]) => s + w, 0)
    let roll = rng() * total
    const index = Math.max(0, pool.findIndex(([, w]) => (roll -= w) <= 0))
    picked.push(pool[index]![0])
    pool.splice(index, 1)
  }
  // Swap cards alone never force a swap: the berry sits beside them.
  if (picked.length > 0 && picked.length < count && picked.every((o) => needsSwap(loadout, o))) picked.push({ kind: 'berry' })
  const shinyOdds = opts.shiny
  const offers = shinyOdds === undefined ? picked : picked.map((o) => withRarity(o, rng(), shinyOdds, opts.rare))
  return offers.length > 0 ? offers : [{ kind: 'berry' }]
}

/**
 * The opening draft: up to `count` moves of the first stage's list the player
 * doesn't have yet (and hasn't forgotten), drawn evenly, to pick the second move.
 */
export const draftOffers = ({ starter, moves, banished }: Loadout, rng: Rng, count = 3): Offer[] => {
  const owned = new Set(moves.map((m) => m.id))
  const pool = PLAYABLE[starter].learnset[0].filter((id) => !owned.has(id) && !banished?.has(id))
  const picked: Offer[] = []
  while (picked.length < count && pool.length > 0) {
    const [id] = pool.splice(Math.floor(rng() * pool.length), 1)
    picked.push({ kind: 'move', id: id!, level: 1 })
  }
  return picked.length > 0 ? picked : [{ kind: 'berry' }]
}

/** Whether a level-up has nothing to choose: every card is the Oran Berry (nothing left to learn or raise). */
export const nothingToChoose = (offers: readonly Offer[]) => offers.length > 0 && offers.every((o) => o.kind === 'berry')

/**
 * Why a level-up came with only the Oran Berry, for its toast: a move or item
 * held short of its max whose card Esquecer forgot (it stops growing), a slot
 * still free with nothing new to fill it (the learnset spent, a Choice Band),
 * or every slot taken and maxed out.
 */
export const berryReason = ({ moves, items, banished, banishedItems }: Pick<Player, 'moves' | 'items' | 'banished' | 'banishedItems'>): 'forgotten' | 'nothingNew' | 'maxed' => {
  const shortMoves = moves.filter((m) => m.level < maxMoveLevel(m.id))
  const shortItems = items.filter((i) => i.level < ITEMS[i.id].levels.length)
  if (shortMoves.some((m) => banished.has(m.id)) || shortItems.some((i) => banishedItems.has(i.id))) return 'forgotten'
  return shortMoves.length > 0 || shortItems.length > 0 || moves.length < MAX_MOVES || items.length < MAX_ITEMS ? 'nothingNew' : 'maxed'
}

/** What `buildMaxed` reads of a player. */
type Build = Pick<Player, 'moves' | 'items' | 'starter' | 'banished' | 'versus'>

/**
 * Whether the whole build is maxed: every move and item slot taken and at its
 * max, with no move evolution nor duo fusion left to take (a base move at its
 * max still has its evolution to come), so EXP buys nothing but the Oran Berry.
 */
export const buildMaxed = (p: Build) =>
  p.moves.length >= MAX_MOVES &&
  p.items.length >= MAX_ITEMS &&
  p.moves.every((m) => m.level >= maxMoveLevel(m.id)) &&
  p.items.every((i) => i.level >= ITEMS[i.id].levels.length) &&
  readyEvolutions(p).length === 0 &&
  (p.versus !== undefined || readyDuos(p.moves, legendSignature(p.starter), p.banished).length === 0)

/** Whether a held item's maxed bonus is on (`ItemDef.maxed`): one that has it is held and the build is maxed. */
export const maxedBonus = (p: Build) => p.items.some((i) => (ITEMS[i.id] as ItemDef).maxed !== undefined) && buildMaxed(p)

/** The damage a held item's maxed bonus adds at `level` (`ItemDef.maxed`), as a share: the shell's toast. */
export const maxedMight = (id: ItemId, level: number) => ((ITEMS[id] as ItemDef).maxed ?? []).slice(0, level).reduce((sum, d) => sum + (d.might ?? 0), 0)

/** A held item's stat deltas at its level, with its maxed bonus on top when `maxed`. */
const itemDeltas = ({ id, level }: OwnedItem, maxed: boolean): readonly StatDelta[] => {
  const def: ItemDef = ITEMS[id]
  const own = def.levels.slice(0, level)
  return maxed && def.maxed ? [...own, ...def.maxed.slice(0, level)] : own
}

/** The two cards of a fork, standing in for the move card that reached it (its rarity carries over). */
export const branchOffers = (offer: Extract<Offer, { kind: 'move' }>): Offer[] =>
  ([0, 1] as const).map((branch) => ({ kind: 'branch', id: offer.id, level: offer.level, branch, ...(offer.rarity && { rarity: offer.rarity }) }))

/** Whether a card is a rare or shiny one. */
export const rarityOf = (offer: Offer): Rarity | null => ('rarity' in offer && offer.rarity) || null

/** Stat deltas a playable Pokémon has at an evolution stage (along a branch, when it took one), before held items. */
const starterDeltas = (id: PlayableId, stage: number, branch: BranchId | null = null): StatDelta[] => [
  PLAYABLE[id].stats,
  ...PLAYABLE[id].line.slice(0, stage + 1).map((_, i) => formAt(id, branch, i).bonus),
]

/** Player stats of a playable Pokémon at an evolution stage, without items (used by the inspect panel). */
export const starterStats = (id: PlayableId, stage: number, branch: BranchId | null = null) => applyDeltas(BASE_STATS, starterDeltas(id, stage, branch))

/**
 * Rebuilds player stats from starter (and branch), a legend's awakenings, Poké Mart ranks, evolution stage,
 * held items, buffs, the ability, the Mega form, cursed items, Improviso (`runChoices.ts`) and the stance (Aegislash, Deoxys).
 */
export const recomputeStats = (g: Game) => {
  const p = g.player
  const before = p.stats.maxHp
  const maxed = maxedBonus(p)
  const deltas = applyDeltas(BASE_STATS, [
    ...starterDeltas(p.starter, p.stage, p.branch),
    ...(p.legend ? awakeningDeltas(p.legend.id, p.legend.awakened, p.legend.forms) : []),
    ...rankDeltas(p.ranks),
    ...p.items.flatMap((i) => itemDeltas(i, maxed)),
    ...buffDeltas(p.buffs),
    ...wingDeltas(p.wings),
    ...g.player.moveBuffs.map((b) => b.stats),
    ...abilityDeltas(g, MAX_ITEMS - p.items.length),
    ...(p.mega.active > 0 && p.mega.stone ? [MEGAS[p.mega.stone].stats] : []),
    ...p.curses.held.map((id) => CURSES[id].stats),
    ...bagDeltas(p.bag),
    ...seasonKitDeltas(p.kit),
    ...kitBDeltas(p.kitB, p.stage),
    ...kitSCDeltas(p.kitSC, p.stage),
    ...kitHDeltas(p.kitH, p.stage, p.branch),
    ...linkDeltas(g.coop !== null && g.coop.plusMinus.on, p.starter),
    ...gaKitADeltas(p.kitA, p.stage),
    ...rocketKitDeltas(p.rocket),
    ...kitFDeltas(p.kitF, p.stage),
    ...kitMADeltas(p.kitMA),
    ...megaKitBDeltas(p.megaB),
    ...winterKitBDeltas(p.kitWB, p.stage),
    ...winterKitADeltas(p.kitWA, p.stage),
    ...winterKitCDeltas(p.kitWC),
    ...variantDeltas(p.variant),
    ...improvDeltas(p),
  ])
  // A held evolution (no item for any branch yet) is as strong as with an Everstone.
  const stats = boostStats(stanceStats(deltas, p.special.stance), p.boost + (p.evoHeld ? BAG_ITEMS.everstone.effect.everstone : 0))
  // Versus plays with more HP (`versusStats`), so a rival's moves take a moment.
  p.stats = p.versus ? versusStats(stats) : stats
  if (p.stats.maxHp > before) p.hp += p.stats.maxHp - before
  p.hp = Math.min(p.hp, p.stats.maxHp)
  if (maxed === (p.maxedBuild === true)) return
  // The maxed bonus just came on (or went, a slot let go): the shell tells which items changed.
  if (!maxed) return void delete p.maxedBuild
  p.maxedBuild = true
  g.events.push({ kind: 'maxedBuild', items: p.items.flatMap((i) => ((ITEMS[i.id] as ItemDef).maxed ? [i.id] : [])) })
}

/**
 * Catches the build turning maxed (or not) without a stat rebuild: a move's
 * last upgrade, a move erased or swapped. Cheap per tick: nothing but a look
 * at the items unless one with a maxed bonus is held.
 */
export const watchMaxed = (g: Game) => {
  if (maxedBonus(g.player) !== (g.player.maxedBuild === true)) recomputeStats(g)
}

export const applyOffer = (g: Game, offer: Offer) => {
  const p = g.player
  switch (offer.kind) {
    case 'move': {
      const owned = p.moves.find((m) => m.id === offer.id)
      const slot = p.versus?.learn ?? 0
      if (p.versus) p.versus.learn = 0
      if (owned) owned.level = offer.level
      // The Arena kit's upgrade: the new move takes the slot's place, its level and the forks it took (`versusPacing.ts`).
      else if (slot > 0 && p.moves[slot]) replaceMove(g, p.moves[slot], offer.id, offer.level)
      else p.moves.push({ id: offer.id, level: offer.level, cooldown: 0.2, path: 0 })
      break
    }
    case 'branch': {
      const owned = p.moves.find((m) => m.id === offer.id)
      if (!owned) break
      owned.level = offer.level
      owned.path = withBranch(owned.path ?? 0, offer.level, offer.branch)
      break
    }
    case 'item': {
      const owned = p.items.find((i) => i.id === offer.id)
      if (owned) owned.level = offer.level
      // A swap card drops an item first (`dropItem`); never past the slots.
      else if (p.items.length < MAX_ITEMS) p.items.push({ id: offer.id, level: offer.level })
      recomputeStats(g)
      break
    }
    case 'berry':
      healPlayer(g, 40)
      g.events.push({ kind: 'heal' })
      break
    case 'evolution':
      evolveMove(g, offer.from, offer.to)
      break
    case 'duo':
      fuseMoves(g, offer.from, offer.to)
      break
  }
}

/** A move slot of the acting player's takes `to` at `level`, keeping its forks' path; the old move's lingering hitboxes go. */
const replaceMove = (g: Game, owned: OwnedMove, to: MoveId, level: number) => {
  const from = owned.id
  Object.assign(owned, { id: to, level: Math.min(level, maxMoveLevel(to)), cooldown: 0.3, echo: 0, stacks: 0 })
  retain(g.attacks, (a) => !ownAttack(g, a) || a.move !== from)
  const p = g.player
  burst(g, p.x, p.y - 10, { colors: [TYPE_COLORS[MOVES[to].type], '#ffffff'], count: 40, speed: 140, ttl: 0.7, size: 2, drag: 3 })
}

/** Swaps a move for its evolved form in the same slot, with a celebratory burst. */
const evolveMove = (g: Game, from: MoveId, to: MoveId) => {
  const p = g.player
  const owned = p.moves.find((m) => m.id === from)
  if (!owned) return
  // Its heal on hit carries over (`healInherit.ts`), read before the forks' path goes.
  const heal = inheritedHeal([owned])
  owned.id = to
  owned.level = 1
  owned.cooldown = 0.3
  // The evolved move's upgrades are its own: the old forks' path doesn't apply.
  owned.path = 0
  owned.echo = 0
  inherit(owned, heal)
  // Drop lingering hitboxes of the old move (e.g. Whirlpool's permanent aura).
  retain(g.attacks, (a) => !ownAttack(g, a) || a.move !== from)
  const colors = [TYPE_COLORS[MOVES[to].type], '#ffffff', '#ffd830']
  burst(g, p.x, p.y - 10, { colors, count: 70, speed: 170, ttl: 0.9, size: 2, drag: 3 })
  burst(g, p.x, p.y - 10, { colors: ['#ffffff', '#fff8c0'], count: 30, speed: 60, ttl: 1.2, gravity: -50 })
  shakeScreen(g, 5)
  g.events.push({ kind: 'moveEvolved', from, to })
}

/**
 * Fuses two moves into a duo move: the first one's slot takes it at Lv1, the
 * second's frees up. Both (and the base moves of evolved ones) never come back
 * as offers. A two-colored burst and a white flash mark it.
 */
const fuseMoves = (g: Game, from: readonly [MoveId, MoveId], to: MoveId) => {
  const p = g.player
  const slot = p.moves.find((m) => m.id === from[0])
  const other = p.moves.find((m) => m.id === from[1])
  if (!slot || !other) return
  // The greater heal on hit of the two carries over (`healInherit.ts`), never their sum.
  const heal = inheritedHeal([slot, other])
  // A duo made of an improvised move is still improvised.
  if (from.some((id) => isImprovised(p, id))) p.tm.improvised.push(to)
  Object.assign(slot, { id: to, level: 1, cooldown: 0.4, path: 0, echo: 0, stacks: 0 })
  inherit(slot, heal)
  retain(p.moves, (m) => m.id !== from[1])
  for (const id of from) {
    g.player.banished.add(id)
    const base = evolvedFrom(id)?.from
    if (base) g.player.banished.add(base)
  }
  // Their lingering hitboxes, timed effects and windows go with them.
  retain(g.attacks, (a) => !ownAttack(g, a) || (a.move !== from[0] && a.move !== from[1]))
  retain(p.moveBuffs, (b) => b.move !== from[0] && b.move !== from[1])
  if (p.guard && from.includes(p.guard.move)) p.guard = null
  recomputeStats(g)
  const [a, b] = from.map((id) => TYPE_COLORS[MOVES[id].type])
  burst(g, p.x - 6, p.y - 10, { colors: [a!, '#ffffff'], count: 50, speed: 160, ttl: 0.9, size: 2, drag: 3 })
  burst(g, p.x + 6, p.y - 10, { colors: [b!, '#ffffff'], count: 50, speed: 160, ttl: 0.9, size: 2, drag: 3 })
  burst(g, p.x, p.y - 10, { colors: ['#ffffff', '#fff8c0', '#ffd830'], count: 40, speed: 70, ttl: 1.3, gravity: -50 })
  shakeScreen(g, 6)
  g.flash = Math.max(g.flash, 0.5)
  g.events.push({ kind: 'duoFused', from, to })
}

/** The level a Pokémon at `stage` evolves at in Arena match `s` (its format's, none past its last). */
export const versusEvolveAt = (s: Pick<VersusState, 'format'>, stage: number): number | undefined => rulesOf(s).evolveAt[stage]

/** The next evolution, if the player's level has reached it (into the branch picked, for a branching one; `advancePhase` asks where, or holds it without items). */
export const pendingEvolution = (g: Game) => {
  const p = g.player
  // An Everstone holds the Pokémon in its first form.
  if (p.everstone || p.stage + 1 >= PLAYABLE[p.starter].line.length) return null
  // A branch that ends its line early (Flapple, Appletun) has nowhere further to go. Asked of the branch,
  // never of the dex: Paldean Tauros's line and its Combat Breed keep one number (WAV-292).
  if (branchEnded(p.starter, p.branch, p.stage)) return null
  const stage = formAt(p.starter, p.branch, p.stage)
  const next = formAt(p.starter, p.branch, p.stage + 1)
  // The Arena evolves at its format's own levels (`FormatRules.evolveAt`).
  const at = p.versus && g.versus ? versusEvolveAt(g.versus, p.stage) : stage.evolveAt
  // Gimmighoul's line evolves on its coins too (`rocketEvolves`).
  // Stantler grows into Wyrdeer on Psyshield Bash's KOs too (`winterKitAEvolves`).
  return (at !== undefined && p.level >= at) || rocketEvolves(p) || winterKitAEvolves(p) ? { from: stage.dex, to: next.dex } : null
}
