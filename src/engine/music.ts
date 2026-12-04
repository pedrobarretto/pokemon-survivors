import { THEMES, type ThemeId } from '../data/music'
import { healthy, musicOutput, onAudioRunning } from './audio'
import { isDrum, midiToFreq, noteToMidi, parseTrack, voicesOf, type Drum, type Duty, type Score, type Voice } from './score'

/**
 * Chiptune music player: two pulse channels, a triangle bass and a noise kit
 * (and, for the scores that ask, a voice of struck bells), synthesized live on
 * WebAudio from the scores in `data/music.ts` (no audio files).
 *
 * The shell calls `playTheme` with whatever the current screen wants (every
 * frame is fine) and `duckMusic` while paused. Nothing plays before the first
 * user gesture: the choice is remembered and starts once audio unlocks.
 */

/** Seconds of overlap when one theme hands over to another. */
const FADE = 0.8
/** The scheduler wakes every TICK_MS and books notes LOOKAHEAD seconds ahead (the "two clocks" pattern). */
const TICK_MS = 25
const LOOKAHEAD = 0.15
/** Music level while the game is paused. */
const DUCK_LEVEL = 0.3

/** Per-channel envelope: peak gain, sustain fraction, decay time constant and how much of the note length sounds. */
const CHANNELS = {
  lead: { gain: 0.2, sustain: 0.7, decay: 0.15, gate: 0.92 },
  harmony: { gain: 0.1, sustain: 0.5, decay: 0.1, gate: 0.85 },
  bass: { gain: 0.42, sustain: 0.85, decay: 0.2, gate: 0.8 },
} as const satisfies Record<Exclude<Voice, 'drums'>, { gain: number; sustain: number; decay: number; gate: number }>

/**
 * The bells: a struck tone that rings out by itself, however long its note is
 * written (a longer note only rings a little longer). `ring`: the seconds a
 * quarter note takes to fall to a third; `shine`: the level of the partial two
 * octaves up, which dies three times as fast and is left out above `shineTop`
 * Hz; `soft`: above this pitch (Hz) a bell is struck softer the higher it is,
 * so the top octave glints instead of piercing; `echo`: how much of it the
 * lead's echo takes.
 */
const BELL = { gain: 0.15, ring: 0.26, shine: 0.3, shineTop: 2400, soft: 1200, echo: 0.6 } as const

/** Filtered noise bursts; the kick adds a falling triangle thump, the sleigh bells their ringing partials. */
const KIT = {
  k: { filter: 'lowpass', freq: 900, gain: 0.45, decay: 0.07 },
  s: { filter: 'bandpass', freq: 1800, gain: 0.32, decay: 0.12 },
  h: { filter: 'highpass', freq: 7000, gain: 0.1, decay: 0.03 },
  o: { filter: 'highpass', freq: 6000, gain: 0.1, decay: 0.22 },
  j: { filter: 'highpass', freq: 5200, gain: 0.07, decay: 0.1 },
} as const satisfies Record<Drum, { filter: BiquadFilterType; freq: number; gain: number; decay: number }>

/** The sleigh bells' ring over their noise: a few high partials out of tune with each other (Hz), each at `gain`, gone in `decay` seconds (longer than the rattle, or it reads as a hi-hat). */
const JINGLE = { partials: [2890, 4170, 5630, 7350], gain: 0.026, decay: 0.3 } as const

type Event = { voice: Voice | 'bells'; sym: string; len: number }

/** A score flattened into one event list per sixteenth, ready for the scheduler. */
type Song = { stepDur: number; steps: Event[][]; duty: Score['duty'] }

/** Context-bound resources, built once audio runs. `meter` sits between the duck and the bus, for the radio's equalizer (`musicLevels`). */
type Kit = { ctx: BaseAudioContext; duck: GainNode; meter: AnalyserNode; waves: Record<Duty, PeriodicWave>; noise: AudioBuffer }

/** A song on its way out: its own gain (the crossfade) and the lead's echo. */
type Stage = { song: Song; out: GainNode; echo: DelayNode }

/** `loops`: how many times the theme came back to its first step since it started (the radio moves on after a few, `src/radio.ts`). */
type Playing = Stage & { id: ThemeId; step: number; time: number; loops: number }

