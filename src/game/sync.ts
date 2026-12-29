import { mergeAchievements, mergeGiftTitles } from './achievements'
import { mergeRoamers, mergeRushBest, mergeShinyRoamers } from './questSave'
import { mergeAttempts } from './attempt'
import { mergeClaimedGifts } from './gifts'
import { CLEARABLE, mergeClears, type Clears } from './clears'
import { mergeHalloween } from './halloween'
import { mergeChristmas } from './christmasSave'
import { mergeCaptures } from './capture'
import { LEGEND_IDS } from '../data/legends'
import { mergeMythicalPity } from './mythicalHunt'
import { mergeBag } from './bag'
import { mergeShop, shopInvested } from './shop'
import { mergeTms } from './tmShelf'
import { mergeCaps, mergeEvoItems } from './evoItems'
import { mergeCaravan } from './caravan'
import { mergeStyle } from './style'
import { STYLE_SLOTS } from '../data/style'
import { mergeDex, type Pokedex } from './dex'
import { incubatorSlots, mergeEggPity, mergeHatched, mergeIncubated } from './eggs'
import { mergeIncubator, slotsInvested } from './incubator'
import { SAVE_VERSION, totalSpent, UPGRADE_IDS, type Ranks, type Save, type UpgradeId } from './meta'
import { mergeMissions } from './missions'
import { mergeRibbons } from './ribbons'
import { mergeFinds, mergeResearch } from './seasonOneUnlocks'
import { cosmogAhead, mergePaths } from './legendPaths'
import { mergeShinyStarters } from './shinyStarters'
import { mergeShinyPicks } from './shinyPicks'
import { mergeCompanions } from './supporters'
import { mergeShadows } from './shadow'
import { mergeHideout } from './hideoutPass'
import { mergeGuideSeen } from './arenaGuideSeen'
import { mergeRealmForms } from './realmForms'
import { mergePromosSeen } from './promoSeen'
import { combosBehind, mergeCombos } from './combos'
import { masteryBehind, mergeMastery } from './mastery'
import { buildsBehind, legacyBuilds, mergeBuildSets, withBuildSets } from './builds'

/**
 * Account sync rules, shared by the game and the API (`server/`): how two
 * saves become one, and what a push stores. Pure, so both sides agree.
 */

/**
 * Everything a save ever got in ₽: the wallet plus what its upgrades cost,
 * what it invested in the shop's level and the incubator's slots, and what it
 * spent on the Vitrine, on styles, on Quick Incubators and in the Festival da
 * Praça's fountain (`donateFrom`). Buying, investing, donating or refunding
 * doesn't change it.
 */
const worth = (s: Save) => s.wallet + totalSpent(s.ranks) + shopInvested(s.shop.level) + slotsInvested(s.incubator.slots) + s.spent

