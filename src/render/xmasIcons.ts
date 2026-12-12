import type { ArenaEffectId } from '../data/arenaEffects'
import { fromStrings } from '../engine/pixelart'

/**
 * Natal 2026's effects as the shop's cards show them (`ui/gemShop.ts`): a
 * 12×12 icon each, in place of their slot's (a trail's, a title's), so the
 * collection's cards tell a candy cane from a string of lights. Worn items
 * need none: their cards draw the model itself.
 */

const PALETTE = { o: '#181828', w: '#ffffff', r: '#f04858', g: '#48c060', G: '#1c5a2c', y: '#f8d030', Y: '#c08820', b: '#58b8f8', p: '#b070f0', n: '#8c5444', s: '#c0c8d8' }

const FLAKE = ['.....w......', '.w...w...w..', '..w..w..w...', '...w.w.w....', '....www.....', 'wwwwwbwwwww.', '....www.....', '...w.w.w....', '..w..w..w...', '.w...w...w..', '.....w......', '............']

const ROWS: Partial<Record<ArenaEffectId, readonly string[]>> = {
  snowTrail: FLAKE,
  blizzardTitle: FLAKE,
  // The second lap's: the same flake with Nightmare's red at its heart and violet at its tips.
  blizzardTerrorTitle: ['.....p......', '.p...w...p..', '..w..w..w...', '...w.w.w....', '....wrw.....', 'pwwwrrrwwwp.', '....wrw.....', '...w.w.w....', '..w..w..w...', '.p...w...p..', '.....p......', '............'],
  candyTrail: ['............', '...ooooo....', '..orrwwro...', '.orwooowro..', '.owro.orwo..', '.ooo..owro..', '......orwo..', '......owro..', '......orwo..', '......owro..', '......orwo..', '.......oo...'],
  giftTrail: ['............', '..oo....oo..', '.oyyo..oyyo.', '..oyyooyyo..', '.oooyyyyooo.', 'orrroyyorrro', 'orrroyyorrro', 'oooooyyooooo', '.orroyyorro.', '.orroyyorro.', '.orroyyorro.', '.oooooooooo.'],
  lightsTrail: ['............', '............', 'GGGGGGGGGGGG', '.G...G...G..', 'rrr.yyy.bbb.', 'rwr.ywy.bwb.', 'rrr.yyy.bbb.', '.r...y...b..', '............', '............', '............', '............'],
  plateXmas: ['............', '............', '............', '.yyyyyyyyyy.', 'yrrgrrrrrrry', 'yrgggrwwwwry', 'yrrnrrrrrrry', '.yyyyyyyyyy.', '............', '............', '............', '............'],
  spiritTitle: ['............', '.....oo.....', '....oyyo....', '....oyyo....', 'ooooyyyyoooo', 'oyyyyyyyyyyo', '.oyyyyyyyyo.', '..oyyyyyyo..', '..oyyyyyyo..', '.oyyyooyyyo.', '.oyyo..oyyo.', '.ooo....ooo.'],
  santaTitle: ['.....ww.....', '.....ww.....', '.....rr.....', '....rrrr....', '....rrrr....', '...rrrrrr...', '...rrrrrr...', '..rrrrrrrr..', '..rrrrrrrr..', '.wwwwwwwwww.', '.wwwwwwwwww.', '............'],
  helperTitle: ['............', '....w..w....', '....wwww....', '....rrrr....', '...wwwwww...', '..wwwwwwww..', '.wwwwwwwwww.', '.wwwwwwwwsw.', '.wwwwwwwssw.', '.wwwwwwsssw.', '..wwwwwwww..', '............'],
  bellEmote: ['............', '.....oo.....', '....oyyo....', '...oywyyo...', '...oywyyo...', '..oyyyyyyo..', '..oyyyyyyo..', '..oyyyyyyo..', '.oyyyyyyyyo.', '.oooooooooo.', '....oYYo....', '.....oo.....'],
  spawnGift: ['.oooooooooo.', '.orrryyrrro.', '.oooooooooo.', '...w....w...', '.w...ww...w.', '............', 'oooooooooooo', 'orrrryyrrrro', 'orrrryyrrrro', 'orrrryyrrrro', 'orrrryyrrrro', 'oooooooooooo'],
  spawnChimney: ['..wwwwwwww..', '.wwwwwwwwww.', 'onnnnnnnnnno', 'oooooooooooo', '.orrrorrrro.', '.oooooooooo.', '.ororrrorro.', '.oooooooooo.', '.orrrorrrro.', '.oooooooooo.', '.ororrrorro.', '.oooooooooo.'],
  koGifts: ['.....yy.....', '.y...yy...y.', '..y..yy..y..', '...yyyyyy...', '..yrryyrry..', 'yyyrryyrryyy', 'yyyyyyyyyyyy', '..yrryyrry..', '...yyyyyy...', '..y..yy..y..', '.y...yy...y.', '.....yy.....'],
  goalBlizzard: ['.w..........', 'www...wwww..', '.w.......ww.', 'wwwwwwwwwww.', '............', '..wwwwwwwww.', '.........ww.', '......wwww..', '..w.........', '.www..wwwww.', '..w.........', '............'],
  goalFireworks: ['.....y......', '.r...y...g..', '..r..y..g...', '...r.y.g....', '....ryg.....', 'yyyyywyyyyy.', '....gyr.....', '...g.y.r....', '..g..y..r...', '.g...y...r..', '.....y......', '............'],
}

const urls = new Map<string, string>()

/** The icon of Christmas effect `id` as an image URL, or null for anything else (its slot's icon stands). */
export const xmasIconUrl = (id: string): string | null => {
  const rows = ROWS[id as ArenaEffectId]
  if (!rows) return null
  let url = urls.get(id)
  if (url === undefined) urls.set(id, (url = fromStrings(rows, PALETTE).toDataURL()))
  return url
}
