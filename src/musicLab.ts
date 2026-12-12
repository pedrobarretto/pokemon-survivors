/**
 * What `scripts/music.mjs` loads in a headless browser to listen to the
 * scores and measure them: the synth's offline render (`renderScore`), the
 * themes and their notation. Never imported by the game.
 */
export { THEMES } from './data/music'
export { renderScore } from './engine/music'
export { noteToMidi, parseTrack, STEPS_PER_BAR, voicesOf } from './engine/score'