/**
 * Two saves of the same player in one (a guest save joining an account, or
 * two devices that played apart). Every rule keeps the larger side, so the
 * result never loses progress and merging it again with either save changes
 * nothing:
 *
 * - Collection: the Pokédex, hatched families and unlocked achievements are
 *   unions; the incubator and its waiting line keep the most eggs of each tier as one pool (`mergeIncubated`), up
 *   to the merged slots. Its upgrades: the most slots bought, and the Quick
 *   Incubators' got and used counters at the larger side (`mergeIncubator`).
 *   The egg pity: each kind's count at the larger side (`mergeEggPity`).
 * - Upgrades, records, counters and mission progress keep the larger value
 *   (missions of an older day or week give way to the current ones).
 * - ₽: the larger fortune (wallet plus upgrades, the shop's level, the
 *   incubator's slots and other spending, see `worth`) wins, minus what the
 *   merged upgrades, shop level and slots cost and the larger spending, so ₽
 *   spent on one side and kept on the other isn't counted twice.
 * - The title: `incoming`'s, if it shows one.
 * - The difficulty and the partner picked last: `incoming`'s, settings rather than progress.
 * - Shiny starters: a union; each Normal/Shiny pick (a shiny hatch's too) is
 *   `incoming`'s when it has one, else `base`'s, so a hatch switched to Normal stays so.
 * - The bag: each item's got and used counters keep the larger side; what's
 *   armed is `incoming`'s. The shop: the higher level; the most recent day,
 *   the most bought of each card and the gift taken on either side on the
 *   same day; the wishlist is `incoming`'s; the visits, the later day's (the
 *   longer streak on the same day, `mergeVisit`); the loyalty stamps, the
 *   larger count (its milestones are gifts, kept above). Styles: a union, worn as `incoming`.
 * - Gift titles and the ids of the Mystery Gifts applied: unions, so a gift
 *   applied on either side never lands again.
 * - Ribbons: a union, one per day (the better one if both sides had that day).
 * - Shiny picks: a union by ticket; a pick made on either side stays made.
 * - The companion: `incoming`'s, if it has one (like the title); gift-only companions: a union.
 * - Branches taken: per family, `incoming`'s when it has one (like the partner).
 * - Clears: a union, each Pokémon at the harder difficulty of the two.
 * - The Noite das Bruxas candy jar: the fuller one (its rewards are gifts, kept above) and the larger
 *   spending at Duskull's stall; its Caça aos Fantasmas: a union.
 * - Natal 2026: the larger count of presents earned and the larger spending; the winter bosses hunted, on each lap of the hunt: a union (`mergeChristmas`).
 * - Legend captures: each legend's win count at the larger side (a shiny
 *   captured is a `shinyStarters` key, a union like the rest).
 * - Roamers: each one's lower share of HP left (`mergeRoamers`), and the ones
 *   back shiny until caught a union (`mergeShinyRoamers`); neither keeps a
 *   side that missed the latest capture of that legend.
 * - The TM case: TMs owned and TMs runs taught are unions; the armed picks
 *   are `incoming`'s (`mergeTms`). Evolution items: a union. Bottle Caps:
 *   each Pokémon at the higher level (`mergeCaps`). What they cost is in `spent`.
 * - Meowth's caravan: the later weekend's; on the same weekend, what either
 *   side bought (a union) and the haggle made on either (`mergeCaravan`).
 * - The Desafio do dia attempt: the later day (`base`'s on the same day).
 * - Temporada 1's encounters: a union; its research: each chain at the side further along, the partners a union (`mergeResearch`).
 * - The Rocket Hideout's pass: the later day it was given and the later it was used, Giovanni's clears the higher (`mergeHideout`).
 * - Shadow Pokémon: a union; the side with the later purify or Shadow Serum (`rev`) decides purified and the gauge, else purified wins and the further gauge; `incoming`'s pick (`mergeShadows`).
 * - The legend paths: the Cube's Cells and Cores and Meltan's Hex Nuts at the larger side; Cosmog's research and the
 *   legends it grew into, unions, its run counts the side further along's; the Torre's trials a union (`mergePaths`).
 * - The gem promotions' lobby campaigns seen: a union (`mergePromosSeen`), so a campaign shown on one device never opens on another.
 * - Como jogar a Arena seen: either side's (`mergeGuideSeen`), so it opens by itself once per account.
 * - The Poké Realm's forms: per line, `incoming`'s pick over `base`'s (`mergeRealmForms`).
 * - The Dojo's builds: per family, every build neither side deleted, the later save of each, one of two that plan the
 *   same, and `incoming`'s pick (`mergeBuildSets`); `builds` is the picked ones again.
 * - The combo album: a union, of the duos and of each one's pairs (`mergeCombos`).
 * - The mastery: each Pokémon's runs and the last milestone paid at the larger side (`mergeMastery`); what the milestones paid (₽, the Bag, Quick Incubators) merges by its own rule above.
 */
