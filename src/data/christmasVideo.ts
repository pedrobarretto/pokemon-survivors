import type { ChristmasStanding } from '../game/christmas'

/**
 * Natal 2026's videos, the one place to change them: a YouTube id is the 11
 * letters after `v=` in the video's link. The teaser plays from YouTube once
 * `teaserYoutubeId` is filled, from our own files while it's empty. The trailer
 * takes its place from `trailerLiveAt` on, once `trailerYoutubeId` is filled:
 * the id can ship before the video is public (private on YouTube until then).
 */
export const NATAL_VIDEO = {
  teaserYoutubeId: '_uajgkS3QzM',
  trailerYoutubeId: '1TWw9HO9L88',
  /** When the trailer goes public on YouTube: 12/12, 10:00 in Brasília (the `Z` is UTC, Brasília + 3 h). */
  trailerLiveAt: '2026-12-12T13:00:00Z',
  /** The teaser's files: the same cut lying down and upright. */
  teaserFiles: {
    wide: 'https://file-upload.pedrobarretto.workers.dev/2026/12/03/natal-teaser-en-50a391cf8d32.mp4',
    tall: 'https://file-upload.pedrobarretto.workers.dev/2026/12/03/natal-teaser-vertical-en-c03356e1a521.mp4',
  },
}

/** A video `ui/natalVideo.ts` plays: which one, on YouTube's player or from our own files. */
export type NatalVideo = { piece: 'teaser' | 'trailer' } & ({ kind: 'youtube'; id: string } | { kind: 'files'; wide: string; tall: string })

/**
 * The video the lobby shows at `now`, a moment of a day that stands so to the
 * event (`christmasStanding`), or null: the teaser through the countdown, and
 * on past the opening while a trailer with its id waits for its hour; then the
 * trailer, to the event's last day. With no trailer to come, the open event
 * shows none.
 */
export const natalVideo = (standing: ChristmasStanding, now: Date, video: typeof NATAL_VIDEO = NATAL_VIDEO): NatalVideo | null => {
  if (standing !== 'teaser' && standing !== 'open') return null
  const { teaserYoutubeId, trailerYoutubeId } = video
  if (trailerYoutubeId && now.getTime() >= Date.parse(video.trailerLiveAt)) return { piece: 'trailer', kind: 'youtube', id: trailerYoutubeId }
  if (standing === 'open' && !trailerYoutubeId) return null
  return teaserYoutubeId ? { piece: 'teaser', kind: 'youtube', id: teaserYoutubeId } : { piece: 'teaser', kind: 'files', ...video.teaserFiles }
}
