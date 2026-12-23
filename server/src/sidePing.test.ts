import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

// `/health`'s ping against a database that logs in and never answers, then goes down, then comes back (WAV-316):
// run in a process of its own (`sidePing.child.ts`), so a rejection nobody handled ends that process and fails here.
describe("/health's side connection", () => {
  it('answers false on time while the database is mute or down, never ends the process, and answers true once it is back', () => {
    const child = spawnSync(process.execPath, ['--import', 'tsx', fileURLToPath(new URL('./sidePing.child.ts', import.meta.url))], {
      cwd: fileURLToPath(new URL('..', import.meta.url)),
      encoding: 'utf8',
      timeout: 30_000,
    })
    expect(child.stderr).toBe('')
    expect(child.status).toBe(0)
    const seen = JSON.parse(child.stdout.trim().split('\n').at(-1) ?? '{}')
    expect(seen.answering.ok).toBe(true)
    for (const step of [seen.mute, seen.down, seen.stillMute, ...seen.muteAgain, ...seen.together]) {
      expect(step.ok).toBe(false)
      expect(step.ms).toBeLessThan(1500)
    }
    // Back on the same connection it left: true again, at once.
    expect(seen.back.ok).toBe(true)
    expect(seen.backAgain.ok).toBe(true)
    // A connection at a time: each mute ping's is thrown away (closed) before the next opens, the first reuses the one that answered, and the ones asked together share one.
    expect(seen.openWhileMute).toBe(0)
    expect(seen.openedWhileMute).toBe(4)
    expect(seen.last.ok).toBe(true)
  }, 40_000)
})
