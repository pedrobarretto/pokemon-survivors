import { CHRISTMAS } from '../data/christmas'
import { sealEarned, SNOM_GIFT, snomOfferOpen } from '../game/christmasSupport'
import { brasiliaDay } from '../game/day'
import { applyGift, type Gift } from '../game/gifts'
import { formatDay } from '../i18n'
import { supportWords } from '../i18n/natal/apoiadores'
import { snowSealIcon } from '../render/natalSupportArt'
import { fakeSnowBoards } from '../ranking'
import { knownStatus, stageSnow } from '../supporters'
import { h } from './dom'
import { loadSave, today, updateSave } from './save'

/**
 * The shell's side of the supporters' Christmas thank-you
 * (`game/christmasSupport.ts`): the snowflake seal by a name, what the game
 * tells who doesn't support yet, and the dev helpers.
 */

/** The snowflake seal, after a supporter's heart and OG plate (the API says who wears it: `snow`). */
export const snowSeal = (cls = 'snow-seal') => {
  const name = supportWords().seal
  return h('img', { class: cls, src: snowSealIcon(), alt: name, title: name })
}

/** Whether the signed-in player wears the seal, as the API last said. */
export const knownSnow = () => knownStatus()?.snow === true

/**
 * What to tell who doesn't support yet today, or null outside the event:
 * Patreon brings Snom and, until the event's last day, the seal. `until` is
 * the last day that still earns what's listed, written for the language.
 */
export const snomOffer = (): { seal: boolean; until: string } | null => {
  const now = today()
  if (!snomOfferOpen(brasiliaDay(now))) return null
  const seal = sealEarned(now.toISOString())
  return { seal, until: formatDay(seal ? CHRISTMAS.to : CHRISTMAS.grace) }
}

/** The one line the Patreon card and the lobby's ask add during the event, or null. */
export const snomOfferLine = () => {
  const offer = snomOffer()
  return offer && supportWords().line(offer.seal, offer.until)
}

/**
 * Dev (`ps.snow`): `ps.snow()` puts Snom's gift in the gift box as the API
 * sends it and `ps.snow('own')` applies it to the save at once (Snom walks
 * along from the next run); `ps.snow('seal')` stands the device as wearing the seal (`'off'`
 * takes it off) until the API next answers, for the Trainer Card and the
 * Hall (stage a tier first: `ps.supporter('gold')`); `ps.snow('board')` makes
 * the live boards answer a made-up one with sealed supporters and opens the
 * Ranking (`'api'` asks the API again): its lines are frosted on event days
 * (`ps.natal('2026-12-20')`); `ps.snow('hall')` opens the Hall da Fama,
 * whose tiles tell who doesn't support yet of Snom during the event.
 */
export const devSnow =
  (o: { gifts: (gifts: Gift[]) => unknown; ranking: () => void; hall: () => void }) =>
  (what?: 'own' | 'seal' | 'off' | 'board' | 'api' | 'hall') => {
    const gift: Gift = { id: `dev-snom-${Date.now()}`, content: SNOM_GIFT.content, reason: SNOM_GIFT.reason }
    if (what === undefined) return o.gifts([gift])
    if (what === 'own') {
      updateSave((save) => {
        const out = applyGift(save, gift)
        return out.status === 'applied' ? out.save : save
      })
      return loadSave().companion
    }
    if (what === 'hall') return o.hall()
    if (what === 'board' || what === 'api') {
      fakeSnowBoards(what === 'board')
      if (what === 'board') o.ranking()
      return what === 'board' ? 'boards: made-up, with sealed supporters' : 'boards: the API again'
    }
    return stageSnow(what === 'seal') ? knownStatus() : 'ps.supporter() first'
  }
