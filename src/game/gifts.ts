import { GIFT_TITLES, type GiftTitleId } from '../data/achievements'
import { TIER_IDS, type TierId } from '../data/arenaRanked'
import { isSpecialCompanion, type SpecialCompanionId } from '../data/companions'
import { FESTIVALS, type FestivalId } from '../data/festivals'
import { HIDDEN_PLACE_IDS, type HiddenPlaceId } from '../data/places'
import { DEX_REGIONS, type DexRegion } from '../data/nationalDex'
import { giftLegend, isLegend, LEGEND_IDS, LEGENDS, legendFestival, legendPath, type LegendId, type LegendUnlock } from '../data/legends'
import { PATH_IDS, type PathId } from '../data/legendPaths'
import { isDifficulty, type Difficulty } from './difficulty'
import { ERA1_TIERS, isEra1Side, type Era1Side, type Era1Tier } from './era1'
import { parseTitle } from './achievements'
import { HATCHLING_IDS, HATCHLINGS, type HatchlingId, type PlayableId } from '../data/hatchlings'
import { STYLE_SLOTS, styleIds, stylePrice, type StyleId, type StyleSlot } from '../data/style'
import { isPlayable, parseHandle } from './ranking'
import { addToBag, BAG_ITEM_IDS, type BagItem } from './bag'
import { BOTTLE_CAPS, EVO_ITEM_IDS, MAX_CAPS, type EvoItemId } from '../data/shop'
import { capLevel, grantCaps } from './evoItems'
import { captureByGift, type Captures } from './capture'
import { markHatch } from './dex'
import { EGG_TIER_IDS, EGG_TIERS, eggRoom, grantEgg, type EggTier, type Hatch } from './eggs'
import type { Save } from './meta'
import { isRecord, wholeNumber } from './parse'
import { mergeRibbons, parseRibbon, type Ribbon } from './ribbons'
import { isSupporterTier, type SupporterTier } from './supporters'
import { grantShinyPick } from './shinyPicks'
import { unlockShinyStarter } from './shinyStarters'
import { equipStyle, grantStyle, parseStyle, type StyleSave } from './style'
import { grantShadow, reshadow } from './shadow'

/**
 * Presente Misterioso (Mystery Gift): the API keeps an inbox per player
 * (`gifts` table), the game fetches what's unclaimed when it syncs, applies
 * each gift to the save with `applyGift` and marks it claimed. The save keeps
 * the ids it applied (`gifts`, merged as a union), so a gift never lands
 * twice, even if marking it claimed fails. Pure; shared with the API.
 */

/** A style of any slot. */
export type StyleRef = { [S in StyleSlot]: { slot: S; id: StyleId<S> } }[StyleSlot]

