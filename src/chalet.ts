import { accountState, accountUserId, accountsEnabled, landGifts } from './account'
import { track } from './analytics'
import { apiCall } from './api'
import { CHALET_BOXES, GOLDEN_BOX, chaletPrize, isChaletBox, type ChaletBoxId, type ChaletPrize } from './data/chaletGifts'
import { CHALET_EGGS, isChaletEgg, type ChaletEggId } from './data/chaletRoom'
import { chaletOpen, chaletStatus, chaletWaits, openBlock, parseChaletState, type ChaletBlock, type ChaletOpened, type ChaletState, type ChaletStatus } from './game/chaletGifts'
import { addDays, brasiliaDay, msToNextDay } from './game/day'
import { parseGift, type Gift } from './game/gifts'
import { isRecord } from './game/parse'
import { fetchGems } from './gems'
import { isLocalRealm } from './realmUrl'
import { today } from './ui/save'

/**
 * The Chalé do Delibird as this device knows it (Natal 2026's Presente do
 * dia, `game/chaletGifts.ts`): the account's opened boxes as the API last
 * said (`GET /christmas`, kept on the device so the lobby's dot never waits
 * on the network), opening one (`POST /christmas/open`: the API decides, its
 * gift lands on the save at once), the easter eggs found, and the hook's
 * funnel. Light enough for the lobby: nothing of the Realm's chunk in here.
 *
 * Faked (`ps.chalet('fake')`, and on its own with the in-page realm,
 * `ps.realm('local')`), the calls answer from an in-memory chalet that runs
 * the same rules on the missions' clock (`ps.natal('2026-12-25')` moves it).
 */

/** What the device keeps: whose chalet it is, what the API said and when (the device's clock, ms). */
type Kept = { user: string; state: ChaletState; at: number }

const KEY = 'ps:chalet'

let kept: Kept | null | undefined
const listeners = new Set<() => void>()

const readKept = (): Kept | null => {
  if (kept !== undefined) return kept
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    const state = isRecord(raw) ? parseChaletState(raw.state) : null
    kept = isRecord(raw) && typeof raw.user === 'string' && typeof raw.at === 'number' && state ? { user: raw.user, state, at: raw.at } : null
  } catch {
    kept = null
  }
  return kept
}

const keep = (state: ChaletState) => {
  const user = accountUserId()
  if (!user) return
  kept = { user, state, at: Date.now() }
  try {
    localStorage.setItem(KEY, JSON.stringify(kept))
  } catch {
    // Kept for this visit only.
  }
  listeners.forEach((fn) => fn())
}

/** Hears every change to what's known of the chalet (an answer from the API, a box opened, a fake staged). */
export const onChalet = (fn: () => void) => {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}

/* ---------------- The fake chalet (dev) ---------------- */

let fake: { opened: ChaletOpened[]; n: number } | null = null
let forced: boolean | null = null

/** Whether the calls answer from the in-memory chalet: forced by `ps.chalet('fake')`, else with the in-page realm. */
export const chaletFaked = () => forced ?? isLocalRealm()

const fakeOf = () => (fake ??= { opened: [], n: 0 })

const fakeState = (): ChaletState => ({ day: brasiliaDay(today()), opened: [...fakeOf().opened], nextMs: msToNextDay(today()) })

/** The stages `ps.chalet(stage)` sets the fake chalet to. */
export const CHALET_STAGES = ['none', 'some', 'today', 'all', 'golden'] as const

export type ChaletStage = (typeof CHALET_STAGES)[number]

/**
 * Dev: fakes the chalet (`on`), and stages it: `none` nothing opened, `some`
 * five boxes opened on earlier days (today's still waits), `today` those and
 * one opened today, `all` the fourteen opened, `golden` the golden one too.
 */
export const stageChalet = (on: boolean | null, stage?: ChaletStage) => {
  forced = on
  if (stage) {
    const day = brasiliaDay(today())
    const earlier = (n: number) => CHALET_BOXES.slice(0, n).map((box, i): ChaletOpened => ({ box, day: addDays(day, -(i + 1)) }))
    const opened: Record<ChaletStage, ChaletOpened[]> = {
      none: [],
      some: earlier(5),
      today: [...earlier(5), { box: CHALET_BOXES[5], day }],
      all: earlier(CHALET_BOXES.length),
      golden: [...earlier(CHALET_BOXES.length), { box: GOLDEN_BOX, day }],
    }
    fakeOf().opened = opened[stage]
  }
  listeners.forEach((fn) => fn())
  return chaletNow()
}

/* ---------------- What's known ---------------- */