let wanted: ThemeId | null = null
let ducked = false
let kit: Kit | null = null
let playing: Playing | null = null
let timer: ReturnType<typeof setInterval> | null = null
const songs = new Map<ThemeId, Song>()

const compile = (score: Score): Song => {
  const total = parseTrack(score.tracks.lead).length
  const steps: Event[][] = Array.from({ length: total }, () => [])
  for (const voice of voicesOf(score)) {
    for (const n of parseTrack(score.tracks[voice] ?? []).notes) steps[n.at % total]!.push({ voice, sym: n.sym, len: n.len })
  }
  return { stepDur: 60 / score.bpm / 4, steps, duty: score.duty }
}

const song = (id: ThemeId) => {
  let s = songs.get(id)
  if (!s) songs.set(id, (s = compile(THEMES[id])))
  return s
}

/** Band-limited pulse wave (Fourier series), the NES/GB square channel sound. */
const pulseWave = (ctx: BaseAudioContext, duty: Duty) => {
  const real = new Float32Array(48)
  const imag = new Float32Array(48)
  for (let n = 1; n < real.length; n++) {
    real[n] = Math.sin(2 * Math.PI * n * duty) / (Math.PI * n)
    imag[n] = (1 - Math.cos(2 * Math.PI * n * duty)) / (Math.PI * n)
  }
  return ctx.createPeriodicWave(real, imag)
}

const createKit = (ctx: BaseAudioContext, bus: AudioNode, level = ducked ? DUCK_LEVEL : 1): Kit => {
  const duck = ctx.createGain()
  duck.gain.value = level
  const meter = ctx.createAnalyser()
  meter.fftSize = 64
  meter.smoothingTimeConstant = 0.6
  duck.connect(meter).connect(bus)
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  return { ctx, duck, meter, noise, waves: { 0.125: pulseWave(ctx, 0.125), 0.25: pulseWave(ctx, 0.25), 0.5: pulseWave(ctx, 0.5) } }
}

const gainNode = (ctx: BaseAudioContext, value: number) => {
  const g = ctx.createGain()
  g.gain.value = value
  return g
}

/** PMD-style vibrato that fades in on held notes. */
const vibrato = (ctx: BaseAudioContext, osc: OscillatorNode, freq: number, t: number, end: number) => {
  const lfo = ctx.createOscillator()
  const depth = ctx.createGain()
  lfo.frequency.value = 5.5
  depth.gain.setValueAtTime(0, t + 0.15)
  depth.gain.linearRampToValueAtTime(freq * 0.008, t + 0.4)
  lfo.connect(depth).connect(osc.frequency)
  lfo.start(t)
  lfo.stop(end + 0.15)
}

const drum = (k: Kit, out: AudioNode, sym: Drum, t: number) => {
  const spec = KIT[sym]
  const src = k.ctx.createBufferSource()
  const filter = k.ctx.createBiquadFilter()
  const env = k.ctx.createGain()
  src.buffer = k.noise
  filter.type = spec.filter
  filter.frequency.value = spec.freq
  env.gain.setValueAtTime(spec.gain, t)
  env.gain.setTargetAtTime(0, t, spec.decay / 3)
  src.connect(filter).connect(env).connect(out)
  src.start(t, Math.random() * 0.5)
  src.stop(t + spec.decay * 2)
  if (sym === 'j') {
    for (const freq of JINGLE.partials) {
      const ring = k.ctx.createOscillator()
      const rEnv = k.ctx.createGain()
      // No two shakes ring quite alike.
      ring.frequency.value = freq * (0.97 + Math.random() * 0.06)
      rEnv.gain.setValueAtTime(JINGLE.gain, t)
      rEnv.gain.exponentialRampToValueAtTime(0.0005, t + JINGLE.decay)
      ring.connect(rEnv).connect(out)
      ring.start(t)
      ring.stop(t + JINGLE.decay)
    }
  }
  if (sym !== 'k') return
  const thump = k.ctx.createOscillator()
  const tEnv = k.ctx.createGain()
  thump.type = 'triangle'
  thump.frequency.setValueAtTime(160, t)
  thump.frequency.exponentialRampToValueAtTime(45, t + 0.08)
  tEnv.gain.setValueAtTime(0.6, t)
  tEnv.gain.exponentialRampToValueAtTime(0.001, t + 0.12)
  thump.connect(tEnv).connect(out)
  thump.start(t)
  thump.stop(t + 0.12)
}