/** What a gift brings. A kind this build doesn't know stays unclaimed for a newer one. */
export type GiftContent =
  | { kind: 'egg'; tier: EggTier }
  | { kind: 'coins'; amount: number }
  | { kind: 'title'; title: GiftTitleId }
  | { kind: 'style'; style: StyleRef }
  /** The family hatches shiny right away, with its scene (a family already shiny pays its egg's ₽). */
  | { kind: 'shinyHatch'; family: HatchlingId }
  /** The family unlocked right away, with its scene: a family found outside an egg (research, an encounter, a mini game's catch). A family owned already pays its egg's ₽. */
  | { kind: 'family'; family: HatchlingId }
  /** A Desafio do dia's ribbon (`game/ribbons.ts`), with the day and the place. */
  | { kind: 'ribbon'; ribbon: Ribbon }
  /** A shiny of the player's choice, picked later (`game/shinyPicks.ts`): the supporters' thank-you. */
  | { kind: 'shinyPick' }
  /** A gift-only companion (`data/companions.ts`), taken along at once. */
  | { kind: 'companion'; id: SpecialCompanionId }
  /** `count` of a Bag item (`data/shop.ts`), straight into the Bag. */
  | { kind: 'bag'; item: BagItem; count: number }
  /** A legend captured for the Legend mode (a festival's last prize, Cresselia); `shiny`, its shiny unlocked with it (Poipole's, for three shiny Ultra Beasts). */
  | { kind: 'legend'; legend: LegendId; shiny?: true }
  /** An evolution item owned for good (`data/shop.ts`), found outside the shop (a stone dug up at the mine). One already owned pays `EVO_ITEM_REPEAT`. */
  | { kind: 'evoItem'; item: EvoItemId }
  /** A Shadow Pokémon (`game/shadow.ts`), from the Rocket Game Corner's counter: a family not owned yet hatches too, with its scene. A Shadow owned already changes nothing. */
  | { kind: 'shadow'; family: HatchlingId }
  /** The Shadow Serum, from the same counter: the Purified `id` turns back into a Shadow (`reshadow`); one not Purified by then changes nothing. */
  | { kind: 'reshadow'; id: PlayableId }
  /**
   * A gem shop look (`data/cosmetics.ts`: a hat, a trail, a title… one never sold, or any other), the account's from then on.
   * Nothing of it is kept in the save: the API owns it for the account as it sees the gift opened (`giftedLooks` in
   * `game/gems.ts`, on the save's next push), so a guest's waits for the account. A plain id here, so the simulation's
   * modules never reach the catalog (`coop/simBuild.ts`): whoever reads it checks it (`isCosmeticId`).
   */
  | { kind: 'cosmetic'; id: string }
  /** `count` Quick Incubators (`game/incubator.ts`), to use on walking eggs. */
  | { kind: 'quick'; count: number }
  /** A Bottle Cap (`game/evoItems.ts`) for the save's partner as the gift lands: its next cap level, or, at the top already, the first cap's price in ₽. */
  | { kind: 'cap' }
  /** Several things in one box (New Year's, `game/newYearGift.ts`): they land together under the gift's one id, or wait together. */
  | { kind: 'bundle'; items: readonly BundledContent[] }

/**
 * What a `bundle` may hold: only what lands on the save by itself, with no
 * scene to play and nothing the API must vouch for (`keepGiven`,
 * `giftedLooks`), so those never have to look inside one.
 */
export type BundledContent = { kind: 'egg'; tier: EggTier } | { kind: 'coins'; amount: number } | { kind: 'bag'; item: BagItem; count: number }

export type GiftKind = GiftContent['kind']

/**
 * Why it came: an invite's welcome (from the inviter's handle), friends
 * brought, a donation (`game/supporters.ts`), a present from the game's
 * admin (`game/admin.ts`, from their handle), joining the community
 * Discord with the account linked (`DISCORD_GIFT`), the Noite das Bruxas
 * candy jar and Caça aos Fantasmas, supporting the game on the Noite das Bruxas,
 * the Kecleon Shop's loyalty card and Department Store, or a Festival da
 * Praça's pot reaching a milestone or making the player a Mecenas,
 * being an OG Supporter, an Arena season's peak tier, finding a hidden zone, completing a region's Pokédex, or a top place in the Era 1 Hall da Fama.
 */