export const mergeSaves = (base: Save, incoming: Save): Save => {
  const ranks: Ranks = Object.fromEntries(UPGRADE_IDS.map((id) => [id, Math.max(base.ranks[id], incoming.ranks[id])])) as Record<UpgradeId, number>
  const spent = Math.max(base.spent, incoming.spent)
  const shop = mergeShop(base.shop, incoming.shop)
  const incubator = mergeIncubator(base.incubator, incoming.incubator)
  const buildSets = mergeBuildSets(base.buildSets, incoming.buildSets)
  return {
    version: SAVE_VERSION,
    wallet: Math.max(0, Math.max(worth(base), worth(incoming)) - totalSpent(ranks) - shopInvested(shop.level) - slotsInvested(incubator.slots) - spent),
    ranks,
    dex: mergeDex(base.dex, incoming.dex),
    ...mergeIncubated(base, incoming, incubatorSlots({ incubator })),
    incubator,
    hatched: mergeHatched(base.hatched, incoming.hatched),
    eggPity: mergeEggPity(base.eggPity, incoming.eggPity),
    missions: mergeMissions(base.missions, incoming.missions),
    achievements: mergeAchievements(base.achievements, incoming.achievements),
    title: incoming.title ?? base.title,
    difficulty: incoming.difficulty,
    partner: incoming.partner,
    shinyStarters: mergeShinyStarters(base.shinyStarters, incoming.shinyStarters),
    bag: mergeBag(base.bag, incoming.bag),
    shop,
    style: mergeStyle(base.style, incoming.style),
    spent,
    titles: mergeGiftTitles(base.titles, incoming.titles),
    gifts: mergeClaimedGifts(base.gifts, incoming.gifts),
    ribbons: mergeRibbons(base.ribbons, incoming.ribbons),
    shinyPicks: mergeShinyPicks(base.shinyPicks, incoming.shinyPicks),
    companion: incoming.companion ?? base.companion,
    companions: mergeCompanions(base.companions, incoming.companions),
    branches: { ...base.branches, ...incoming.branches },
    clears: mergeClears(base.clears, incoming.clears),
    halloween: mergeHalloween(base.halloween, incoming.halloween),
    christmas: mergeChristmas(base.christmas, incoming.christmas),
    legends: mergeCaptures(base.legends, incoming.legends),
    roamers: mergeRoamers(base.roamers, incoming.roamers, { a: base.legends, b: incoming.legends }),
    shinyRoamers: mergeShinyRoamers(base.shinyRoamers, incoming.shinyRoamers, { a: base.legends, b: incoming.legends }),
    rush: mergeRushBest(base.rush, incoming.rush),
    mythicalPity: mergeMythicalPity(base.mythicalPity, incoming.mythicalPity),
    tms: mergeTms(base.tms, incoming.tms),
    evo: mergeEvoItems(base.evo, incoming.evo),
    caps: mergeCaps(base.caps, incoming.caps),
    caravan: mergeCaravan(base.caravan, incoming.caravan),
    attempt: mergeAttempts(base.attempt, incoming.attempt),
    buildSets,
    builds: legacyBuilds(buildSets),
    finds: mergeFinds(base.finds, incoming.finds),
    shinyFinds: mergeFinds(base.shinyFinds, incoming.shinyFinds),
    research: mergeResearch(base.research, incoming.research),
    shadows: mergeShadows(base.shadows, incoming.shadows),
    hideout: mergeHideout(base.hideout, incoming.hideout),
    paths: mergePaths(base.paths, incoming.paths),
    promos: mergePromosSeen(base.promos, incoming.promos),
    arenaGuide: mergeGuideSeen(base.arenaGuide, incoming.arenaGuide),
    realmForms: mergeRealmForms(base.realmForms, incoming.realmForms),
    combos: mergeCombos(base.combos, incoming.combos),
    mastery: mergeMastery(base.mastery, incoming.mastery),
  }
}

/**
 * A save as the account stores it. `revision` goes up by one with every push;
 * `build` is the newest game build that pushed it (`Push.build`), null until
 * a build that sends one does.
 */
export type Stored = { save: Save; revision: number; build: number | null }

/**
 * What a device sends: its save, the revision it last got from the account
 * (null if it never synced) and its build (`__GAME_BUILT__`, the build's commit
 * time in seconds; null from a game too old to send it).
 */
export type Push = { save: Save; base: number | null; build: number | null }

/**
 * A push body's `build` as the API takes it: a whole number of seconds no later
 * than a day past `now` (ms), else null, as from a game too old to send one. A
 * build from the future would mark every real build older and merge their pushes.
 */
