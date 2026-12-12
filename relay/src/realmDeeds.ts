import { REALM_ROOMS, type Spot } from '../../src/data/realmMap'
import { REALM_EVENTS, hourAt } from '../../src/data/realmEvents'
import { NATAL_SLEIGH, NATAL_SNOM, NATAL_TREE, realmNightAt, realmWinterAt } from '../../src/data/realmNatal'
import { CROWD, DEED_COOLDOWN_MS, isDeed, type Deed } from '../../src/data/realmStamps'
import type { RoomKey } from '../../src/net/realm'
import { DEEDS_EVERY_MS, DEEDS_MAX, type DeedsReport } from '../../src/net/realmRelay'
import type { City, Trainer } from './realm'

/**
 * What the realm relay sees trainers do (`data/realmStamps.ts`), pure like
 * `realm.ts`. A deed is noted as it happens (`noteDeed`, from `realm.ts` and
 * `realmTables.ts`) or found on a scan of who stands where (`watchDeeds`), and
 * goes out in the next report (`takeReport`). A report that fails is dropped,
 * never sent again: the API counts each entry once more, and the next time the
 * trainer does it counts anyway. Nothing here can stop a trainer walking.
 */

/** A minute in a room with someone is one `company`. */
const COMPANY_MS = 60_000

export type DeedLog = {
  /** `<user> <deed>` → when it may be noted again. Forgotten once past (`takeReport`), so a reconnect doesn't reset it. */
  until: Map<string, number>
  queue: { userId: string; deed: Deed }[]
  /** When the next report is due, and the ask out for one, if any (one at a time). */
  at: number
  ask: number | null
}

export const createDeedLog = (now: number): DeedLog => ({ until: new Map(), queue: [], at: now + DEEDS_EVERY_MS, ask: null })

/** Notes a deed of an account, at most once per `DEED_COOLDOWN_MS` (or until `until`, for one that counts per window). */
export const noteDeed = (log: DeedLog, userId: string, deed: Deed, now: number, until = now + DEED_COOLDOWN_MS) => {
  const key = `${userId} ${deed}`
  if ((log.until.get(key) ?? 0) > now || log.queue.length >= DEEDS_MAX) return
  log.until.set(key, until)
  log.queue.push({ userId, deed })
}

const POOL = (REALM_ROOMS.pier.spots as readonly Spot[]).find((s) => s.kind === 'pool')

const inLagoon = (t: Trainer) => t.room === 'pier' && POOL !== undefined && Math.hypot(POOL.at.x - t.x, POOL.at.y - t.y) <= POOL.reach

const near = (t: Trainer, at: { x: number; y: number }, reach: number) => Math.hypot(at.x - t.x, at.y - t.y) <= reach

/** A stay by one of Natal's places counts once in this long, however long the trainer stands there. */
const NATAL_STAY_MS = 10 * 60_000

/**
 * Natal's deeds of standing somewhere (`data/realmNatal.ts`), while the
 * town's winter is up: by the community tree (on the Christmas Night too),
 * by the parked sleigh, by Snom on the trail.
 */
const watchNatal = (log: DeedLog, t: Trainer, now: number) => {
  const note = (deed: Deed) => noteDeed(log, t.identity.userId, deed, now, now + NATAL_STAY_MS)
  if (t.room === 'plaza') {
    if (near(t, NATAL_TREE.spot.at, NATAL_TREE.spot.reach)) {
      note('natal:tree')
      if (realmNightAt(now)) note('natal:eve')
    }
    if (near(t, NATAL_SLEIGH.at, NATAL_SLEIGH.reach)) note('natal:sleigh')
  } else if (t.room === NATAL_SNOM.room && near(t, NATAL_SNOM.at, NATAL_SNOM.reach)) note('natal:snom')
}

/** Natal's deed of landing in a town room while its winter is up (the Chalé do Delibird among them: the tour takes it in). */
export const noteNatalRoom = (log: DeedLog, userId: string, room: keyof typeof REALM_ROOMS, now: number) => {
  const deed = `natal:room:${room}`
  if (realmWinterAt(now) && isDeed(deed)) noteDeed(log, userId, deed, now)
}