export type GiftReason =
  | { kind: 'welcome'; from: string | null }
  | { kind: 'friends'; count: number }
  | { kind: 'support'; tier: SupporterTier }
  | { kind: 'staff'; from: string | null }
  | { kind: 'discord' }
  /** The Noite das Bruxas candy jar (`game/halloween.ts`): made by the game, never listed by the API. */
  | { kind: 'halloween' }
  /** Being a supporter on the Noite das Bruxas (`game/halloween.ts`): made by the game too. */
  | { kind: 'halloweenSupport' }
  /** Natal 2026's thank-you to the supporters (`game/christmasSupport.ts`). */
  | { kind: 'christmasSupport' }
  /** Stage `stage` (1 the first) of Natal 2026's Meta da comunidade reached (`game/christmasGoal.ts`): made by the game too. */
  | { kind: 'christmasGoal'; stage: number }
  /** A rung of Natal 2026's Saco do Delibird, at `presents` earned (`game/christmasSack.ts`): made by the game too. */
  | { kind: 'christmasSack'; presents: number }
  /** Natal 2026's apology for opening hours late (`game/christmasLate.ts`): made by the game too. */
  | { kind: 'christmasLate' }
  /** New Year 2027's thank-you (`game/newYearGift.ts`): made by the game too. */
  | { kind: 'newYear' }
  /** The Noite das Bruxas Caça aos Fantasmas, every night boss beaten (`game/halloween.ts`): made by the game too. */
  | { kind: 'ghostHunt' }
  /** Natal 2026's Caça da Nevasca, every winter boss beaten (`game/blizzardHunt.ts`; `nightmare`: its second lap, all ten in Nightmare runs): made by the game too. */
  | { kind: 'blizzardHunt'; nightmare?: true }
  /** A Kecleon Shop loyalty card milestone (`game/loyalty.ts`): made by the game too. */
  | { kind: 'loyalty'; stamps: number }
  /** The Kecleon Shop grown to the Department Store (`game/loyalty.ts`): made by the game too. */
  | { kind: 'tycoon' }
  /** A Festival da Praça's pot reached the milestone of `pot` ₽ (`game/festival.ts`): made by the game too. */
  | { kind: 'festival'; festival: FestivalId; pot: number }
  /** Donating `FESTIVAL.patron` ₽ or more within a festival (`game/festival.ts`): made by the game too. */
  | { kind: 'patron'; festival: FestivalId }
  /** Having supported the game before Patreon (`OG_GIFT` in `game/supporters.ts`). */
  | { kind: 'og' }
  /** The peak tier `tier` reached in the Arena's ranked season `season` (`game/arenaRewards.ts`). */
  | { kind: 'arenaSeason'; season: number; tier: TierId }
  /** Hidden zone `zone` found for the first time (`game/hiddenGifts.ts`): made by the game too. */
  | { kind: 'hiddenZone'; zone: HiddenPlaceId }
  /** A family found outside an egg (`game/seasonOneUnlocks.ts`): an encounter or research, made by the game too, or a mini game's catch (fishing, the Safari, the Escavação), sent by the API. */
  | { kind: 'season'; way: 'find' | 'research' | 'fishing' | 'safari' | 'dig' }
  /** A region's Pokédex complete, or every region's (`national`): made by the game too (`game/dexRegions.ts`). */
  | { kind: 'dex'; region: DexRegion | 'national' }
  /** `percent` of the National Dex caught: made by the game too (`game/dexMilestones.ts`). */
  | { kind: 'dexCaught'; percent: number }
  /** A first Pokémon taken to the last mastery milestone: made by the game too (`game/mastery.ts`). */
  | { kind: 'mastery' }
  /** Every Ultra Wormhole's beast captured: Poipole (`game/ultraGifts.ts`), made by the game too. */
  | { kind: 'ultraBeasts' }
  /** The Era 1 Hall da Fama (`game/era1.ts`): the tier, and the board and place that earned it. Sent by the API from its own boards. */
  | { kind: 'era1'; tier: Era1Tier; rank: number; side: Era1Side; difficulty: Difficulty }
  /** Team Rocket's Game Corner prize counter (`data/rocketCorner.ts`): sent by the API, which took the tokens. */
  | { kind: 'rocket' }
  /** A present opened at Natal 2026's Chalé do Delibird (`data/chaletGifts.ts`): sent by the API, which opened the box. */
  | { kind: 'chalet' }
  /** A top place `rank` on a week's Concurso de Insetos board (`data/safari.ts`), sent by the API from its own board. */
  | { kind: 'bugContest'; rank: number }
  /**
   * A Safári habitat's Pokédex filled (`habitat`, a `SafariHabitat` id), or every habitat's (null), sent by the API from its own
   * catches. Kept a plain id here so the simulation's modules never reach the Safári's (`coop/simBuild.ts`).
   */
  | { kind: 'safariDex'; habitat: string | null }
  /** A legend path's legend (`game/legendPaths.ts`): made by the game, or (Meltan's Mystery Box) sent by the API. */
  | { kind: 'path'; path: PathId }
  /** A legend's road (`game/questGifts.ts`): all three Swords of Justice captured (Keldeo), or Dialga and Palkia (the title). Made by the game too. */
  | { kind: 'quest'; way: 'swords' | 'creation' }