export const pushBuild = (raw: unknown, now: number): number | null =>
  typeof raw === 'number' && Number.isSafeInteger(raw) && raw > 0 && raw <= now / 1000 + 86_400 ? raw : null

const missing = <T>(have: readonly T[], need: readonly T[]) => need.some((x) => !have.includes(x))

/** Whether `need` has a key `have` lacks (a hatched family, a shiny starter). */
const missingKey = (have: object, need: object) => missing(Object.keys(have), Object.keys(need))

/** Whether `have`'s Pokédex lacks a species, a defeat or a flag (caught, shiny) of `need`'s. */
const dexBehind = (have: Pokedex, need: Pokedex) =>
  Object.entries(need).some(([n, [defeated, flags]]) => {
    const mark = have[Number(n)]
    return !mark || mark[0] < defeated || (flags & ~mark[1]) !== 0
  })

/** Whether `have` lacks a clear of `need`'s, or holds one at an easier difficulty. */
const clearsBehind = (have: Clears, need: Clears) => {
  const merged = mergeClears(have, need)
  return CLEARABLE.some((id) => merged[id] !== have[id])
}

/**
 * The collection a save only ever adds to: families hatched, the Pokédex,
 * medals, shiny starters, clears, the Mystery Gifts applied and what they
 * brought (titles, ribbons, companions), styles, TMs and evolution items
 * owned, Temporada 1's finds, the Dojo's builds not deleted, the combo album, the mastery. Whether `save` lacks any of `stored`'s.
 */
const collectionBehind = (save: Save, stored: Save) =>
  missingKey(save.hatched, stored.hatched) ||
  dexBehind(save.dex, stored.dex) ||
  missing(save.achievements.unlocked, stored.achievements.unlocked) ||
  missingKey(save.shinyStarters, stored.shinyStarters) ||
  clearsBehind(save.clears, stored.clears) ||
  missing(save.gifts, stored.gifts) ||
  missing(save.titles, stored.titles) ||
  missing(save.ribbons.map((r) => r.day), stored.ribbons.map((r) => r.day)) ||
  missing(save.companions, stored.companions) ||
  STYLE_SLOTS.some((slot) => missing<string>(save.style.owned[slot], stored.style.owned[slot])) ||
  missing(save.tms.owned, stored.tms.owned) ||
  missing(save.evo, stored.evo) ||
  missing(save.finds, stored.finds) ||
  missing(save.shinyFinds, stored.shinyFinds) ||
  buildsBehind(save.buildSets, stored.buildSets) ||
  combosBehind(save.combos, stored.combos) ||
  masteryBehind(save.mastery, stored.mastery)

/**
 * A save behind `stored` on what only ever goes up: its lifetime runs, a
 * legend's captures, a legend path's progress (Cells, Cores, Hex Nuts, the
 * Torre's trials, Cosmog's research, the legends it grew into and, while it's
 * the same Cosmog, its runs) and its collection (`collectionBehind`: a family
 * hatched, a species caught, a gift applied). A device pushing it on top of
 * the latest revision hasn't seen what's stored: it lost its save (storage
 * cleared or unreadable) but kept its account link, runs a build too old to
 * read all of it (its parse dropped the families, legends and paths it
 * doesn't know), or wrote an older copy over the one the account sent it (a
 * screen that held the save while a sync came in, a write the full storage
 * refused).
 */
export const behind = (save: Save, stored: Save) => {
  const [p, q] = [save.paths, stored.paths]
  return (
    save.achievements.lifetime.runs < stored.achievements.lifetime.runs ||
    LEGEND_IDS.some((id) => (save.legends[id] ?? 0) < (stored.legends[id] ?? 0)) ||
    p.cells < q.cells ||
    p.cores < q.cores ||
    p.nuts < q.nuts ||
    missing(p.trials, q.trials) ||
    missing(p.cosmog.research, q.cosmog.research) ||
    missing(p.cosmog.raised, q.cosmog.raised) ||
    cosmogAhead(q.cosmog, p.cosmog) ||
    collectionBehind(save, stored)
  )
}

/**
 * Whether a push comes from a build older than the one that last stored the
 * save, or from one too old to say (no `build`). Such a build can't read
 * everything a newer one stored, so its save may lack it and must be merged.
 */
