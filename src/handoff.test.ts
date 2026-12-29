import { afterEach, describe, expect, it, vi } from 'vitest'
import { continueOnSite, handedSave } from './handoff'

const ours = 'https://www.pokemonsurvivors.com'

describe('handedSave', () => {
  it('takes the save only from our own origin', () => {
    const msg = { kind: 'ps:handoff-save', save: { wallet: 10 } }
    expect(handedSave(msg, ours, ours)).toEqual({ wallet: 10 })
    expect(handedSave(msg, 'https://gggames.cc', ours)).toBeUndefined()
  })

  it('ignores anything not shaped as a handoff', () => {
    expect(handedSave('ps:handoff-ready', ours, ours)).toBeUndefined()
    expect(handedSave({ kind: 'other', save: {} }, ours, ours)).toBeUndefined()
    expect(handedSave({ kind: 'ps:handoff-save' }, ours, ours)).toBeUndefined()
  })
})

describe('continueOnSite', () => {
  /** A frame of the site whose browser answers `window.open` with `open`; `ask` is a page asking the frame for its save. */
  const frame = (open: (url: URL, target: string) => unknown) => {
    const listeners = new Set<(e: unknown) => void>()
    vi.stubGlobal('location', { origin: ours, pathname: '/en/' })
    vi.stubGlobal('window', { open: vi.fn(open) })
    vi.stubGlobal('addEventListener', (_: string, fn: (e: unknown) => void) => listeners.add(fn))
    vi.stubGlobal('removeEventListener', (_: string, fn: (e: unknown) => void) => listeners.delete(fn))
    const ask = (source: unknown, origin = ours, data: unknown = 'ps:handoff-ready') => [...listeners].forEach((fn) => fn({ source, origin, data }))
    return { ask, targets: () => vi.mocked(window.open).mock.calls.map((c) => c[1]) }
  }
  const page = () => ({ postMessage: vi.fn() })
  const refused = () => {
    throw new DOMException('A parameter or an operation is not supported by the underlying object', 'InvalidAccessError')
  }

  afterEach(() => vi.unstubAllGlobals())

  it('hands the save to the tab it opened, once, and to nobody else', () => {
    const tab = page()
    const f = frame(() => tab)
    expect(continueOnSite('google')).toBeNull()
    expect(f.targets()).toEqual(['_blank'])
    const other = page()
    f.ask(other)
    expect(other.postMessage).not.toHaveBeenCalled()
    f.ask(tab)
    f.ask(tab)
    expect(tab.postMessage).toHaveBeenCalledOnce()
    expect(tab.postMessage).toHaveBeenCalledWith(expect.objectContaining({ kind: 'ps:handoff-save' }), { targetOrigin: ours })
  })

  it.each([
    ['blocked and the page left for the site', (_: URL, target: string) => (target === '_top' ? page() : null)],
    ['blocked and `_top` refused', () => null],
    ['blocked and `_top` throwing', (_: URL, target: string) => (target === '_top' ? refused() : null)],
    ['throwing, as Firefox does in a sandboxed frame', refused],
  ])('answers the address to link with the tab %s', (_, open) => {
    const f = frame(open)
    expect(continueOnSite('email')?.href).toBe(`${ours}/en/?entrar=email`)
    expect(f.targets()).toEqual(['_blank', '_top'])
  })

  it("hands the save to the link's tab only on this origin, once per ask however often sign in was pressed", () => {
    const f = frame(() => null)
    continueOnSite('google')
    continueOnSite('google')
    const stranger = page()
    f.ask(stranger, 'https://gggames.cc')
    f.ask(stranger, ours, 'anything else')
    expect(stranger.postMessage).not.toHaveBeenCalled()
    const tab = page()
    f.ask(tab)
    expect(tab.postMessage).toHaveBeenCalledOnce()
  })
})