export type Gift = { id: string; content: GiftContent; reason: GiftReason | null }

/**
 * The thank-you for joining the community Discord: a shiny Noibat (Echoed
 * Voice, in Discord's purple), once per account, when linking puts the
 * player in the server. The Discord screen shows it before they link.
 */
export const DISCORD_GIFT = { kind: 'shinyHatch', family: 'noibat' } as const satisfies GiftContent

/** What an evolution item dug up already owned pays instead (a tenth of its shop price). */
export const EVO_ITEM_REPEAT = 1000

/** Most coins one gift may bring. */
const MAX_COINS = 100_000

/** Most items of one kind a Bag gift may bring. */
const MAX_BAG = 20

/** Gift ids are the API's uuids; anything longer than this isn't one. */
const MAX_ID = 64

/** A look's id as a gift carries it: a catalog key's shape (the catalog itself is the reader's to check). */
const LOOK_ID = /^[A-Za-z][A-Za-z0-9]{0,39}$/

const isOneOf = <T extends string>(v: unknown, ids: readonly T[]): v is T => ids.some((id) => id === v)

const FESTIVAL_IDS: readonly FestivalId[] = FESTIVALS.map((f) => f.id)

const parseStyleRef = (v: unknown): StyleRef | null => {
  if (!isRecord(v)) return null
  const slot = STYLE_SLOTS.find((s) => s === v.slot)
  if (slot === 'frame' && isOneOf(v.id, styleIds('frame'))) return { slot, id: v.id }
  if (slot === 'background' && isOneOf(v.id, styleIds('background'))) return { slot, id: v.id }
  if (slot === 'wallpaper' && isOneOf(v.id, styleIds('wallpaper'))) return { slot, id: v.id }
  return null
}

/** What a bundle may hold, or null for anything else. */
const parseBundled = (v: unknown): BundledContent | null => {
  if (!isRecord(v)) return null
  switch (v.kind) {
    case 'egg':
      return isOneOf(v.tier, EGG_TIER_IDS) ? { kind: 'egg', tier: v.tier } : null
    case 'coins': {
      const amount = wholeNumber(v.amount, MAX_COINS)
      return amount > 0 ? { kind: 'coins', amount } : null
    }
    case 'bag': {
      const count = wholeNumber(v.count, MAX_BAG)
      return isOneOf(v.item, BAG_ITEM_IDS) && count > 0 ? { kind: 'bag', item: v.item, count } : null
    }
    default:
      return null
  }
}

