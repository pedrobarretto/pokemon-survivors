import { fromStrings, lazy } from '../engine/pixelart'

/** The Quick Incubator as a small icon (a glass incubator with an egg inside and a bolt on its base), for the gifts that bring one. */
const QUICK = [
  '....oooooo....',
  '...ogggggwo...',
  '..ogg....gwo..',
  '..og..ee..go..',
  '..og.eeye.go..',
  '..og.eyee.go..',
  '..og.eeee.go..',
  '..og..ee..go..',
  '.oooooooooooo.',
  '.ommmmbbmmmmo.',
  '.ommmbbmmmmmo.',
  '.ommmmbbmmmmo.',
  '.oddddbddddo..',
  '..oooooooooo..',
]

export const quickIcon = lazy(() => fromStrings(QUICK, { o: '#283050', g: '#a8d8f8', w: '#ffffff', e: '#fff6dc', y: '#f8c030', m: '#5870c8', d: '#304890', b: '#fff088' }).toDataURL())
