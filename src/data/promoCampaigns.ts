import type { Emotion } from '../ui/dialogue'
import type { GemPromoName } from './gems'

/**
 * How a gem promotion (`GEM_PROMOS`) is announced in the lobby
 * (`ui/promoCampaign.ts`): the sheet that opens once per promotion and the
 * Hoje card while it runs. Its dates are the promotion's own (`promoOf`, the
 * shop's tag and countdown read the same), its words `promoCampaign` in
 * i18n, its colors the `.campaign-<name>` rules in `style.css`. A new kind of
 * promotion is an entry here.
 */
export type PromoCampaign = {
  /** Who announces it: the shop's Kecleon (`kecleonSpeaker`), its SpriteCollab portraits. */
  speaker: 'kecleon'
  /** The speaker's face as the sheet opens. */
  hello: Emotion
  /** Its face on the Hoje card, and the one it flashes now and then (the card's wink). */
  card: Emotion
  wink: Emotion
}

export const PROMO_CAMPAIGNS = {
  blackFriday: { speaker: 'kecleon', hello: 'Joyous', card: 'Happy', wink: 'Inspired' },
  christmas: { speaker: 'kecleon', hello: 'Joyous', card: 'Happy', wink: 'Inspired' },
} as const satisfies Record<GemPromoName, PromoCampaign>
