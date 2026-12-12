import { describe, expect, it } from 'vitest'
import { extraSkinRefusal, parseSkinCommand } from './supporterSkins'

describe("the supporters' skins command", () => {
  it('only lists unless told to send, and sends nothing on anything it does not know', () => {
    expect(parseSkinCommand(['knit'])).toEqual({ kind: 'knit', send: false })
    expect(parseSkinCommand(['knit', '--send'])).toEqual({ kind: 'knit', send: true })
    expect(parseSkinCommand(['extra', '@someone', 'gengarElf'])).toEqual({ kind: 'extra', who: '@someone', skin: 'gengarElf', send: false })
    expect(parseSkinCommand(['extra', 'user_1', 'gengarElf', '--send'])).toEqual({ kind: 'extra', who: 'user_1', skin: 'gengarElf', send: true })
    for (const bad of [[], ['--send'], ['knit', '--snd'], ['knit', '--pay'], ['knit', '-s'], ['knit', '--send', '--send'], ['knit', 'now', '--send'], ['extra', 'user_1', '--send'], ['extra', 'user_1', 'gengarElf', 'more', '--send'], ['send', 'knit']])
      expect(parseSkinCommand(bad)).toHaveProperty('error')
  })

  it('takes any sold skin as the extra one, and refuses looks that are not skins and skins never sold', () => {
    expect(extraSkinRefusal('gengarElf')).toBeNull()
    expect(extraSkinRefusal('charmanderSuit')).toBeNull()
    expect(extraSkinRefusal('santaHat')).toBe('skin')
    expect(extraSkinRefusal('nothing')).toBe('skin')
    expect(extraSkinRefusal('dragoniteCourier')).toBe('gift')
    expect(extraSkinRefusal('ponytaPink')).toBe('gift')
  })
})