/** Whether this device has an account the chalet could be read for (or fakes one). */
export const chaletSignedIn = () => chaletFaked() || (accountsEnabled && accountState().kind === 'signedIn')

/**
 * The chalet now: the Brasília day, the opened boxes and how long until the
 * next day (ms). The API's last answer, walked forward by the time since it
 * (so a tab left open rolls into the next day without asking), or, before any
 * answer, the device's own day with nothing opened. `known`: the API (or the
 * fake) said so.
 */
export const chaletNow = (): ChaletState & { known: boolean } => {
  if (chaletFaked()) return { ...fakeState(), known: true }
  const k = readKept()
  const mine = k && k.user === accountUserId() ? k : null
  if (!mine) return { day: brasiliaDay(today()), opened: [], nextMs: msToNextDay(today()), known: false }
  const since = Math.max(0, Date.now() - mine.at)
  if (since < mine.state.nextMs) return { ...mine.state, nextMs: mine.state.nextMs - since, known: true }
  const days = 1 + Math.floor((since - mine.state.nextMs) / 86_400_000)
  return { day: addDays(mine.state.day, days), opened: mine.state.opened, nextMs: 86_400_000 - ((since - mine.state.nextMs) % 86_400_000), known: true }
}

/** The chalet's standing now (`chaletStatus` of `chaletNow`). */
export const chaletStanding = (): ChaletStatus => {
  const now = chaletNow()
  return chaletStatus(now.opened, now.day)
}

/** Why `box` can't be opened now, as far as this device knows (the API has the last word); null when it can. */
export const chaletBlock = (box: ChaletBoxId): ChaletBlock | null => {
  const now = chaletNow()
  return openBlock(box, now.opened, now.day)
}

/** Whether `box` was opened. */
export const boxOpened = (box: ChaletBoxId) => chaletNow().opened.some((o) => o.box === box)

let asked = 0

/** Asks the API for the chalet (`GET /christmas`) and keeps the answer; null when it's out of reach (or a guest asks). */
export const fetchChalet = async (): Promise<ChaletState | null> => {
  if (chaletFaked()) return fakeState()
  asked = Date.now()
  const { status, body } = await apiCall('/christmas', { auth: true })
  const state = status === 200 ? parseChaletState(body) : null
  if (state) keep(state)
  return state
}

/** How long an answer serves the lobby before it's asked for again (ms). */
const FRESH_MS = 5 * 60_000

/**
 * Whether a present waits to be opened now, for the lobby's dot: a guest's
 * first one always does (it's the invitation); an account's by what's known,
 * asked for again in the background when it's old. Never waits on the network.
 */
export const chaletGiftWaits = (): boolean => {
  if (!chaletOpen(brasiliaDay(today()))) return false
  if (!chaletSignedIn()) return true
  if (!chaletFaked() && Date.now() - asked > FRESH_MS) void fetchChalet()
  return chaletWaits(chaletStanding())
}

/* ---------------- Opening a box ---------------- */

/** What came out of a box: its prize, and for gems the balance after. */
export type ChaletOpening = { ok: true; prize: ChaletPrize; balance: number | null } | { ok: false; error: ChaletBlock | 'offline' }

const isBlock = (v: unknown): v is ChaletBlock => v === 'closed' || v === 'opened' || v === 'locked' || v === 'today'

/**
 * Opens `box`. The API decides (its clock's day, one wrapped box a day) and
 * sends the prize: a gift lands on the save at once (`landGifts`, never left
 * in the gift box), gems on the account's balance. Faked, the same rules run
 * here on the missions' clock and the gift lands as a local one.
 */
export const openChaletBox = async (box: ChaletBoxId): Promise<ChaletOpening> => {
  const prize = chaletPrize(box)
  if (chaletFaked()) {
    const f = fakeOf()
    const state = fakeState()
    const blocked = openBlock(box, state.opened, state.day)
    if (blocked) return { ok: false, error: blocked }
    f.opened.push({ box, day: state.day })
    f.n += 1
    if (prize.kind === 'gift') landGifts([{ id: `dev-chalet-${Date.now()}-${f.n}`, content: prize.content, reason: { kind: 'chalet' } } satisfies Gift], 'local')
    opened(box)
    listeners.forEach((fn) => fn())
    return { ok: true, prize, balance: null }
  }
  const { status, body } = await apiCall('/christmas/open', { method: 'POST', body: { box }, auth: true })
  if (status !== 200 || !isRecord(body)) {
    // A refusal means the device's picture was old: ask again so the room shows what's true.
    if (status !== 0) void fetchChalet()
    return { ok: false, error: isRecord(body) && isBlock(body.error) ? body.error : 'offline' }
  }
  const state = parseChaletState(body.state)
  if (state) keep(state)
  const gift = body.gift === null || body.gift === undefined ? null : parseGift(body.gift)
  if (gift) landGifts([gift], 'claim')
  const balance = isRecord(body.gems) && typeof body.gems.balance === 'number' ? body.gems.balance : null
  if (prize.kind === 'gems') void fetchGems()
  opened(box)
  return { ok: true, prize, balance }
}