/** One struck bell: a triangle body and a quick shine two octaves up, under an envelope that only falls. */
const bell = (k: Kit, p: Stage, freq: number, len: number, t: number) => {
  const ring = BELL.ring * Math.min(2, Math.max(0.6, len / 4))
  const end = t + ring * 6
  const env = k.ctx.createGain()
  env.gain.setValueAtTime(0, t)
  env.gain.linearRampToValueAtTime(BELL.gain * Math.min(1, Math.sqrt(BELL.soft / freq)), t + 0.003)
  env.gain.setTargetAtTime(0, t + 0.003, ring)
  const body = k.ctx.createOscillator()
  body.type = 'triangle'
  body.frequency.value = freq
  body.connect(env)
  body.start(t)
  body.stop(end)
  if (freq <= BELL.shineTop) {
    const shine = k.ctx.createOscillator()
    const sEnv = k.ctx.createGain()
    shine.frequency.value = freq * 4
    sEnv.gain.setValueAtTime(BELL.shine, t)
    sEnv.gain.setTargetAtTime(0, t, ring / 3)
    shine.connect(sEnv).connect(env)
    shine.start(t)
    shine.stop(end)
  }
  env.connect(p.out)
  env.connect(gainNode(k.ctx, BELL.echo)).connect(p.echo)
}

const note = (k: Kit, p: Stage, e: Event, t: number) => {
  if (e.voice === 'drums') return isDrum(e.sym) && drum(k, p.out, e.sym, t)
  const midi = noteToMidi(e.sym)
  if (midi === null) return
  const freq = midiToFreq(midi)
  if (e.voice === 'bells') return bell(k, p, freq, e.len, t)
  const spec = CHANNELS[e.voice]
  const end = t + e.len * p.song.stepDur * spec.gate
  const osc = k.ctx.createOscillator()
  if (e.voice === 'bass') osc.type = 'triangle'
  else osc.setPeriodicWave(k.waves[p.song.duty[e.voice]])
  osc.frequency.value = freq
  const env = k.ctx.createGain()
  env.gain.setValueAtTime(0, t)
  env.gain.linearRampToValueAtTime(spec.gain, t + 0.006)
  env.gain.setTargetAtTime(spec.gain * spec.sustain, t + 0.006, spec.decay)
  env.gain.setTargetAtTime(0, end, 0.02)
  osc.connect(env).connect(p.out)
  if (e.voice === 'lead') {
    env.connect(p.echo)
    if (end - t > 0.3) vibrato(k.ctx, osc, freq, t, end)
  }
  osc.start(t)
  osc.stop(end + 0.15)
}

/** Books every note that starts within the lookahead window. */
const schedule = () => {
  const p = playing
  if (!p || !kit || kit.ctx.state !== 'running' || !healthy(kit.ctx)) return
  const now = kit.ctx.currentTime
  // Throttled background timers or a suspended context leave us behind: skip ahead instead of bursting (a NaN start too).
  if (!(p.time >= now)) p.time = now + 0.02
  while (p.time < now + LOOKAHEAD) {
    for (const e of p.song.steps[p.step]!) note(kit, p, e, p.time)
    p.time += p.song.stepDur
    p.step = (p.step + 1) % p.song.steps.length
    if (p.step === 0) p.loops++
  }
}

/** Sets a song up to play from `now`, fading in over `fade` seconds (0: at full level at once). */
const stage = (k: Kit, s: Song, now: number, fade: number): Stage => {
  const out = k.ctx.createGain()
  out.gain.setValueAtTime(fade > 0 ? 0 : 1, now)
  if (fade > 0) out.gain.linearRampToValueAtTime(1, now + fade)
  out.connect(k.duck)
  // A dotted-eighth echo on the lead gives the dry square some room.
  const echo = k.ctx.createDelay(1)
  echo.delayTime.value = s.stepDur * 3
  echo.connect(gainNode(k.ctx, 0.3)).connect(echo)
  echo.connect(gainNode(k.ctx, 0.2)).connect(out)
  return { song: s, out, echo }
}