/** A gift's content, or null for a kind (or a value) this build doesn't know. */
export const parseGiftContent = (v: unknown): GiftContent | null => {
  if (!isRecord(v)) return null
  switch (v.kind) {
    case 'egg':
    case 'coins':
    case 'bag':
      return parseBundled(v)
    case 'bundle': {
      // One thing this build doesn't know and the whole gift waits for a newer one: never a part of it.
      const items = Array.isArray(v.items) ? v.items.map(parseBundled) : []
      const known = items.flatMap((c) => c ?? [])
      return known.length > 0 && known.length === items.length ? { kind: 'bundle', items: known } : null
    }
    case 'title':
      return isOneOf(v.title, GIFT_TITLES) ? { kind: 'title', title: v.title } : null
    case 'style': {
      const style = parseStyleRef(v.style)
      return style ? { kind: 'style', style } : null
    }
    case 'shinyHatch':
      return isOneOf(v.family, HATCHLING_IDS) ? { kind: 'shinyHatch', family: v.family } : null
    case 'family':
      return isOneOf(v.family, HATCHLING_IDS) ? { kind: 'family', family: v.family } : null
    case 'ribbon': {
      const ribbon = parseRibbon(v.ribbon)
      return ribbon ? { kind: 'ribbon', ribbon } : null
    }
    case 'shinyPick':
      return { kind: 'shinyPick' }
    case 'companion':
      return isSpecialCompanion(v.id) ? { kind: 'companion', id: v.id } : null
    case 'legend':
      return isLegend(v.legend) ? { kind: 'legend', legend: v.legend, ...(v.shiny === true && { shiny: true }) } : null
    case 'evoItem':
      return isOneOf(v.item, EVO_ITEM_IDS) ? { kind: 'evoItem', item: v.item } : null
    case 'shadow':
      return isOneOf(v.family, HATCHLING_IDS) ? { kind: 'shadow', family: v.family } : null
    case 'reshadow':
      return isPlayable(v.id) ? { kind: 'reshadow', id: v.id } : null
    case 'cosmetic':
      return typeof v.id === 'string' && LOOK_ID.test(v.id) ? { kind: 'cosmetic', id: v.id } : null
    case 'quick': {
      const count = wholeNumber(v.count, MAX_BAG)
      return count > 0 ? { kind: 'quick', count } : null
    }
    case 'cap':
      return { kind: 'cap' }
    default:
      return null
  }
}

const parseReason = (v: unknown): GiftReason | null => {
  if (!isRecord(v)) return null
  if (v.kind === 'welcome') return { kind: 'welcome', from: parseHandle(v.from) }
  if (v.kind === 'friends') return { kind: 'friends', count: wholeNumber(v.count) }
  if (v.kind === 'support' && isSupporterTier(v.tier)) return { kind: 'support', tier: v.tier }
  if (v.kind === 'staff') return { kind: 'staff', from: parseHandle(v.from) }
  if (v.kind === 'discord') return { kind: 'discord' }
  if (v.kind === 'halloween') return { kind: 'halloween' }
  if (v.kind === 'halloweenSupport') return { kind: 'halloweenSupport' }
  if (v.kind === 'christmasSupport') return { kind: 'christmasSupport' }
  if (v.kind === 'christmasGoal') return { kind: 'christmasGoal', stage: wholeNumber(v.stage) }
  if (v.kind === 'christmasSack') return { kind: 'christmasSack', presents: wholeNumber(v.presents) }
  if (v.kind === 'christmasLate') return { kind: 'christmasLate' }
  if (v.kind === 'newYear') return { kind: 'newYear' }
  if (v.kind === 'ghostHunt') return { kind: 'ghostHunt' }
  if (v.kind === 'blizzardHunt') return v.nightmare === true ? { kind: 'blizzardHunt', nightmare: true } : { kind: 'blizzardHunt' }
  if (v.kind === 'loyalty') return { kind: 'loyalty', stamps: wholeNumber(v.stamps) }
  if (v.kind === 'tycoon') return { kind: 'tycoon' }
  if (v.kind === 'festival' && isOneOf(v.festival, FESTIVAL_IDS)) return { kind: 'festival', festival: v.festival, pot: wholeNumber(v.pot) }
  if (v.kind === 'patron' && isOneOf(v.festival, FESTIVAL_IDS)) return { kind: 'patron', festival: v.festival }
  if (v.kind === 'og') return { kind: 'og' }
  if (v.kind === 'arenaSeason' && isOneOf(v.tier, TIER_IDS)) return { kind: 'arenaSeason', season: wholeNumber(v.season), tier: v.tier }
  if (v.kind === 'hiddenZone' && isOneOf(v.zone, HIDDEN_PLACE_IDS)) return { kind: 'hiddenZone', zone: v.zone }
  if (v.kind === 'path' && isOneOf(v.path, PATH_IDS)) return { kind: 'path', path: v.path }
  if (v.kind === 'season' && (v.way === 'find' || v.way === 'research' || v.way === 'fishing' || v.way === 'safari' || v.way === 'dig')) return { kind: 'season', way: v.way }
  if (v.kind === 'dex' && (v.region === 'national' || isOneOf(v.region, DEX_REGIONS))) return { kind: 'dex', region: v.region }
  if (v.kind === 'dexCaught') return { kind: 'dexCaught', percent: wholeNumber(v.percent, 100) }
  if (v.kind === 'mastery') return { kind: 'mastery' }
  if (v.kind === 'rocket') return { kind: 'rocket' }
  if (v.kind === 'chalet') return { kind: 'chalet' }
  if (v.kind === 'bugContest') return { kind: 'bugContest', rank: wholeNumber(v.rank) }
  if (v.kind === 'safariDex') return { kind: 'safariDex', habitat: typeof v.habitat === 'string' && /^[a-z]{1,16}$/.test(v.habitat) ? v.habitat : null }
  if (v.kind === 'era1' && isOneOf(v.tier, ERA1_TIERS) && isEra1Side(v.side) && isDifficulty(v.difficulty)) return { kind: 'era1', tier: v.tier, rank: wholeNumber(v.rank), side: v.side, difficulty: v.difficulty }
  return null
}

