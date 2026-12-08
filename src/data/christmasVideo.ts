import type { ChristmasStanding } from '../game/christmas'

/**
 * Natal 2026's videos, the one place to change them: a YouTube id is the 11
 * letters after `v=` in the video's link. The teaser plays in the countdown:
 * from YouTube once `teaserYoutubeId` is filled, from our own files while it's
 * empty. The trailer plays from the opening day on, from YouTube only: while
 * `trailerYoutubeId` is empty the open event shows no video at all.
 */
export const NATAL_VIDEO = {
  teaserYoutubeId: '_uajgkS3QzM',
  trailerYoutubeId: '',
  /** The teaser's files: the same cut lying down and upright. */
  teaserFiles: {
    wide: 'https://file-upload.pedrobarretto.workers.dev/2026/12/03/natal-teaser-en-50a391cf8d32.mp4',
    tall: 'https://file-upload.pedrobarretto.workers.dev/2026/12/03/natal-teaser-vertical-en-c03356e1a521.mp4',
  },
}

/** A video `ui/natalVideo.ts` plays: YouTube's player, or our own files. */
export type NatalVideo = { kind: 'youtube'; id: string } | { kind: 'files'; wide: string; tall: string }

/** The video a day of the event shows (`christmasStanding`), or null. */
export const natalVideo = (standing: ChristmasStanding, video: typeof NATAL_VIDEO = NATAL_VIDEO): NatalVideo | null => {
  if (standing === 'teaser') return video.teaserYoutubeId ? { kind: 'youtube', id: video.teaserYoutubeId } : { kind: 'files', ...video.teaserFiles }
  if (standing === 'open' && video.trailerYoutubeId) return { kind: 'youtube', id: video.trailerYoutubeId }
  return null
}