const start = (k: Kit, id: ThemeId, now: number): Playing => ({ ...stage(k, song(id), now, FADE), id, step: 0, time: now + 0.05, loops: 0 })

const fadeOut = (p: Playing, now: number) => {
  p.out.gain.cancelScheduledValues(now)
  p.out.gain.setValueAtTime(p.out.gain.value, now)
  p.out.gain.linearRampToValueAtTime(0, now + FADE)
  setTimeout(() => p.out.disconnect(), (FADE + 2) * 1000)
}

const sync = () => {
  const out = musicOutput()
  if (!out || playing?.id === wanted) return
  const k = (kit ??= createKit(out.ctx, out.bus))
  const now = k.ctx.currentTime
  if (playing) fadeOut(playing, now)
  playing = wanted ? start(k, wanted, now) : null
  if (playing && !timer) timer = setInterval(schedule, TICK_MS)
  if (!playing && timer) {
    clearInterval(timer)
    timer = null
  }
  schedule()
}

onAudioRunning(sync)

/**
 * Crossfades to a theme; `null` fades the music out. Idempotent, so the shell
 * can call it every frame. Before the first user gesture it only remembers the
 * choice, and the theme starts as soon as audio unlocks.
 */
export const playTheme = (id: ThemeId | null) => {
  if (id === wanted) return
  wanted = id
  sync()
}

/** Theme actually sounding (null before audio unlocks). */
export const currentTheme = () => playing?.id ?? null

/** Whole loops the sounding theme has played since it started (0 before audio unlocks). */
export const loopsPlayed = () => playing?.loops ?? 0

/** Seconds one loop of the sounding theme lasts (0 before audio unlocks). */
export const loopSeconds = () => (playing ? playing.song.stepDur * playing.song.steps.length : 0)

/** Sixteenths `renderScore` books at a time. */
const RENDER_STEPS = 32

/**
 * A score played `loops` times through and rendered to a buffer, off the
 * clock, by the same synth as the live player, with `tail` seconds for the
 * last notes to ring out. Nothing in the game calls it: it's how a score is
 * listened to and measured from a script (`scripts/music.mjs`).
 */
export const renderScore = (score: Score, loops = 1, tail = 1.5, sampleRate = 44_100): Promise<AudioBuffer> => {
  const s = compile(score)
  const total = s.steps.length * loops
  const ctx = new OfflineAudioContext(1, Math.ceil((s.stepDur * total + tail) * sampleRate), sampleRate)
  const k = createKit(ctx, ctx.destination, 1)
  const p = stage(k, s, 0, 0)
  const first = 0.05
  // Booked a stretch at a time, as the live scheduler does: a graph holding every note of the song renders many times slower.
  const book = (from: number) => {
    const to = Math.min(total, from + RENDER_STEPS)
    for (let i = from; i < to; i++) {
      for (const e of s.steps[i % s.steps.length]!) note(k, p, e, first + i * s.stepDur)
    }
    if (to < total) void ctx.suspend(first + to * s.stepDur - 0.03).then(() => (book(to), ctx.resume()))
  }
  book(0)
  return ctx.startRendering()
}

/** The equalizer's bins, refilled in place on each call (no allocation): 32 levels 0..255, low to high. */
const levels = new Uint8Array(32)

/** The music's spectrum right now, from the meter on its bus (the radio's equalizer); null while nothing sounds. */
export const musicLevels = (): Uint8Array | null => {
  if (!kit || !playing || kit.ctx.state !== 'running') return null
  kit.meter.getByteFrequencyData(levels)
  return levels
}

/** Lowers the music (pause menus) or brings it back. */
export const duckMusic = (on: boolean) => {
  if (on === ducked) return
  ducked = on
  if (kit && healthy(kit.ctx)) kit.duck.gain.setTargetAtTime(on ? DUCK_LEVEL : 1, kit.ctx.currentTime, 0.15)
}

export type { ThemeId }