const isGiftId = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= MAX_ID

/** A gift from the API (`{ id, content, reason }`), or null when this build can't apply it. */
export const parseGift = (v: unknown): Gift | null => {
  if (!isRecord(v) || !isGiftId(v.id)) return null
  const content = parseGiftContent(v.content)
  return content && { id: v.id, content, reason: parseReason(v.reason) }
}

/**
 * What applying a gift came to: `applied` with the new save (and the hatch
 * to show, for a shiny hatch), `claimed` when the save already has it (just
 * mark it claimed again), or `wait` when it can't land yet (an egg with the
 * incubator full, alone or in a bundle: it stays in the inbox, whole, until there's room).
 */
export type GiftOutcome = { status: 'applied'; save: Save; hatch: Hatch | null } | { status: 'claimed' } | { status: 'wait' }

/** The family's shiny, hatched on the spot (`hatchEgg`'s rules: a family shiny already pays its egg's ₽). */
const shinyHatch = (save: Save, id: HatchlingId): { save: Save; hatch: Hatch } => {
  const tier = HATCHLINGS[id].egg
  const duplicate = save.hatched[id]?.shiny === true
  const refund = duplicate ? EGG_TIERS[tier].refund : 0
  return {
    save: {
      ...save,
      hatched: duplicate ? save.hatched : { ...save.hatched, [id]: { shiny: true } },
      wallet: save.wallet + refund,
      dex: markHatch(save.dex, HATCHLINGS[id].line.map((stage) => stage.dex), true),
    },
    hatch: { id, tier, shiny: true, duplicate, refund, guaranteed: false },
  }
}

/** The family in normal colors, hatched on the spot (a family owned already pays its egg's ₽). */
const familyHatch = (save: Save, id: HatchlingId): { save: Save; hatch: Hatch } => {
  const tier = HATCHLINGS[id].egg
  const duplicate = save.hatched[id] !== undefined
  const refund = duplicate ? EGG_TIERS[tier].refund : 0
  return {
    save: {
      ...save,
      hatched: duplicate ? save.hatched : { ...save.hatched, [id]: { shiny: false } },
      wallet: save.wallet + refund,
      dex: markHatch(save.dex, HATCHLINGS[id].line.map((stage) => stage.dex), false),
    },
    hatch: { id, tier, shiny: false, duplicate, refund, guaranteed: false },
  }
}

/** Owns and wears a style. Narrowing per slot keeps each id with its own slot for the type checker. */
const wear = (style: StyleSave, ref: StyleRef): StyleSave => {
  const put = <S extends StyleSlot>(slot: S, id: StyleId<S>) => equipStyle(grantStyle(style, slot, id), slot, id)
  return ref.slot === 'frame' ? put(ref.slot, ref.id) : ref.slot === 'background' ? put(ref.slot, ref.id) : put(ref.slot, ref.id)
}

