import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_BINDINGS } from '../engine/bindings'
import { createInput, type Input } from '../engine/input'
import { PLAYABLE_IDS } from '../data/hatchlings'
import { EMPTY_SAVE, type Save } from '../game/meta'
import { pendingPicks } from '../game/shinyPicks'
import type { SupporterTier } from '../game/supporters'
import { loadShownLocale, t } from '../i18n'

/** The screens' surroundings: the save in memory, the account's tier, and no network, sound or art. */
const world = vi.hoisted(() => ({ save: null as unknown, tier: null as string | null }))
vi.mock('./save', async (real) => ({
  ...(await real<object>()),
  loadSave: () => world.save,
  updateSave: (f: (s: unknown) => unknown) => (world.save = f(world.save)),
  today: () => new Date('2026-12-21T15:00:00Z'),
  natalToday: () => '2026-12-21',
}))
vi.mock('../account', async (real) => ({ ...(await real<object>()), accountsEnabled: true, accountState: () => ({ kind: 'signedIn', handle: 'ash' }), onAccountChange: () => () => {}, syncSave: async () => {} }))
vi.mock('../supporters', async (real) => ({
  ...(await real<object>()),
  knownTier: () => world.tier,
  knownStatus: () => null,
  knownOg: () => false,
  fetchSupporterStatus: async () => null,
  fetchWall: async () => null,
}))
vi.mock('../engine/audio', async (real) => ({ ...(await real<object>()), playSfx: () => {}, playCry: () => {} }))
vi.mock('./incubator', () => ({ hatchScene: () => ({ el: null, dispose: () => {} }) }))
vi.mock('./account', () => ({ askSignIn: () => null }))
vi.mock('./profile', () => ({ ogBadge: () => null, supporterBadgeIcon: () => '', profileEditor: () => null, profileScreen: () => null }))
vi.mock('./natalSupport', () => ({ knownSnow: () => false, snomOffer: () => null, snowSeal: () => null }))
vi.mock('../render/art', async (real) => Object.fromEntries(Object.keys(await real<object>()).map((k) => [k, () => ''])))
vi.mock('../render/halloweenArt', () => ({ pumpkinHeartIcon: () => '' }))
vi.mock('../render/gemArt', () => ({ gemIconUrl: () => '' }))

/** Just enough of an element for these screens: children, text, classes, clicks. */
type FakeNode = {
  tag: string
  text: string
  children: FakeNode[]
  parent: FakeNode | null
  attrs: Record<string, string>
  listeners: Record<string, ((e: object) => void)[]>
  inert: boolean
  append: (...nodes: (FakeNode | string)[]) => void
  replaceChildren: (...nodes: (FakeNode | string)[]) => void
}

const fakeNode = (tag = '', text = ''): FakeNode => {
  const toggle = (name: string, on: boolean) => {
    const rest = (node.attrs.class ?? '').split(' ').filter((c) => c !== name)
    node.attrs.class = (on ? [...rest, name] : rest).join(' ')
  }
  const node = {
    tag,
    text,
    children: [] as FakeNode[],
    parent: null as FakeNode | null,
    attrs: {} as Record<string, string>,
    listeners: {} as FakeNode['listeners'],
    inert: false,
    classList: { toggle, add: (c: string) => toggle(c, true), remove: (c: string) => toggle(c, false), contains: (c: string) => (node.attrs.class ?? '').split(' ').includes(c) },
    setAttribute: (key: string, value: string) => void (node.attrs[key] = value),
    addEventListener: (type: string, fn: (e: object) => void) => void (node.listeners[type] ??= []).push(fn),
    append: (...nodes: (FakeNode | string)[]) => {
      for (const n of nodes) {
        const child = typeof n === 'string' ? fakeNode('', n) : n
        child.parent = node
        node.children.push(child)
      }
    },
    replaceChildren: (...nodes: (FakeNode | string)[]) => {
      node.children = []
      node.append(...nodes)
    },
    remove: () => {
      if (node.parent) node.parent.children = node.parent.children.filter((c) => c !== node)
    },
    getBoundingClientRect: () => ({ top: 0, left: 0, width: 0, height: 0 }),
    scrollIntoView: () => {},
  }
  return node
}
const textOf = (n: FakeNode): string => n.text + n.children.map(textOf).join('')
const within = (n: FakeNode): FakeNode[] => n.children.flatMap((c) => [c, ...within(c)])

let root: FakeNode
let input: Input
let press: (key: string) => void
let openScreen: typeof import('./supporters').supportersScreen

