import { describe, expect, it } from 'vitest'
import { christmasStanding } from '../game/christmas'
import { brasiliaDay } from '../game/day'
import { NATAL_VIDEO, natalVideo } from './christmasVideo'

const TEASER = { piece: 'teaser', kind: 'youtube', id: 'teasertease' }
const FILES = { piece: 'teaser', kind: 'files', ...NATAL_VIDEO.teaserFiles }
const TRAILER = { piece: 'trailer', kind: 'youtube', id: 'trailertrai' }

/** The video at a Brasília moment, the trailer going public on 12/12 at 10:00. */
const at = (moment: string, ids: { teaserYoutubeId?: string; trailerYoutubeId?: string }, trailerLiveAt = '2026-12-12T13:00:00Z') => {
  const now = new Date(`${moment}-03:00`)
  return natalVideo(christmasStanding(brasiliaDay(now)), now, { ...NATAL_VIDEO, teaserYoutubeId: 'teasertease', trailerYoutubeId: '', trailerLiveAt, ...ids })
}

describe("Natal's video", () => {
  it('is the teaser through the countdown: YouTube with its id, our files without', () => {
    for (const moment of ['2026-12-08T00:00:00', '2026-12-11T23:59:59']) {
      expect(at(moment, {})).toEqual(TEASER)
      expect(at(moment, { teaserYoutubeId: '' })).toEqual(FILES)
      expect(at(moment, { trailerYoutubeId: TRAILER.id })).toEqual(TEASER)
    }
  })

  it('stays the teaser on the opening day until the trailer goes public, to the second', () => {
    const ids = { trailerYoutubeId: TRAILER.id }
    expect(at('2026-12-12T00:00:00', ids)).toEqual(TEASER)
    expect(at('2026-12-12T09:59:59', ids)).toEqual(TEASER)
    expect(at('2026-12-12T09:59:59', { ...ids, teaserYoutubeId: '' })).toEqual(FILES)
    expect(at('2026-12-12T10:00:00', ids)).toEqual(TRAILER)
    expect(at('2026-12-28T23:59:59', ids)).toEqual(TRAILER)
  })

  it('follows a premiere that moves', () => {
    const ids = { trailerYoutubeId: TRAILER.id }
    expect(at('2026-12-12T18:00:00', ids, '2026-12-13T13:00:00Z')).toEqual(TEASER)
    expect(at('2026-12-13T10:00:00', ids, '2026-12-13T13:00:00Z')).toEqual(TRAILER)
  })

  it('is nothing on the open event with no trailer to come', () => {
    for (const moment of ['2026-12-12T00:00:00', '2026-12-12T10:00:00', '2026-12-28T12:00:00']) expect(at(moment, {})).toBeNull()
  })

  it('is nothing before the countdown and after the event', () => {
    for (const moment of ['2026-12-07T23:59:59', '2026-12-29T00:00:00', '2027-01-05T12:00:00']) expect(at(moment, { trailerYoutubeId: TRAILER.id })).toBeNull()
  })

  it('is set up right: ids where ids go (a whole link plays nothing), and a moment with its time zone', () => {
    for (const id of [NATAL_VIDEO.teaserYoutubeId, NATAL_VIDEO.trailerYoutubeId]) expect(id).toMatch(/^([\w-]{11})?$/)
    expect(NATAL_VIDEO.trailerLiveAt).toMatch(/(Z|[+-]\d\d:\d\d)$/)
    expect(Date.parse(NATAL_VIDEO.trailerLiveAt)).not.toBeNaN()
  })
})