/**
 * The content on the save, with the hatch to show if it was one. Titles and
 * styles are worn right away; a ribbon joins the day's; a shiny pick leaves
 * its ticket (under the gift's `id`) for the player to spend; a companion
 * walks along from the next run; Bag items wait in the Bag; a look goes to
 * the account's wardrobe (the API's, `giftedLooks`).
 */
const give = (save: Save, content: GiftContent, id: string): { save: Save; hatch: Hatch | null } => {
  switch (content.kind) {
    case 'egg':
      return { save: grantEgg(save, content.tier).save, hatch: null }
    case 'coins':
      return { save: { ...save, wallet: save.wallet + content.amount }, hatch: null }
    case 'title':
      return { save: { ...save, titles: save.titles.includes(content.title) ? save.titles : [...save.titles, content.title], title: content.title }, hatch: null }
    case 'style':
      return { save: { ...save, style: wear(save.style, content.style) }, hatch: null }
    case 'shinyHatch':
      return shinyHatch(save, content.family)
    case 'family':
      return familyHatch(save, content.family)
    case 'ribbon':
      return { save: { ...save, ribbons: mergeRibbons(save.ribbons, [content.ribbon]) }, hatch: null }
    case 'shinyPick':
      return { save: grantShinyPick(save, id), hatch: null }
    case 'companion':
      return {
        save: { ...save, companions: save.companions.includes(content.id) ? save.companions : [...save.companions, content.id], companion: { id: content.id, shiny: false } },
        hatch: null,
      }
    case 'bag':
      return { save: { ...save, bag: addToBag(save.bag, content.item, content.count) }, hatch: null }
    case 'legend':
      return { save: { ...save, legends: captureByGift(save.legends, content.legend), shinyStarters: content.shiny ? unlockShinyStarter(save.shinyStarters, content.legend) : save.shinyStarters }, hatch: null }
    case 'evoItem':
      return { save: save.evo.includes(content.item) ? { ...save, wallet: save.wallet + EVO_ITEM_REPEAT } : { ...save, evo: [...save.evo, content.item] }, hatch: null }
    case 'shadow': {
      // A family not owned yet comes along, hatched (with no ₽ for a duplicate: the Shadow is the prize).
      const hatched = save.hatched[content.family] === undefined ? familyHatch(save, content.family) : { save, hatch: null }
      return { save: { ...hatched.save, shadows: grantShadow(hatched.save.shadows, content.family) }, hatch: hatched.hatch }
    }
    case 'reshadow':
      return { save: { ...save, shadows: reshadow(save.shadows, content.id) }, hatch: null }
    case 'cosmetic':
      // The look is the account's, not the save's: the gift's id on the save is what the API grants it from.
      return { save, hatch: null }
    case 'quick': {
      const { quick } = save.incubator
      return { save: { ...save, incubator: { ...save.incubator, quick: { ...quick, got: quick.got + content.count } } }, hatch: null }
    }
    case 'cap': {
      const level = capLevel(save.caps, save.partner)
      return { save: level >= MAX_CAPS ? { ...save, wallet: save.wallet + BOTTLE_CAPS.prices[0] } : { ...save, caps: grantCaps(save.caps, save.partner, level + 1) }, hatch: null }
    }
    case 'bundle':
      return { save: content.items.reduce((s, item) => give(s, item, id).save, save), hatch: null }
  }
}

/** The eggs a gift puts in the incubator: it needs room for every one of them to land. */
const eggsIn = (content: GiftContent) => (content.kind === 'bundle' ? content.items : [content]).filter((c) => c.kind === 'egg').length

/** Applies a gift once: its id joins the save's `gifts`, so the same gift again is only `claimed`. */
export const applyGift = (save: Save, gift: Gift): GiftOutcome => {
  if (save.gifts.includes(gift.id)) return { status: 'claimed' }
  if (eggsIn(gift.content) > eggRoom(save)) return { status: 'wait' }
  const given = give(save, gift.content, gift.id)
  return { status: 'applied', save: { ...given.save, gifts: [...given.save.gifts, gift.id] }, hatch: given.hatch }
}

