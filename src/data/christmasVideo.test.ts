import { describe, expect, it } from 'vitest'
import { christmasStanding } from '../game/christmas'
import { NATAL_VIDEO, natalVideo } from './christmasVideo'

const files = { kind: 'files', ...NATAL_VIDEO.teaserFiles }
const on = (day: string, ids: { teaserYoutubeId?: string; trailerYoutubeId?: string }) => natalVideo(christmasStanding(day), { ...NATAL_VIDEO, teaserYoutubeId: '', trailerYoutubeId: '', ...ids })

describe("Natal's video", () => {
  it('is the teaser from 08/12 to 11/12: YouTube with its id, our files without', () => {
    for (const day of ['2026-12-08', '2026-12-11']) {
      expect(on(day, { teaserYoutubeId: 'abcdefghijk' })).toEqual({ kind: 'youtube', id: 'abcdefghijk' })
      expect(on(day, {})).toEqual(files)
      expect(on(day, { trailerYoutubeId: 'abcdefghijk' })).toEqual(files)
    }
  })

  it('is the trailer from 12/12 on, and nothing without its id (never the teaser)', () => {
    for (const day of ['2026-12-12', '2026-12-28']) {
      expect(on(day, { teaserYoutubeId: 'teasertease', trailerYoutubeId: 'abcdefghijk' })).toEqual({ kind: 'youtube', id: 'abcdefghijk' })
      expect(on(day, { teaserYoutubeId: 'teasertease' })).toBeNull()
    }
  })

  it('is nothing before the countdown and after the event', () => {
    for (const day of ['2026-12-07', '2026-12-29', '2027-01-05']) expect(on(day, { teaserYoutubeId: 'abcdefghijk', trailerYoutubeId: 'abcdefghijk' })).toBeNull()
  })

  it('has only YouTube ids where ids go (a whole link plays nothing)', () => {
    for (const id of [NATAL_VIDEO.teaserYoutubeId, NATAL_VIDEO.trailerYoutubeId]) expect(id).toMatch(/^([\w-]{11})?$/)
  })
})
