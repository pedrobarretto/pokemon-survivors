import { isRecord } from './game/parse'
import { MASTERY_MILESTONES, settleMastery, type MasteryPaid } from './game/mastery'
import { isPlayable } from './game/ranking'
import { loadSave, writeSave } from './ui/save'

/**
 * The mastery prizes a sync brings (`game/mastery.ts`): the API raises an
 * account's counts to its history, and this device pays what they reached the
 * moment it takes the answer. What was paid waits on the device
 * (`ps:masteryNews`) until the lobby tells it (`ui/mastery.ts`).
 */
const KEY = 'ps:masteryNews'

const readNews = (): MasteryPaid[] => {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    if (!Array.isArray(raw)) return []
    return raw.flatMap((v: unknown): MasteryPaid[] => {
      const milestone = isRecord(v) ? MASTERY_MILESTONES.find((m) => m.at === v.at) : undefined
      return isRecord(v) && isPlayable(v.id) && milestone ? [{ id: v.id, milestone }] : []
    })
  } catch {
    return []
  }
}

const writeNews = (news: readonly MasteryPaid[]) => {
  try {
    if (news.length === 0) localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, JSON.stringify(news.map((p) => ({ id: p.id, at: p.milestone.at }))))
  } catch {
    // Storage blocked: the prizes are in, only the notice is lost.
  }
}

/** Pays the milestones the save reached without being paid (a sync raised its counts), keeping them for the lobby to tell. Whether it paid any, so the save goes up again. */
export const paySyncedMastery = (): boolean => {
  const { save, paid } = settleMastery(loadSave())
  if (paid.length === 0 || !writeSave(save)) return false
  writeNews([...readNews(), ...paid])
  return true
}

/** The prizes paid by a sync and not told yet, once: null when there are none. */
export const takeMasteryNews = (): readonly MasteryPaid[] | null => {
  const news = readNews()
  if (news.length === 0) return null
  writeNews([])
  return news
}