/**
 * The gift to open next of those waiting: the oldest that can land now, else
 * the oldest (`blocked`: an egg waiting for room in the incubator). Null when none waits.
 */
export const giftToOpen = (save: Save, waiting: readonly Gift[]): { gift: Gift; blocked: boolean } | null => {
  const open = waiting.find((g) => applyGift(save, g).status !== 'wait')
  const gift = open ?? waiting[0]
  return gift ? { gift, blocked: !open } : null
}

/* ---------------- Save field ---------------- */

/** The save's `gifts`: the ids of the gifts applied, without duplicates. */
export const parseClaimedGifts = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter(isGiftId))] : [])

/** Both lists in one (a union), sorted so the merge comes out the same either way. */
export const mergeClaimedGifts = (a: readonly string[], b: readonly string[]): string[] => [...new Set([...a, ...b])].sort()

/* ---------------- What only a gift brings ---------------- */

/** Whether a legend only ever comes as a gift (`keepGiven` keeps it only with one): a festival's, Poipole, the paths', Keldeo and Manaphy. */
const onlyGiven = (id: LegendId) => {
  const unlock: LegendUnlock = LEGENDS[id].unlock
  return legendFestival(id) !== null || giftLegend(id) || legendPath(id) !== null || unlock.swords === true || unlock.egg === true || unlock.dig === true
}

/**
 * `save` with only the gift-only rewards the API really sent: `given` is
 * every gift of the player (claimed or not). Gift titles, ribbons, shiny
 * tickets, the styles never sold (a `null` price), the festival legends
 * (Cresselia), Poipole (the Ultra Beasts' gift), Keldeo (the Swords' gift), Manaphy (the Safári cove's egg), the path legends (Zygarde, Kubfu, Meltan, Solgaleo, Lunala) and Diancie (the Escavação's) can't be earned on the device, so whatever else a save lists
 * came from editing it. The equipped title and styles fall back when they go,
 * and so does the companion with the Supporter title. The API runs it on
 * every push.
 */
export const keepGiven = (save: Save, given: readonly Pick<Gift, 'id' | 'content'>[]): Save => {
  const contents = given.map((g) => g.content)
  const titles = save.titles.filter((t) => contents.some((c) => c.kind === 'title' && c.title === t))
  const ribbons = mergeRibbons([], contents.flatMap((c) => (c.kind === 'ribbon' && save.ribbons.some((r) => r.day === c.ribbon.day) ? [c.ribbon] : [])))
  const tickets = new Set(given.flatMap((g) => (g.content.kind === 'shinyPick' ? [g.id] : [])))
  const styles = contents.flatMap((c) => (c.kind === 'style' ? [c.style] : []))
  const kept = <S extends StyleSlot>(slot: S, ids: readonly StyleId<S>[]) =>
    ids.filter((id) => stylePrice(slot, id) !== null || styles.some((s) => s.slot === slot && s.id === id))
  const owned = { frame: kept('frame', save.style.owned.frame), background: kept('background', save.style.owned.background), wallpaper: kept('wallpaper', save.style.owned.wallpaper) }
  // A festival's, a path's or the Swords' legend (Keldeo) comes only as a gift; one won in a fight is the save's own.
  const vouched = (id: LegendId) => !onlyGiven(id) || contents.some((c) => c.kind === 'legend' && c.legend === id)
  const legends: Captures = Object.fromEntries(LEGEND_IDS.flatMap((id) => (save.legends[id] !== undefined && vouched(id) ? [[id, save.legends[id]]] : [])))
  return {
    ...save,
    legends,
    titles,
    title: parseTitle(save.title, save.achievements.unlocked, titles),
    ribbons,
    shinyPicks: save.shinyPicks.filter((p) => tickets.has(p.id)),
    style: parseStyle({ owned, equipped: save.style.equipped }),
    companion: titles.includes('supporter') ? save.companion : null,
  }
}