export const olderBuild = (push: Push, stored: Stored) => stored.build !== null && (push.build === null || push.build < stored.build)

/**
 * A push on top of the latest revision that still merges (from an
 * `olderBuild`, or `behind` because that build stripped what it can't read):
 * merged, so nothing stored is lost, but its incubator, waiting line and egg
 * pity are the device's. It saw the stored ones, so an egg missing from it was
 * hatched there: `mergeIncubated`, which keeps the most eggs of each tier, would
 * hand it back ready, and the device would hatch it again on every push.
 */
const keepingIncubator = (stored: Save, pushed: Save): Save => ({
  ...mergeSaves(stored, pushed),
  eggs: pushed.eggs,
  eggQueue: pushed.eggQueue,
  eggPity: pushed.eggPity,
})

/**
 * What a push stores. A device that pushes on top of the latest revision has
 * seen everything stored, so its save is the newer one and replaces it as is:
 * that keeps ₽ spent, eggs hatched and refunds. One from an `olderBuild`, which
 * would wipe what it can't read, or `behind` the stored save merges, but keeps
 * its own incubator (`keepingIncubator`), unless it has fewer lifetime runs:
 * then it lost its save, incubator and all. Anything else (a first sign in,
 * another device pushed in between) merges both with `mergeSaves`, run by the
 * API's own (current) code, so nothing the old build dropped is lost. The
 * stored `build` is the newest that pushed.
 *
 * `resetAt` is the revision a reset stored, when the account's save was wiped
 * (an edited save, see `server/README.md`). A device that hasn't seen it (its
 * `base` is older, or it never synced) would merge the wiped progress back, so
 * its push changes nothing and gets the stored save, as merged: the device
 * takes it over its own.
 */
export const applyPush = (stored: Stored | null, push: Push, resetAt: number | null = null): Stored & { merged: boolean } => {
  if (!stored) return { save: push.save, revision: 1, build: push.build, merged: false }
  if (resetAt !== null && (push.base === null || push.base < resetAt)) return { ...stored, merged: true }
  const seen = push.base === stored.revision
  const lost = push.save.achievements.lifetime.runs < stored.save.achievements.lifetime.runs
  const merged = !seen || olderBuild(push, stored) || behind(push.save, stored.save)
  const build = stored.build === null ? push.build : push.build === null ? stored.build : Math.max(stored.build, push.build)
  const save = !merged ? push.save : seen && !lost ? keepingIncubator(stored.save, push.save) : mergeSaves(stored.save, push.save)
  return { save, revision: stored.revision + 1, build, merged }
}


/**
 * Whether a device takes the revision a push answered with (`push` in
 * `account.ts`): only with a save it holds. The answer's, once storage took it
 * (`written`), when its save didn't change while the push was out
 * (`unchanged`); else its own, which builds on what it sent only when the
 * account took that as is (not `merged`). Any other way the next push merges,
 * so a device left with an older save than the account's never replaces it.
 */
export const takesRevision = (unchanged: boolean, written: boolean, merged: boolean) => (unchanged ? written : !merged)

/**
 * The save a device keeps from a push's answer (`answered`, parsed from `raw`,
 * the answer's save as it came). An API from before several Dojo builds (WAV-287)
 * answers without `buildSets`, which its parse dropped, and parsing that back
 * leaves only each family's picked build: then the builds the device sent
 * (`sent`) merge back in, names and deletions included, until the API that keeps them is up.
 * One from before the combo album (WAV-37) answers without `combos`: the album sent stays too,
 * as does the mastery with one from before it (WAV-32).
 */
export const answeredSave = (raw: Record<string, unknown>, answered: Save, sent: Save): Save => {
  const kept = 'buildSets' in raw ? answered : withBuildSets(answered, mergeBuildSets(sent.buildSets, answered.buildSets))
  const album = 'combos' in raw ? kept : { ...kept, combos: mergeCombos(sent.combos, kept.combos) }
  return 'mastery' in raw ? album : { ...album, mastery: mergeMastery(sent.mastery, album.mastery) }
}
