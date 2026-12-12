import { XMAS_SALE } from './christmasLooks'
import type { CosmeticId } from './cosmetics'
import { isSkinBundleId, SKIN_BUNDLES, SKIN_BUNDLE_IDS, SKIN_LAUNCH, type SkinBundleId } from './skinCatalog'

/**
 * Bundles of looks of any kind (a hat, a trail, skins) sold together for
 * less, beside the skins' own (`SKIN_BUNDLES` in `data/skinCatalog.ts`):
 * one buy (`POST /gems/bundle`) brings the items the account lacks, for what
 * they cost it now (`bundlePrice` in `game/gems.ts`). Each is on sale `from`
 * to `to` (Brasília days, both included). The shop reads every bundle,
 * a skins' one or one of these, through `bundleDef`.
 */
export type LookBundle = { items: readonly CosmeticId[]; price: number; from: string; to: string }

export const LOOK_BUNDLES = {
  /**
   * Natal 2026's Coleção Completa, on sale with the collection: every one of
   * the event's sold skins, the Santa hat and the Christmas lights, 59% under
   * their own 6,400. The Dragonite Entregador skin is the chalet's golden
   * present, never sold.
   */
  christmasCollection: {
    items: [
      'pikachuXmas',
      'gengarElf',
      'snorlaxSanta',
      'sudowoodoTree',
      'squirtleGift',
      'charmanderKnit',
      'cyndaquilGingerbread',
      'totodileNutcracker',
      'mudkipScarf',
      'piplupMantle',
      'mareepLights',
      'growlitheReindeer',
      'togepiAngel',
      'delibirdSleigh',
      'santaHat',
      'lightsTrail',
    ],
    price: 2600,
    ...XMAS_SALE,
  },
  /** Natal 2026's Pacote de Natal, the small one: the hat, the lights and three of the skins, 40% under their own 2,000. */
  christmasPack: { items: ['santaHat', 'lightsTrail', 'gengarElf', 'snorlaxSanta', 'pikachuXmas'], price: 1200, ...XMAS_SALE },
} as const satisfies Record<string, LookBundle>

export type LookBundleId = keyof typeof LOOK_BUNDLES

export const LOOK_BUNDLE_IDS = Object.keys(LOOK_BUNDLES) as LookBundleId[]

export const isLookBundleId = (v: unknown): v is LookBundleId => typeof v === 'string' && Object.hasOwn(LOOK_BUNDLES, v)

/** Any bundle the shop sells: a skins' one or a looks' one. */
export type BundleId = SkinBundleId | LookBundleId

export const BUNDLE_IDS: readonly BundleId[] = [...SKIN_BUNDLE_IDS, ...LOOK_BUNDLE_IDS]

export const isBundleId = (v: unknown): v is BundleId => isSkinBundleId(v) || isLookBundleId(v)

/** A bundle as the shop's rules read it: its items, its price and its days on sale (`to`: null when it stays). */
export type BundleDef = { items: readonly CosmeticId[]; price: number; from: string; to: string | null }

/** `day` plus `n` days, as a `YYYY-MM-DD` key (plain UTC arithmetic: a day key has no time zone). */
const plusDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10)

/** Bundle `id`, whichever table holds it: a skins' one is on sale from `SKIN_LAUNCH`, a launch offer for its `days`. */
export const bundleDef = (id: BundleId): BundleDef => {
  if (isLookBundleId(id)) return LOOK_BUNDLES[id]
  const { items, price, days }: { items: readonly CosmeticId[]; price: number; days?: number } = SKIN_BUNDLES[id]
  return { items, price, from: SKIN_LAUNCH, to: days === undefined ? null : plusDays(SKIN_LAUNCH, days - 1) }
}