/* ---------------- Easter eggs ---------------- */

const EGGS_KEY = 'ps:chaletEggs'

let eggs: Set<ChaletEggId> | null = null

const readEggs = () => {
  if (eggs) return eggs
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(EGGS_KEY) ?? '[]')
    eggs = new Set(Array.isArray(raw) ? raw.filter(isChaletEgg) : [])
  } catch {
    eggs = new Set()
  }
  return eggs
}

/** The easter eggs this device found, in the room's order. */
export const chaletEggsFound = (): ChaletEggId[] => CHALET_EGGS.filter((id) => readEggs().has(id))

const eggHooks = new Set<(id: ChaletEggId) => void>()

/**
 * Hears each easter egg the first time this device finds it. The hidden
 * Estampas don't hang here: a device that found a secret before (another
 * account's, a report that got lost) would never tell again, so the room
 * tells the relay of every use (`ChaletHost.secret`, `ui/chaletRoom.ts`) and
 * the relay notes the deed `natal:egg:<id>` from where the trainer stands.
 */
export const onChaletEgg = (fn: (id: ChaletEggId) => void) => {
  eggHooks.add(fn)
  return () => void eggHooks.delete(fn)
}

/** The player found easter egg `id` (they used its spot): remembered on the device; whether it's the first time. */
export const foundChaletEgg = (id: ChaletEggId): boolean => {
  const found = readEggs()
  if (found.has(id)) return false
  found.add(id)
  try {
    localStorage.setItem(EGGS_KEY, JSON.stringify([...found]))
  } catch {
    // Found for this visit only.
  }
  eggHooks.forEach((fn) => fn(id))
  return true
}

/** Dev: forgets the easter eggs found. */
export const forgetChaletEggs = () => {
  eggs = new Set()
  try {
    localStorage.removeItem(EGGS_KEY)
  } catch {
    // Nothing kept.
  }
}

/* ---------------- The hook's funnel ---------------- */

/**
 * The hook's steps, each sent once per device (`natal_chalet`), so the funnel
 * reads in order without an event per tap: `card` the lobby showed the way
 * in, `window` a guest looked through the window, `account` they signed in
 * from its invite, `inside` first time in the chalet, `gift` first present
 * opened, `golden` the golden one.
 */
export const CHALET_STEPS = ['card', 'window', 'account', 'inside', 'gift', 'golden'] as const

export type ChaletStep = (typeof CHALET_STEPS)[number]

const STEPS_KEY = 'ps:chaletSteps'

let steps: Set<string> | null = null

/** Marks a step of the funnel, sending it the first time on this device. */
export const chaletStep = (step: ChaletStep) => {
  if (!steps) {
    try {
      const raw: unknown = JSON.parse(localStorage.getItem(STEPS_KEY) ?? '[]')
      steps = new Set(Array.isArray(raw) ? raw.filter((s): s is string => typeof s === 'string') : [])
    } catch {
      // Without storage a step can't be told apart from a repeat: none is sent.
      return
    }
  }
  if (steps.has(step)) return
  steps.add(step)
  try {
    localStorage.setItem(STEPS_KEY, JSON.stringify([...steps]))
  } catch {
    return
  }
  track('natal_chalet', { step, guest: chaletSignedIn() ? 0 : 1, opened: chaletNow().opened.filter((o) => o.box !== GOLDEN_BOX).length })
}

const openedHooks = new Set<(box: ChaletBoxId, prize: ChaletPrize) => void>()

/**
 * Hears each box this device opened, with what it held. The Realm's faked
 * API hangs here (`realm/chaletFakes.ts`): faking, nobody else counts the
 * deed or keeps the piece of furniture a box gave.
 */
export const onChaletOpened = (fn: (box: ChaletBoxId, prize: ChaletPrize) => void) => {
  openedHooks.add(fn)
  return () => void openedHooks.delete(fn)
}

const opened = (box: ChaletBoxId) => {
  chaletStep(box === GOLDEN_BOX ? 'golden' : 'gift')
  openedHooks.forEach((fn) => fn(box, chaletPrize(box)))
}

/** A box id from untrusted input (the dev console). */
export const asChaletBox = (v: unknown): ChaletBoxId | null => (isChaletBox(v) ? v : null)
