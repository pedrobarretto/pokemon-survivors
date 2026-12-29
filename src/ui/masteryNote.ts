import { PLAYABLE, type PlayableId } from '../data/hatchlings'
import { BAG_ITEMS } from '../data/shop'
import { MASTERY_MILESTONES, type MasteryNote, type MasteryPrize } from '../game/mastery'
import { formatNumber, formatPokeDollars, t } from '../i18n'
import { bagIcon, coinIcon, medalIcon } from '../render/art'
import { quickIcon } from '../render/chaletIcons'
import { portraitUrl } from '../render/sprites'
import { h, rich } from './dom'

/**
 * What a run did for its Pokémon's mastery, in words (`game/mastery.ts`): the
 * results' chips and the toast of a run without results of its own. Apart
 * from the screens (`ui/mastery.ts`), so the co-op's shell loads none of them.
 */

/** A prize in words. */
export const prizeText = (prize: MasteryPrize): string => {
  const m = t().mastery
  switch (prize.kind) {
    case 'coins':
      return formatPokeDollars(prize.amount)
    case 'bag':
      return m.bag(prize.count, BAG_ITEMS[prize.item].name)
    case 'quick':
      return m.bag(prize.count, 'Quick Incubator')
    case 'statue':
      return m.statue[prize.finish]
  }
}

/** A prize as a small icon (a statue as its medal: the statue itself is drawn in the tab). */
export const prizeIcon = (prize: MasteryPrize): string => {
  switch (prize.kind) {
    case 'coins':
      return coinIcon(2)
    case 'bag':
      return bagIcon(prize.item)
    case 'quick':
      return quickIcon()
    case 'statue':
      return medalIcon(prize.finish === 'gold' ? 'gold' : 'silver')
  }
}

/** The mastery's lines for a run: each milestone it paid, else the count a run added. Empty for a run that didn't count. */
const noteLines = (note: MasteryNote): { id: PlayableId; text: string; prize: boolean }[] => {
  const m = t().mastery
  if (note.paid.length > 0) return note.paid.map((p) => ({ id: p.id, text: m.reached(p.milestone.at, prizeText(p.milestone.prize)), prize: true }))
  if (!note.counted) return []
  const next = MASTERY_MILESTONES.find((s) => note.runs < s.at)
  return [{ id: note.id, text: m.chip(formatNumber(note.runs), next ? String(next.at) : null), prize: false }]
}

export const portraitOf = (id: PlayableId) => portraitUrl(PLAYABLE[id].line[0].dex)

/** What a run did for the mastery, as chips of the results' news line. */
export const masteryChips = (note: MasteryNote | null | undefined): HTMLElement[] =>
  note ? noteLines(note).map((l) => h('span', { class: l.prize ? 'news-chip mastery-chip prize' : 'news-chip mastery-chip' }, h('img', { src: portraitOf(l.id), alt: '' }), h('span', {}, rich(l.text)))) : []

/** The same as a toast's body, for a run with no results of its own to say it (quit from the pause menu, co-op); null when there's nothing to say. */
export const masteryToastContent = (note: MasteryNote): HTMLElement | null => {
  const lines = noteLines(note)
  return lines[0] ? h('span', { class: 'item-toast' }, h('img', { src: portraitOf(lines[0].id), alt: '' }), h('span', {}, rich(lines.map((l) => l.text).join(' · ')))) : null
}

/** Two notes of the same run (its victory, then its endless end) in one. */
export const joinNotes = (a: MasteryNote | null | undefined, b: MasteryNote): MasteryNote => (a ? { ...b, counted: a.counted || b.counted, paid: [...a.paid, ...b.paid] } : b)
