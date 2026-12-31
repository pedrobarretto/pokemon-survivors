#!/usr/bin/env node
/**
 * Listens to the game's music from a terminal: renders themes (`THEMES` in
 * `src/data/music.ts`) to WAV files with the game's own synth
 * (`renderScore` in `src/engine/music.ts`, on an OfflineAudioContext in
 * headless Chromium) and prints what a score reads like: its length, how loud
 * it plays (overall and four bars at a time), and where two voices rub (a
 * semitone apart at the same time).
 *
 *   npm run music -- lobbyChristmas chalet     those themes, two loops each, into music-out/
 *   npm run music -- --all                     every theme
 *   npm run music -- --loops=1 --out=dir menu  one loop, into dir
 *   npm run music -- --report kyurem           the score's report only: nothing rendered
 *   npm run music -- --mix chalet              each voice's level on its own too, as a phone's speaker gives it (above 500 Hz)
 *
 * Needs `npx playwright install chromium`.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { build } from 'vite'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const cache = join(root, 'node_modules', '.cache', 'music')
const args = process.argv.slice(2)
const flag = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3)
const has = (name) => args.includes(`--${name}`)
const loops = Number(flag('loops') ?? 2)
const outDir = resolve(flag('out') ?? join(root, 'music-out'))
const RATE = 44_100
const ORIGIN = 'http://music.lab'

/** Bundles the lab (`src/musicLab.ts`) once, so the page runs the game's own synth. */
const bundle = async () => {
  await build({
    publicDir: false,
    configFile: false,
    logLevel: 'warn',
    root,
    build: { outDir: cache, emptyOutDir: true, minify: false, target: 'es2022', lib: { entry: join(root, 'src/musicLab.ts'), formats: ['es'], fileName: () => 'lab.js' } },
  })
  return readFileSync(join(cache, 'lab.js'), 'utf8')
}

/** 16-bit mono WAV of `samples` (floats), scaled so its peak sits at `peak`. */
const wav = (samples, peak = 0.89) => {
  let top = 0
  for (const v of samples) top = Math.max(top, Math.abs(v))
  const gain = top > 0 ? peak / top : 1
  const out = Buffer.alloc(44 + samples.length * 2)
  out.write('RIFF', 0)
  out.writeUInt32LE(36 + samples.length * 2, 4)
  out.write('WAVEfmt ', 8)
  out.writeUInt32LE(16, 16)
  out.writeUInt16LE(1, 20)
  out.writeUInt16LE(1, 22)
  out.writeUInt32LE(RATE, 24)
  out.writeUInt32LE(RATE * 2, 28)
  out.writeUInt16LE(2, 32)
  out.writeUInt16LE(16, 34)
  out.write('data', 36)
  out.writeUInt32LE(samples.length * 2, 40)
  samples.forEach((v, i) => out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v * gain)) * 32767), 44 + i * 2))
  return out
}

const db = (v) => (v > 0 ? (20 * Math.log10(v)).toFixed(1) : '-inf')
const rms = (samples, from = 0, to = samples.length) => {
  let sum = 0
  for (let i = from; i < to; i++) sum += samples[i] * samples[i]
  return Math.sqrt(sum / Math.max(1, to - from))
}

const NOTE = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B']
const name = (midi) => `${NOTE[midi % 12]}${Math.floor(midi / 12) - 1}`

/** Where two pitched voices sound a semitone apart (any octave) at once, for `min` sixteenths or more. */
const rubs = (score, min = 2) => {
  const found = []
  const voices = Object.keys(score.notes).filter((v) => v !== 'drums')
  // A bell is struck and dies away: it only rubs for the first beat of its note.
  const span = (voice, n) => (voice === 'bells' ? Math.min(n.len, 4) : n.len)
  voices.forEach((a, i) => {
    for (const b of voices.slice(i + 1)) {
      for (const x of score.notes[a]) {
        for (const y of score.notes[b]) {
          const from = Math.max(x.at, y.at)
          const over = Math.min(x.at + span(a, x), y.at + span(b, y)) - from
          const apart = Math.abs(x.midi - y.midi) % 12
          if (over >= min && (apart === 1 || apart === 11)) found.push({ bar: Math.floor(from / score.bar) + 1, step: from % score.bar, a, b, notes: `${name(x.midi)} / ${name(y.midi)}`, sixteenths: over })
        }
      }
    }
  })
  return found.sort((p, q) => p.bar - q.bar || p.step - q.step)
}

/** `samples` as a small speaker plays them: a one-pole high-pass at `hz`. */
const highPass = (samples, hz = 500) => {
  const a = 1 / (1 + (2 * Math.PI * hz) / RATE)
  const out = new Float32Array(samples.length)
  for (let i = 1; i < samples.length; i++) out[i] = a * (out[i - 1] + samples[i] - samples[i - 1])
  return out
}