/** How far past a spot's reach a trainer may stand and still use it (its position reaches the relay a beat behind its tap). */
const USE_SLACK = 8

/**
 * A town room's spot used (the client's `use` of a `spot`): Natal's deed for a
 * secret of the Chalé do Delibird (`natal:egg:<id>`) when the spot is one and
 * the trainer stands within its reach, while the town's winter is up. The
 * device plays the secret; all the relay vouches for is that the trainer was
 * there and used it. Any other spot has no deed.
 */
export const noteNatalUse = (log: DeedLog, t: Trainer, spot: number, now: number) => {
  if (!realmWinterAt(now) || !(t.room in REALM_ROOMS)) return
  const spots: readonly Spot[] = REALM_ROOMS[t.room as keyof typeof REALM_ROOMS].spots
  const used = spots[spot]
  if (!used || used.kind !== 'chaletEgg' || !near(t, used.at, used.reach + USE_SLACK)) return
  const deed = `natal:egg:${used.id}`
  if (isDeed(deed)) noteDeed(log, t.identity.userId, deed, now)
}

/** Natal's carol: the music emote by the community tree, while the town's winter is up. */
export const noteNatalEmote = (log: DeedLog, t: Trainer, emote: string, now: number) => {
  if (emote === 'music' && t.room === 'plaza' && realmWinterAt(now) && near(t, NATAL_TREE.spot.at, NATAL_TREE.spot.reach + 12)) noteDeed(log, t.identity.userId, 'natal:carol', now)
}

/** 3:00 to 3:59 in Brasília (UTC-3 all year), 06:00 UTC. */
const owlHour = (now: number) => new Date(now).getUTCHours() === 6

/**
 * The deeds that come from standing somewhere: company (a minute in the same
 * room with someone, `t.company` holding since when), a crowd, a twin, the
 * lagoon, the small hours, and being in the room of a Hora do Realm (once a
 * window: `event` at 25 means 25 hours, not one long stay).
 */
export const watchDeeds = (cities: Iterable<City>, log: DeedLog, now: number) => {
  const hour = hourAt(now)
  const owl = owlHour(now)
  const winter = realmWinterAt(now)
  for (const city of cities) {
    const rooms = new Map<RoomKey, Trainer[]>()
    for (const t of city.trainers.values()) rooms.set(t.room, [...(rooms.get(t.room) ?? []), t])
    for (const [room, here] of rooms) {
      for (const t of here) {
        const note = (deed: Deed, until?: number) => noteDeed(log, t.identity.userId, deed, now, until)
        if (here.length < 2) t.company = null
        else if (t.company === null) t.company = now
        else if (now - t.company >= COMPANY_MS) {
          t.company = now
          note('company')
        }
        if (here.length >= CROWD) note('crowd')
        if (here.some((o) => o !== t && o.identity.partner === t.identity.partner)) note('twin')
        if (inLagoon(t)) note('lagoon')
        if (owl) note('owl')
        if (winter) watchNatal(log, t, now)
        if (hour && room === REALM_EVENTS[hour.kind].room) {
          note(`event:${hour.kind}`, hour.end)
          // Natal's Nevasca is its own Estampa: the year's count of hours is the usual three's.
          if (hour.kind !== 'blizzard') note('event', hour.end)
        }
      }
    }
  }
}

/**
 * The report due now, or null: none while one is out, and none with nothing to
 * say and nobody walking (with someone walking an empty one still goes: the
 * answer brings what the API saw on its own, `DeedsAnswer`).
 */
export const takeReport = (log: DeedLog, anyone: boolean, ask: number, now: number): DeedsReport | null => {
  for (const [key, until] of log.until) if (until <= now) log.until.delete(key)
  if (log.ask !== null || (log.queue.length === 0 && !anyone)) return null
  log.ask = ask
  return { deeds: log.queue.splice(0) }
}
