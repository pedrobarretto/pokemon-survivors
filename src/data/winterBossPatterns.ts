import type { BossPattern } from './bosses'
import type { EnemyId } from './enemies'

/**
 * The patterns of Natal 2026's bosses (`data/winterBosses.ts`), spread into
 * `BOSS_PATTERNS`. Like the night bosses before them, the winter bosses of
 * Onix's slot (2:30) hit like Onix and those of Snorlax's (5:00) like Snorlax,
 * and each keeps the wave bosses' rules: a `ranged` and a `close` set,
 * something aimed where the player stands or is heading, something for a
 * player who keeps away (`far`), an attack its enrage unlocks (`below: 0.5`)
 * and one more on Nightmare.
 */
export const WINTER_BOSS_PATTERNS: Partial<Record<EnemyId, readonly BossPattern[]>> = {
  /** Beartic: Icicle Crash along your path, a Superpower slam up close, a pounce on a player far off, Icicle Spear rings once enraged. */
  bearticBoss: [
    { stance: 'ranged', kind: 'strikes', every: 4, target: 'player', count: 3, spread: 50, radius: 12, delay: 1.1, damage: 14, visual: 'ice', lead: 1 },
    { stance: 'close', kind: 'strikes', every: 4.5, target: 'self', count: 1, spread: 0, radius: 36, delay: 1.2, damage: 16, visual: 'slam' },
    { far: 110, kind: 'strikes', every: 7, target: 'player', count: 1, spread: 0, radius: 26, delay: 1.3, damage: 16, visual: 'ice', lead: 1, leap: true },
    { below: 0.5, kind: 'ring', every: 4.5, count: 8, speed: 64, radius: 5, damage: 12, visual: 'ice' },
    { from: 'nightmare', stance: 'ranged', kind: 'volley', every: 5, count: 3, arc: 0.5, speed: 110, windup: 0.9, radius: 5, damage: 14, visual: 'ice' },
  ],
  /** Froslass: Shadow Ball fans from afar, Icy Wind rings up close, it fades into the snow and comes back on you from afar, mirages out of the blizzard once enraged. */
  froslassBoss: [
    { stance: 'ranged', kind: 'volley', every: 4.2, count: 3, arc: 0.5, speed: 100, windup: 0.9, radius: 5, damage: 13, visual: 'shadow' },
    { stance: 'close', kind: 'ring', every: 4.2, count: 10, speed: 68, radius: 5, damage: 12, visual: 'ice' },
    { far: 110, kind: 'teleport', every: 7, to: 'player', windup: 1.1, radius: 26, damage: 15, visual: 'ice' },
    { below: 0.5, kind: 'phantoms', every: 6, origin: 'ring', count: 3, gap: 0.5, windup: 0.9, speed: 180, width: 12, radius: 110, damage: 14, visual: 'ice' },
    { from: 'nightmare', stance: 'ranged', kind: 'ring', every: 5.5, count: 10, speed: 58, radius: 5, damage: 12, visual: 'shadow', around: 90, windup: 1, gap: 0.9 },
  ],
  /** Jynx: Psychic on you, a Blizzard burst up close, hail on a player far off, Lovely Kiss once enraged: a kiss that lands puts you to sleep for a moment. */
  jynxBoss: [
    { stance: 'ranged', kind: 'strikes', every: 4, target: 'player', count: 3, spread: 50, radius: 12, delay: 1.1, damage: 14, visual: 'psychic', lead: 1 },
    { stance: 'close', kind: 'strikes', every: 4.5, target: 'self', count: 1, spread: 0, radius: 36, delay: 1.2, damage: 16, visual: 'ice' },
    { far: 110, kind: 'strikes', every: 6.5, target: 'player', count: 5, spread: 64, radius: 12, delay: 1.2, damage: 13, visual: 'ice' },
    { below: 0.5, kind: 'volley', every: 6, count: 3, arc: 0.7, speed: 78, windup: 1, radius: 6, damage: 10, visual: 'mist', sleep: 1.1 },
    { from: 'nightmare', stance: 'close', kind: 'ring', every: 4.6, count: 10, speed: 66, radius: 5, damage: 12, visual: 'psychic' },
  ],
  /** Glalie: Ice Shard fans from afar, Headbutt lunges up close, an Ice Beam at a player far off, a cage of Sheer Cold once enraged. */
  glalieBoss: [
    { stance: 'ranged', kind: 'volley', every: 4, count: 3, arc: 0.45, speed: 110, windup: 0.9, radius: 5, damage: 14, visual: 'ice' },
    { stance: 'close', kind: 'dash', every: 5, windup: 0.75, speed: 220, width: 14, damage: 15, count: 2 },
    { far: 110, kind: 'beam', every: 7, source: 'boss', count: 1, spread: 0, windup: 1, duration: 0.8, width: 9, length: 240, damage: 15, visual: 'ice' },
    { below: 0.5, kind: 'cage', every: 7, radius: 46, count: 10, size: 9, windup: 1.1, ttl: 3, damage: 12, visual: 'ice' },
    { from: 'nightmare', stance: 'ranged', kind: 'strikes', every: 5, target: 'player', count: 3, spread: 46, radius: 13, delay: 1.1, damage: 14, visual: 'ice' },
  ],
  /** Cetitan: Ice Shard along your path, a Body Slam up close, it dives under the snow after a player far off, an Ice Spinner trail of frost once enraged. */
  cetitanBoss: [
    { stance: 'ranged', kind: 'strikes', every: 4.2, target: 'player', count: 3, spread: 50, radius: 12, delay: 1.1, damage: 14, visual: 'ice', lead: 1 },
    { stance: 'close', kind: 'strikes', every: 4.8, target: 'self', count: 1, spread: 0, radius: 42, delay: 1.3, damage: 16, visual: 'slam' },
    { far: 110, kind: 'dive', every: 8, hide: 1.6, windup: 0.9, radius: 28, damage: 16, visual: 'ice' },
    { below: 0.5, kind: 'trail', every: 0.25, ttl: 2.2, radius: 7, damage: 10, visual: 'ice' },
    { from: 'nightmare', stance: 'close', kind: 'ring', every: 4.6, count: 10, speed: 66, radius: 5, damage: 12, visual: 'ice' },
  ],
  /** Abomasnow: Razor Leaf fans from afar, a Blizzard ring up close, its snowstorm drawing a player far off back in, hail on you once enraged. */
  abomasnowBoss: [
    { stance: 'ranged', kind: 'volley', every: 4.2, count: 5, arc: 0.8, speed: 105, windup: 0.9, radius: 5, damage: 17, visual: 'grass' },
    { stance: 'close', kind: 'ring', every: 4.4, count: 12, speed: 70, radius: 5, damage: 16, visual: 'ice' },
    { far: 120, kind: 'whirlpool', every: 8, target: 'self', count: 1, spread: 0, radius: 16, reach: 200, pull: 40, windup: 1, ttl: 2.5, damage: 18, visual: 'ice' },
    { below: 0.5, kind: 'strikes', every: 4.5, target: 'player', count: 5, spread: 70, radius: 13, delay: 1.1, damage: 17, visual: 'ice' },
    { from: 'nightmare', stance: 'close', kind: 'cage', every: 6.5, radius: 44, count: 10, size: 10, windup: 1.1, ttl: 2.6, damage: 16, visual: 'grass' },
  ],
  /** Mamoswine: Earthquake along your path, tusk charges up close, a leap onto a player far off, Icicle Crash along your path once enraged. */
  mamoswineBoss: [
    { stance: 'ranged', kind: 'strikes', every: 4.2, target: 'player', count: 4, spread: 0, radius: 14, delay: 1.2, damage: 18, visual: 'rock', lead: 1 },
    { stance: 'close', kind: 'dash', every: 5, windup: 0.8, speed: 230, width: 18, damage: 20, count: 2 },
    { far: 110, kind: 'strikes', every: 7.5, target: 'player', count: 1, spread: 0, radius: 32, delay: 1.4, damage: 22, visual: 'slam', lead: 1, leap: true },
    { below: 0.5, stance: 'ranged', kind: 'strikes', every: 4, target: 'player', count: 5, spread: 0, radius: 14, delay: 1.2, damage: 18, visual: 'ice', lead: 1 },
    { from: 'nightmare', stance: 'close', kind: 'ring', every: 4.4, count: 10, speed: 70, radius: 5, damage: 16, visual: 'rock' },
  ],
  /** Avalugg: an Avalanche on you, a Body Press up close, its Bergmite from afar, a closing ring of Blizzard once enraged. */
  avaluggBoss: [
    { stance: 'ranged', kind: 'strikes', every: 4.2, target: 'player', count: 5, spread: 70, radius: 14, delay: 1.1, damage: 18, visual: 'ice' },
    { stance: 'close', kind: 'strikes', every: 5, target: 'self', count: 1, spread: 0, radius: 50, delay: 1.3, damage: 22, visual: 'slam' },
    { far: 110, kind: 'summon', every: 8, enemies: ['bergmite'], count: 3, max: 6, radius: 40 },
    { below: 0.5, kind: 'ring', every: 5.5, count: 12, speed: 60, radius: 5, damage: 16, visual: 'ice', around: 90, windup: 1, gap: 0.9 },
    { from: 'nightmare', stance: 'ranged', kind: 'volley', every: 5, count: 4, arc: 0.6, speed: 110, windup: 0.9, radius: 5, damage: 18, visual: 'ice' },
  ],
  /** Walrein: Surf fans from afar, an Aqua Tail slam up close, Ice Ball rolls at a player far off, whirlpools once enraged. */
  walreinBoss: [
    { stance: 'ranged', kind: 'volley', every: 4.2, count: 4, arc: 0.7, speed: 105, windup: 0.9, radius: 6, damage: 18, visual: 'water' },
    { stance: 'close', kind: 'strikes', every: 4.8, target: 'self', count: 1, spread: 0, radius: 46, delay: 1.3, damage: 22, visual: 'water' },
    { far: 110, kind: 'dash', every: 7.5, windup: 0.85, speed: 230, width: 18, damage: 20, count: 3 },
    { below: 0.5, kind: 'whirlpool', every: 8, target: 'player', count: 2, spread: 70, radius: 16, reach: 110, pull: 42, windup: 1, ttl: 2.5, damage: 18, visual: 'water' },
    { from: 'nightmare', stance: 'ranged', kind: 'strikes', every: 5, target: 'player', count: 4, spread: 0, radius: 14, delay: 1.2, damage: 17, visual: 'ice', lead: 1 },
  ],
  /** Baxcalibur: Icicle Spear fans from afar, Glaive Rush up close, a dragon's leap onto a player far off, a sweeping Ice Beam once enraged. */
  baxcaliburBoss: [
    { stance: 'ranged', kind: 'volley', every: 4.2, count: 5, arc: 0.8, speed: 110, windup: 0.9, radius: 5, damage: 17, visual: 'ice' },
    { stance: 'close', kind: 'dash', every: 5, windup: 0.8, speed: 240, width: 20, damage: 22, count: 1 },
    { far: 110, kind: 'strikes', every: 7.5, target: 'player', count: 1, spread: 0, radius: 30, delay: 1.3, damage: 22, visual: 'dragon', lead: 1, leap: true },
    { below: 0.5, stance: 'ranged', kind: 'beam', every: 6.5, source: 'boss', count: 1, spread: 0, sweep: 0.9, windup: 1.1, duration: 1.2, width: 11, length: 240, damage: 18, visual: 'ice' },
    { from: 'nightmare', stance: 'close', kind: 'ring', every: 4.6, count: 10, speed: 70, radius: 5, damage: 16, visual: 'dragon' },
  ],
  /**
   * Delibird Noel: Present. It rains presents on you from afar and bursts
   * them out of its sack up close, each one a bomb (`gift`); now and then kind
   * ones land around Delibird itself (`giftKind`, no damage: whoever stands
   * where one lands is healed, `kindGiftLands`). A pass with the sleigh at a
   * player far off, more presents along your path once enraged.
   */
  delibirdNoel: [
    { stance: 'ranged', kind: 'strikes', every: 3.8, target: 'player', count: 4, spread: 60, radius: 13, delay: 1.2, damage: 15, visual: 'gift' },
    { stance: 'close', kind: 'ring', every: 4.4, count: 8, speed: 66, radius: 5, damage: 13, visual: 'gift', gap: 0.9 },
    { kind: 'strikes', every: 6, target: 'self', count: 2, spread: 60, radius: 16, delay: 1.5, damage: 0, visual: 'giftKind' },
    { far: 110, kind: 'swoop', every: 8, windup: 0.85, speed: 250, width: 16, damage: 16, count: 1, reach: 150 },
    { below: 0.5, kind: 'strikes', every: 4.4, target: 'player', count: 4, spread: 0, radius: 13, delay: 1.2, damage: 15, visual: 'gift', lead: 1 },
    { from: 'nightmare', stance: 'ranged', kind: 'volley', every: 5, count: 3, arc: 0.5, speed: 110, windup: 0.9, radius: 5, damage: 14, visual: 'gift' },
  ],
  /**
   * Iron Bundle: Hydro Pump sweeping from afar, Flip Turn up close, bomb
   * presents out of its sack along the path of a player far off, Freeze-Dry
   * closing in once its Quark Drive kicks in (the enrage), and Aurora Beam
   * lances on Nightmare.
   */
  ironBundleBoss: [
    { stance: 'ranged', kind: 'beam', every: 5.5, source: 'boss', count: 1, spread: 0, sweep: 0.8, windup: 1.1, duration: 1.1, width: 11, length: 250, damage: 20, visual: 'water' },
    { stance: 'ranged', kind: 'volley', every: 4.4, count: 5, arc: 0.8, speed: 110, windup: 0.9, radius: 5, damage: 19, visual: 'ice' },
    { stance: 'close', kind: 'dash', every: 4.8, windup: 0.75, speed: 250, width: 16, damage: 22, count: 2 },
    { far: 110, kind: 'strikes', every: 6.5, target: 'player', count: 5, spread: 0, radius: 14, delay: 1.2, damage: 20, visual: 'gift', lead: 1 },
    { below: 0.5, kind: 'ring', every: 5.5, count: 14, speed: 62, radius: 5, damage: 18, visual: 'ice', around: 95, windup: 1, gap: 0.9 },
    { from: 'nightmare', kind: 'beam', every: 8, source: 'edge', count: 3, spread: 70, windup: 1.1, duration: 0.45, width: 12, length: 520, damage: 20, visual: 'ice' },
  ],
}