const code = await bundle()
const browser = await chromium.launch()
const page = await browser.newPage()
await page.route(`${ORIGIN}/**`, (route) =>
  route.request().url().endsWith('/lab.js') ? route.fulfill({ contentType: 'text/javascript', body: code }) : route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>music</title>' }),
)
await page.goto(`${ORIGIN}/`)

const all = await page.evaluate(async () => Object.keys((await import('/lab.js')).THEMES))
const ids = has('all') ? all : args.filter((a) => !a.startsWith('--'))
const unknown = ids.filter((id) => !all.includes(id))
if (ids.length === 0 || unknown.length > 0) {
  console.error(unknown.length > 0 ? `No such theme: ${unknown.join(', ')}` : 'Which themes? Name them, or --all.')
  console.error(`Themes: ${all.join(', ')}`)
  await browser.close()
  process.exit(1)
}
if (!has('report')) mkdirSync(outDir, { recursive: true })

for (const id of ids) {
  const score = await page.evaluate(async (id) => {
    const lab = await import('/lab.js')
    const s = lab.THEMES[id]
    const notes = {}
    for (const voice of lab.voicesOf(s)) notes[voice] = lab.parseTrack(s.tracks[voice]).notes.map((n) => ({ at: n.at, len: n.len, sym: n.sym, midi: lab.noteToMidi(n.sym) }))
    return { bpm: s.bpm, bar: s.bar ?? lab.STEPS_PER_BAR, steps: lab.parseTrack(s.tracks.lead).length, notes }
  }, id)
  const seconds = (score.steps * 15) / score.bpm
  const pitched = Object.entries(score.notes).filter(([voice]) => voice !== 'drums')
  const range = pitched.map(([voice, notes]) => {
    const midis = notes.map((n) => n.midi)
    return midis.length > 0 ? `${voice} ${name(Math.min(...midis))}-${name(Math.max(...midis))}` : `${voice} -`
  })
  console.log(`\n${id}: ${score.steps / score.bar} bars of ${score.bar}, ${score.bpm} bpm, ${seconds.toFixed(1)} s a loop`)
  console.log(`  range  ${range.join(', ')}`)
  const found = rubs(score)
  console.log(found.length === 0 ? '  rubs   none' : `  rubs   ${found.length}`)
  for (const r of found) console.log(`    bar ${r.bar} step ${r.step}: ${r.a} ${r.notes} ${r.b}, ${r.sixteenths} sixteenths`)
  if (has('report')) continue
  /** The theme rendered `loops` times; `solo`: with every other voice silent. */
  const render = async (loops, solo = null) => {
    const b64 = await page.evaluate(
      async ([id, loops, rate, solo]) => {
        const lab = await import('/lab.js')
        const s = lab.THEMES[id]
        const tracks = solo ? Object.fromEntries(lab.voicesOf(s).map((v) => [v, v === solo || (v === 'lead' && solo !== 'lead') ? s.tracks[v] : undefined]).filter(([, t]) => t)) : s.tracks
        // The lead sets the song's length: silent, it's one long rest.
        if (solo && solo !== 'lead') tracks.lead = [`r:${lab.parseTrack(s.tracks.lead).length}`]
        for (const v of ['harmony', 'bass', 'drums']) tracks[v] ??= []
        const buffer = await lab.renderScore({ ...s, tracks }, loops, 1.5, rate)
        const bytes = new Uint8Array(buffer.getChannelData(0).buffer)
        let text = ''
        for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
        return btoa(text)
      },
      [id, loops, RATE, solo],
    )
    const raw = Buffer.from(b64, 'base64')
    return new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4)
  }
  const samples = await render(loops)
  let peak = 0
  for (const v of samples) peak = Math.max(peak, Math.abs(v))
  const loopLen = Math.round(seconds * RATE)
  const barLen = loopLen / (score.steps / score.bar)
  const phrases = []
  for (let from = 0; from < loopLen - 1; from += barLen * 4) phrases.push(db(rms(samples, Math.round(from), Math.round(Math.min(loopLen, from + barLen * 4)))))
  console.log(`  level  peak ${db(peak)} dB, rms ${db(rms(samples, 0, loopLen))} dB${loops > 1 ? `, second loop ${db(rms(samples, loopLen, loopLen * 2))} dB` : ''}`)
  console.log(`  by 4   ${phrases.join(' ')}`)
  if (has('mix')) {
    const levels = []
    for (const voice of Object.keys(score.notes)) levels.push(`${voice} ${db(rms(highPass(await render(1, voice)), 0, loopLen))}`)
    console.log(`  mix    ${levels.join(', ')} dB (above 500 Hz)`)
  }
  const file = join(outDir, `${id}.wav`)
  writeFileSync(file, wav(samples))
  console.log(`  wrote  ${file}`)
}

await browser.close()
