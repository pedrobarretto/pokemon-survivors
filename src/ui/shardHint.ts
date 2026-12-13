import { onShard, shardChanges, teraPlays } from '../game/tera'
import { localPlayer } from '../game/players'
import type { TeraType } from '../data/tera'
import type { Game, Player } from '../game/types'
import { t } from '../i18n'
import { shardIcon } from '../render/teraFx'
import { h, rich } from './dom'
import { teraName } from './teraText'

/** How near (px, to a shard's reach) the hint shows up, so it's read before stepping on. */
const NEAR = 40

/**
 * What the hint says by the nearest of the local player's Tera Shards: one
 * that would change the type (`near`), standing on it (`hold`), one that fell
 * at their feet and waits for them to step off (`step`), one of their own
 * type (`keep`). Null with none near, or none that changes anything
 * (Terapagos's Stellar).
 */
export type ShardHint = { kind: 'near' | 'hold' | 'step' | 'keep'; type: TeraType }

export const shardHint = (g: Game, p: Player): ShardHint | null => {
  let best: ShardHint | null = null
  let bestD = Infinity
  for (const k of g.pickups) {
    if (k.kind !== 'teraShard' || k.age < 0 || (k.owner !== undefined && k.owner !== p.slot)) continue
    const d = Math.hypot(k.x - p.x, k.y - (p.y - 6)) - p.radius
    if (d > NEAR || d >= bestD) continue
    const changes = shardChanges(p, k.tera)
    if (!changes && k.tera !== p.tera.type) continue
    bestD = d
    const on = onShard(p, k)
    best = { kind: !changes ? 'keep' : !on ? 'near' : k.armed ? 'hold' : 'step', type: k.tera }
  }
  return best
}

/**
 * The HUD's hint under the player while a Tera Shard of theirs is near: the
 * shard's icon and its type in words (the crown over the shard says it in
 * pictures), and what to do to take it. The ring on the ground shows the hold.
 */
export const createShardHint = () => {
  const el = h('div', { class: 'shard-hint box hidden' })
  let shown = ''
  const update = (g: Game) => {
    const p = localPlayer(g)
    const hint = teraPlays(g) && g.phase === 'playing' && g.legendScene === null ? shardHint(g, p) : null
    const key = hint ? `${hint.kind}:${hint.type}:${t().tera.shardHold('')}` : ''
    if (key === shown) return
    shown = key
    el.classList.toggle('hidden', !hint)
    if (!hint) return
    const words = t().tera
    const name = teraName(hint.type)
    const line = hint.kind === 'near' ? words.shardNear(name) : hint.kind === 'hold' ? words.shardHold(name) : hint.kind === 'step' ? words.shardStep(name) : words.shardKeep(name)
    el.replaceChildren(h('img', { src: shardIcon(hint.type), alt: '' }), rich(line))
  }
  return { el, update }
}