const m = () => t().supporters
/** The screen on top is the last in the page: its Back, not the Hall's under it. */
const button = (label: string) => within(root).filter((n) => n.tag === 'button' && (textOf(n) === label || n.attrs.title === label)).at(-1)
const click = async (label: string) => {
  const b = button(label)
  if (!b) throw new Error(`No button "${label}"`)
  // Past the menus' tap guard.
  await vi.advanceTimersByTimeAsync(500)
  for (const fn of b.listeners.click ?? []) fn({ detail: 1 })
  await vi.advanceTimersByTimeAsync(1)
}
const key = async (code: string) => {
  await vi.advanceTimersByTimeAsync(500)
  press(code)
  await vi.advanceTimersByTimeAsync(1)
}
const asking = () => within(root).some((n) => n.attrs.role === 'alertdialog')
const picking = () => within(root).some((n) => textOf(n) === m().pickTitle)
const waiting = () => pendingPicks(world.save as Save).length
const tickets = (n: number): Save => ({ ...EMPTY_SAVE, shinyPicks: Array.from({ length: n }, (_, i) => ({ id: `t${i}`, pick: null })) })

const openHall = async (save: Save, tier: SupporterTier | null, open: 'pick' | null = 'pick') => {
  world.save = save
  world.tier = tier
  openScreen(root as unknown as HTMLElement, input, { play: () => {}, onClose: () => {} }, open)
  await vi.advanceTimersByTimeAsync(1)
}

// The modules read the page as they load, and loading them all takes a while.
beforeAll(async () => {
  vi.stubGlobal('Node', { [Symbol.hasInstance]: (v: unknown) => typeof v === 'object' && v !== null && 'tag' in v })
  vi.stubGlobal('document', { createElement: (tag: string) => fakeNode(tag), addEventListener: () => {}, documentElement: { dataset: {}, style: { setProperty: () => {} } } })
  vi.stubGlobal('window', { addEventListener: () => {}, dispatchEvent: () => true })
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {} }))
  vi.stubGlobal('requestAnimationFrame', () => 0)
  openScreen = (await import('./supporters')).supportersScreen
  await loadShownLocale()
}, 60_000)
beforeEach(() => {
  vi.useFakeTimers()
  root = fakeNode('div')
  // The game's own input: which keys reach the picker under the dialog is part of what's tested.
  input = createInput(fakeNode() as unknown as HTMLElement, () => DEFAULT_BINDINGS)
  press = input.press
})
afterEach(() => void vi.useRealTimers())
afterAll(() => void vi.unstubAllGlobals())

describe('leaving the shiny picker', () => {
  for (const [name, leave] of [
    ['Back', () => click(m().back)],
    ['Esc', () => key('Escape')],
    ['Backspace (a pad’s B)', () => key('Backspace')],
  ] as const)
    it(`${name} asks first, and either answer keeps the ticket`, async () => {
      await openHall(tickets(1), null)
      await leave()
      expect(asking()).toBe(true)
      await click(m().pickLater.no)
      expect([asking(), picking(), waiting()]).toEqual([false, true, 1])
      await leave()
      await click(m().pickLater.yes)
      expect([asking(), picking(), waiting()]).toEqual([false, false, 1])
    })

  it('Esc on the dialog goes back to the picker, with the Pokémon still picked', async () => {
    await openHall(tickets(1), null)
    await click('Charmander')
    await key('Escape')
    await key('Escape')
    expect([asking(), picking()]).toEqual([false, true])
    expect(button(m().pickConfirm('Charmander'))).toBeDefined()
  })

  it('a non-supporter comes back through the Hall and picks, spending one ticket of two', async () => {
    await openHall(tickets(2), null)
    await key('Escape')
    await click(m().pickLater.yes)
    await click(m().pick(2))
    expect(picking()).toBe(true)
    await click('Charmander')
    await click(m().pickConfirm('Charmander'))
    expect(waiting()).toBe(1)
    // The reveal closes without asking: the pick is made.
    await key('Escape')
    expect([asking(), picking()]).toEqual([false, false])
    expect(button(m().pick(1))).toBeDefined()
  })

  it('closes at once with no shiny left to pick', async () => {
    await openHall({ ...tickets(1), shinyStarters: Object.fromEntries(PLAYABLE_IDS.map((id) => [id, true])) }, null)
    await key('Escape')
    expect([asking(), picking(), waiting()]).toEqual([false, false, 1])
  })
})

describe('the Hall', () => {
  it('has the shiny button only while a ticket waits, for anyone', async () => {
    for (const tier of [null, 'supporter'] as const)
      for (const n of [0, 1]) {
        root.replaceChildren()
        await openHall(tickets(n), tier, null)
        expect(button(m().pick(1)) !== undefined).toBe(n === 1)
      }
  })

  it('never asks on leaving the companion picker', async () => {
    await openHall(tickets(1), 'supporter', null)
    for (const leave of [() => key('Escape'), () => click(m().back)]) {
      await click(m().companion)
      expect(within(root).some((n) => textOf(n) === m().companionTitle)).toBe(true)
      await leave()
      expect(asking()).toBe(false)
      expect(within(root).some((n) => textOf(n) === m().companionTitle)).toBe(false)
    }
  })
})
