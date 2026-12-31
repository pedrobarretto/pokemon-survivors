import * as dm from '../engine/dmath'
import { chance } from '../engine/rng'
import { contactPower } from './abilities'
import { bumpDamage, healPlayer } from './combat'
import { burst, floatText } from './effects'
import type { ItemId } from '../data/items'
import { createItemKit, familyOf, inFamily, ITEM_KIT, itemMaxed, litItems, type ItemKit } from './itemKitRules'
import { nearestFoes } from './kitRules'
import { isAlive } from './queries'
import { spawnAttack } from './spawn'
import type { Attack, DamageSource, Enemy, Game } from './types'

/**
 * What the family items do in a run (`itemKitRules.ts`), one hook per moment:
 * a hit landed (`rollCrit`, `itemKitCrit`), a KO (`itemKitKill`), a blow
 * taken (`itemKitHurt`). Everything reads the acting player, so in co-op each
 * holds their own. Without one of the items no hook draws the rng nor touches
 * the state.
 */

const kitOf = (g: Game): ItemKit => (g.player.itemKit ??= createItemKit())

/** Whether what dealt the damage is a move of the item's family, with the item at its max: the reaction is on for it. */
const reacts = (g: Game, item: ItemId, source: DamageSource | null | undefined) =>
  !!source && source !== 'special' && source !== 'ability' && source !== 'item' && inFamily(item, source) && itemMaxed(g.player, item)

/* ---------------- Scope Lens ---------------- */

/** Whether a hit of the acting player lands critical. The lens's own cuts never do, so none sets off another. */
export const rollCrit = (g: Game, a: Attack) => {
  const odds = g.player.stats.critChance
  return odds > 0 && a.visual !== 'lensCut' && chance(g.rng, odds)
}

/** A critical hit landed on `e`: sparks, and the reaction, a slicing move's critical cutting the foes beside it. */
export const itemKitCrit = (g: Game, a: Attack, e: Enemy) => {
  const at = { x: e.x, y: e.y - e.radius }
  burst(g, at.x, at.y, { colors: ['#ffffff', '#f8d878', '#f87858'], count: 5, speed: 95, ttl: 0.22 })
  if (!reacts(g, 'scopeLens', a.move)) return
  const C = ITEM_KIT.crit.cleave
  for (const t of nearestFoes(g.enemies, e, C.foes, C.range, () => false)) {
    spawnAttack(g, {
      move: a.move, type: a.type, visual: 'lensCut', x: t.x, y: t.y - t.radius, from: at,
      shape: { kind: 'circle', r: 3 }, motion: { kind: 'static' },
      damage: a.damage * C.share, ttl: 0.24, activeUntil: 0.02, hits: new Map([[e.id, Infinity]]), mod: null,
    })
  }
}

/* ---------------- KOs: Razor Fang and Shell Bell ---------------- */

/** The Razor Fang finished a foe a hit left standing: a snap of teeth. */
export const fangSnap = (g: Game, e: Enemy) => burst(g, e.x, e.y - e.radius, { colors: ['#ffffff', '#f0e8d0', '#d85848'], count: 6, speed: 80, ttl: 0.26 })

/** A bite's KO with the fang at its max: the regular foes beside it flinch. */
const flinch = (g: Game, e: Enemy) => {
  const F = ITEM_KIT.fang
  for (const o of nearestFoes(g.enemies, e, F.foes, F.range, (f) => f.boss || f.status.stun > 0)) {
    o.status.stun = F.stun
    burst(g, o.x, o.y - o.radius * 2, { colors: ['#ffffff', '#f8e070'], count: 2, speed: 40, ttl: 0.3 })
  }
}

/** The bell tolls: heals a share of max HP and, at its max, the sound moves echo. */
const toll = (g: Game, kit: ItemKit) => {
  const p = g.player
  kit.kos = 0
  kit.bellAt = g.now + ITEM_KIT.bell.rest
  const healed = healPlayer(g, p.stats.maxHp * p.stats.toll)
  if (healed >= 1) floatText(g, p.x, p.y - 30, `+${dm.round(healed)}`, '#78f878')
  burst(g, p.x, p.y - 14, { colors: ['#ffffff', '#f8c8d8', '#a8d8f8'], count: 10, speed: 70, ttl: 0.4, gravity: -30 })
  g.events.push({ kind: 'bellToll' })
  if (!itemMaxed(p, 'shellBell')) return
  for (const owned of p.moves) if (inFamily('shellBell', owned.id) && !((owned.echo ?? 0) > 0)) owned.echo = ITEM_KIT.bell.echo
}

/** The acting player's `source` made `e` faint (`killEnemy`). */
export const itemKitKill = (g: Game, e: Enemy, source: DamageSource | null | undefined) => {
  const p = g.player
  if (p.stats.toll > 0) {
    const kit = kitOf(g)
    kit.kos++
    if (kit.kos >= ITEM_KIT.bell.kos && g.now >= kit.bellAt) toll(g, kit)
  }
  if (p.stats.finish > 0 && reacts(g, 'razorFang', source)) flinch(g, e)
}

/* ---------------- Rocky Helmet ---------------- */

/** A blow landed on the acting player (`hurtPlayer`): the helmet strikes back all round and, at its max, the punches recharge. */
export const itemKitHurt = (g: Game) => {
  const p = g.player
  const share = p.stats.retaliate
  if (share <= 0) return
  const H = ITEM_KIT.helmet
  const r = H.r * p.stats.area
  const amount = contactPower(g) * share
  for (const e of g.enemies) {
    if (!isAlive(e) || e.behavior.kind === 'avatar') continue
    const dx = e.x - p.x
    const dy = e.y - p.y
    const reach = r + e.radius
    if (dx * dx + dy * dy > reach * reach) continue
    const d = dm.hypot(dx, dy) || 1
    e.kx += (dx / d) * (H.knockback / e.mass)
    e.ky += (dy / d) * (H.knockback / e.mass)
    bumpDamage(g, e, amount, 'item')
  }
  burst(g, p.x, p.y - 8, { colors: ['#f8d8a8', '#c08850', '#805030'], count: 14, speed: 130, ttl: 0.32, size: 2 })
  if (!itemMaxed(p, 'rockyHelmet')) return
  const kit = kitOf(g)
  if (g.now < kit.punchAt) return
  let recharged = false
  for (const owned of p.moves) {
    if (owned.cooldown <= 0 || !inFamily('rockyHelmet', owned.id)) continue
    owned.cooldown = 0
    recharged = true
  }
  if (recharged) kit.punchAt = g.now + H.rest
}

/* ---------------- Reactions coming on ---------------- */

/**
 * Tells the shell when a reaction comes on: its item at the max with a move
 * of its family, whichever came last (a level-up, a TM, the Dojo). Per tick,
 * and nothing but a look at the items while none of them is held.
 */
export const watchReactions = (g: Game) => {
  const p = g.player
  const lit = p.itemKit?.lit
  if (!lit?.length && !p.items.some((i) => familyOf(i.id) !== null && itemMaxed(p, i.id))) return
  const now = litItems(p)
  if (lit && now.length === lit.length && now.every((id) => lit.includes(id))) return
  for (const item of now) if (!lit?.includes(item)) g.events.push({ kind: 'reaction', item })
  if (now.length > 0 || lit) kitOf(g).lit = now
}
