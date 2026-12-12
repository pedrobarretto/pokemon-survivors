import { SACK } from '../data/christmasEconomy'
import type { ChristmasSave } from './christmasSave'
import type { Gift, GiftContent } from './gifts'

/**
 * The Saco do Delibird (`SACK`): Natal 2026's personal ladder. Every present
 * the save earned over the event counts (`Save.christmas.presents`, so
 * spending at the stall takes no progress back), and each rung reached pays
 * its gifts as Mystery Gifts made by the game (`game/gameGifts.ts`), opened
 * from the lobby's gift box, guests too. Each gift's id stays in the save
 * once applied, so it lands once per account whatever the device. Pure;
 * shared with the API, which vouches for them from the stored count.
 */

type Holder = { christmas: ChristmasSave; gifts: readonly string[] }

/** A rung's gift id (`natal2026:sack:<rung>:<which>`). */
export const sackGiftId = (rung: number, which: number) => `natal2026:sack:${rung}:${which}`

/** Whether a gift id is one of the sack's, made by the game rather than listed by the API. */
export const isSackGift = (id: string) => id.startsWith('natal2026:sack:')

/** Every gift of the rungs `presents` reached, with its id. */
const earned = (presents: number): { id: string; content: GiftContent; at: number }[] =>
  SACK.flatMap((rung, r) => (presents >= rung.presents ? rung.gifts.map((content: GiftContent, i) => ({ id: sackGiftId(r, i), content, at: rung.presents })) : []))

/** The sack's gifts waiting to be opened: those of every rung reached that the save didn't apply yet. */
export const sackGifts = (save: Holder): Gift[] =>
  earned(save.christmas.presents).flatMap((g) => (save.gifts.includes(g.id) ? [] : [{ id: g.id, content: g.content, reason: { kind: 'christmasSack', presents: g.at } } satisfies Gift]))

/** Every id the sack gives a save with its content, by the presents it earned (`gameGiftContents`). */
export const sackGiftList = (save: Pick<Holder, 'christmas'>): Pick<Gift, 'id' | 'content'>[] => earned(save.christmas.presents).map(({ id, content }) => ({ id, content }))

/** The next rung the sack fills toward, or null once every one is reached. */
export const nextRung = (presents: number) => SACK.find((rung) => rung.presents > presents) ?? null

/** The sack's fill toward its next rung, 0..1 from the rung before (full once every rung is reached). */
export const sackFill = (presents: number) => {
  const next = nextRung(presents)
  if (!next) return 1
  const from = [...SACK].reverse().find((rung) => rung.presents <= presents)?.presents ?? 0
  return (presents - from) / Math.max(1, next.presents - from)
}
