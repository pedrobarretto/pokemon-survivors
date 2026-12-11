import { describe, expect, it } from 'vitest'
import { isUnpublished, playerSays } from './natalPlayer'

// As YouTube's player sent them on 07/12/2026.
const delivery = (videoData: object) => JSON.stringify({ event: 'initialDelivery', info: { playerState: -1, videoData }, id: 1, channel: 'widget' })

describe("YouTube's player", () => {
  it('plays a public video', () => {
    expect(playerSays(delivery({ title: 'Do Not Open Until 12.12', isPlayable: true, errorCode: null }))).toBe('plays')
  })

  it('refuses a private or removed one, by its details or its error', () => {
    expect(playerSays(delivery({ title: '', isPlayable: false, errorCode: 'auth' }))).toBe('refuses')
    expect(playerSays('{"event":"onError","info":150,"id":1,"channel":"widget"}')).toBe('refuses')
  })

  it('says nothing of the video while it only starts up', () => {
    expect(playerSays('{"event":"onReady","info":null,"id":1,"channel":"widget"}')).toBe('up')
    expect(playerSays(delivery({ title: '', isPlayable: false, errorCode: null }))).toBeNull()
    for (const noise of ['{"event":"alreadyInitialized"}', 'not json', 'null', null, 42, {}]) expect(playerSays(noise)).toBeNull()
  })
})

it("YouTube's oEmbed tells a video that isn't public from one it can't answer about", () => {
  expect([401, 403, 404].map(isUnpublished)).toEqual([true, true, true])
  expect([200, 429, 500, 503].map(isUnpublished)).toEqual([false, false, false, false])
})
