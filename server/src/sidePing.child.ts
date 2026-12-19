/**
 * Run on its own by `sidePing.test.ts` (`node --import tsx`), so a rejection
 * nobody handled ends this process, not the test runner: `/health`'s ping
 * against `fakePostgres` while it answers, goes mute, goes down and comes
 * back. Prints one JSON line of what each step answered; exits 0 when done.
 */
import { fakePostgres } from './fakePostgres'
import { healthPing, sideConnection, sideLink } from './lockWait'

const MS = 500
const fake = await fakePostgres()
const link = sideLink(() => sideConnection(`postgres://test:test@127.0.0.1:${fake.port}/test`))
const ping = healthPing(link, MS)
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const timed = async () => {
  const at = Date.now()
  const ok = await ping()
  return { ok, ms: Date.now() - at }
}

const answering = await timed()
// It goes mute, and down the moment a ping gave up on it: whatever the ping left behind must not end this process.
fake.set('mute')
const mute = await timed()
await fake.stop()
await pause(1500)
const down = await timed()
// It comes back, mute at first, then answering on the same connection: the ping must not stay false.
await fake.start()
const stillMute = await timed()
fake.set('answer')
const back = await timed()
const backAgain = await timed()
// Mute again, health checks one after another and at once: none may stack a query or a connection.
fake.set('mute')
const before = fake.opened()
const muteAgain: { ok: boolean; ms: number }[] = []
for (let i = 0; i < 4; i++) {
  await pause(50)
  muteAgain.push(await timed())
}
await pause(50)
const together = await Promise.all(Array.from({ length: 6 }, () => timed()))
await pause(100)
const openWhileMute = fake.open()
const openedWhileMute = fake.opened() - before
fake.set('answer')
const last = await timed()
await link.end()
console.log(JSON.stringify({ answering, mute, down, stillMute, back, backAgain, muteAgain, together, openWhileMute, openedWhileMute, last }))
process.exit(0)
