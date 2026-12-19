/**
 * The API (`ROLE` unset, `index.ts`): migrations, the routes, the Discord bot and
 * the periodic jobs. It never re-simulates runs: the verifier does, in its own
 * process (`verifier.ts`).
 */
import { createClerkClient } from '@clerk/backend'
import { serve } from '@hono/node-server'
import { adminStore } from './admin'
import { arenaStore, createArenaRewards } from './arena'
import { coopBoardStore } from './coopBoards'
import { creatorStore } from './creators'
import { createApp } from './app'
import { bugReportStore, createBugReports, discordBugForum } from './bugReports'
import { clerkVerifier } from './auth'
import { coopBeta } from './coopBeta'
import { migrate, openPool, saveStore } from './db'
import { retrying } from './retrying'
import { createRibbons } from './challenge'
import { createChristmasSupport } from './christmasSupport'
import { createEra1Rewards } from './era1'
import { discordStore, startDiscord } from './discord'
import { discordLink } from './discordLink'
import { candyGoalStore } from './candyGoal'
import { presentGoalStore } from './communityGoals'
import { clawStore } from './claw'
import { chaletStore } from './christmasGifts'
import { cornerStore } from './corner'
import { safariStore } from './safari'
import { digStore } from './dig'
import { festivalStore } from './festival'
import { gemStore } from './gems'
import { stripeCheckout } from './stripe'
import { stripeDonate } from './stripeDonations'
import { friendStore } from './friends'
import { giftStore } from './gifts'
import { moderationStore } from './moderation'
import { patreonOAuth } from './patreon'
import { rankingStore } from './ranking'
import { discordStaffChannel, realmStore } from './realm'
import { staffDesk } from './staffDesk'
import { supporterStore } from './supporters'
import { suggestionStore } from './suggestions'
import { loadEnv } from './env'
import { errorReports } from './errors'
import { blockerWatch, healthPing, sideConnection, sideLink } from './lockWait'

const env = loadEnv()
const errors = errorReports(env.posthogKey)
const sql = await retrying('database', () => openPool(env.databaseUrl))
await retrying('migrations', () => migrate(sql, new URL('../migrations/', import.meta.url)))

// Two connections beside the pool's 10 (WAV-316), so neither waits for it: `/health`'s, kept open, and the one
// that reads who blocks a run's write waiting on a lock (`blockerWatch`), opened when needed and closed once idle.
// A query that outlives its deadline throws its connection away (`sideLink`), and the next ask opens another.
const health = sideLink(() => sideConnection(env.databaseUrl))
const diagnosis = sideLink(() => sideConnection(env.databaseUrl, 30))

const clerk = createClerkClient({ secretKey: env.clerkSecretKey })
// With STREAM_ENFORCE on, runs not streamed in time stay off the boards; off, the API only measures (`replayStream.ts`).
const ranking = rankingStore(sql, { streamEnforce: env.streamEnforce, watch: blockerWatch(diagnosis) })
// Chunks of runs that never reported, once an hour.
setInterval(() => void ranking.sweepChunks().catch((err) => console.error('chunk sweep failed', err)), 3600_000).unref()
// The player's Discord account: linking joins them to the server (with a gift); a donation that raises their tier updates their role.
const discord = discordLink(sql, clerk, env.discord)
void discord.settle().catch((err) => console.error('discord gifts settle failed', err))
const gifts = giftStore(sql)
// Invites that came due, and milestones reached, while no instance was counting.
void gifts.settle().catch((err) => console.error('invites settle failed', err))
// The Desafio do dia's ribbons, once a day closes (safe on every instance: each gift has a key per day).
createRibbons(ranking, gifts).start()
// Stored always; posted to #bug-reports when the bot is set up.
const bugReports = createBugReports({
  store: bugReportStore(sql),
  forum: env.discord ? discordBugForum({ ...env.discord, forumId: env.discordBugForumId }) : null,
  handleOf: async (userId) => (await ranking.profileName(userId))?.handle ?? null,
})
// The community Discord's bot: introduction gate, patch notes, daily posts, the idea review and the staff's tools (only with its env).
// New ideas wait for staff to approve them in #idea-review; without the bot they wait for the admin.
let bot: ReturnType<typeof startDiscord> | null = null
const suggestions = suggestionStore(sql, { onPosted: (idea) => bot?.reviewIdea(idea) })
if (env.discord) {
  bot = startDiscord(env.discord, {
    store: discordStore(sql),
    ranking,
    ideas: suggestions,
    desk: staffDesk(sql),
    bugs: bugReports,
    beta: env.posthogPersonalKey ? coopBeta(env.posthogPersonalKey) : null,
    openRouter: env.openRouter,
  })
}

// Natal 2026: Snom and the snowflake seal for patrons and whoever donated before the event, from the opening through the grace (keyed: safe on every instance).
const christmasSupport = createChristmasSupport(sql)
christmasSupport.start()

const supporters = supporterStore(sql, {
  onTierChange: (userId) => {
    void discord.syncRoles(userId)
    christmasSupport.changed(userId)
  },
})
// The OG Supporters' title and Discord role, for the OGs who don't have them yet (safe on every boot and instance).
void supporters.ogGifts().catch((err) => console.error('og gifts failed', err))
void discord.settleOg().catch((err) => console.error('discord OG roles failed', err))

// The Arena's ranked seasons: once one ends, its titles go out (safe on every instance: each gift has a key per season).
const arena = arenaStore(sql)
createArenaRewards(arena).start()

// The Era 1 Hall da Fama: a day after Temporada 1 opens, its boards' top get their titles and frames (keys per tier: safe on every instance).
const coop = coopBoardStore(sql)
createEra1Rewards(sql, [ranking, coop]).start()

// Realm reports and creator requests go to the staff's #mod-chat when the bot is set up (stored either way).
const staffChannel = env.discord ? discordStaffChannel(env.discord) : null
const realm = realmStore(sql, { staff: staffChannel })

const app = createApp({
  store: saveStore(sql),
  ranking,
  friends: friendStore(sql),
  gifts,
  verify: clerkVerifier(env),
  donate: env.stripeSecretKey ? stripeDonate(env.stripeSecretKey) : null,
  gems: gemStore(sql),
  gemCheckout: env.stripeSecretKey ? stripeCheckout(env.stripeSecretKey) : null,
  supporters,
  festival: festivalStore(sql),
  candyGoal: candyGoalStore(sql),
  presentGoal: presentGoalStore(sql),
  discord,
  suggestions,
  bugReports,
  admin: adminStore(sql, clerk, env.adminEmails),
  creators: creatorStore(sql, { staff: staffChannel }),
  moderation: moderationStore(sql),
  arena,
  coop,
  realm,
  claw: clawStore(sql, { closed: realm.closedIn, earn: realm.earn }),
  safari: safariStore(sql, { closed: realm.closedIn, earn: realm.earn }),
  dig: digStore(sql, { closed: realm.closedIn, earn: realm.earn }),
  corner: cornerStore(sql, { closed: realm.closedIn }),
  chalet: chaletStore(sql, { earn: realm.earn }),
  arenaReportSecret: env.arenaReportSecret,
  patreon: env.patreon ? patreonOAuth(env.patreon) : null,
  webhooks: {
    stripeSecret: env.stripeWebhookSecret,
    stripePaymentLink: env.stripePaymentLink,
    abacatePaySecret: env.abacatePayWebhookSecret,
    patreonSecret: env.patreonWebhookSecret,
    patreonCurrency: env.patreonCurrency,
  },
  allowedOrigin: env.allowedOrigin,
  ping: healthPing(health),
  report: errors.report,
  revenue: errors.revenue,
})

const server = serve({ fetch: app.fetch, port: env.port }, (info) => console.log(`api listening on :${info.port}`))

/**
 * Swarm kills the container 10 s after SIGTERM (its stop grace period), so the
 * shutdown fits in that: stop taking connections and keep dropping idle
 * keep-alive ones (Traefik reuses them, so `close` alone waited until the kill),
 * give requests in flight `drainMs`, then end the pool, which lets the queries
 * already sent finish and closes each connection cleanly. A connection cut with
 * a query half sent (postgres.js sends a parameterized query in two steps
 * without `prepare`) leaves its pooler backend mid-statement, and that
 * backend's 2-minute statement timer later cancels whoever it serves next.
 */
const STOP = { drainMs: 4000, poolSeconds: 3, hardMs: 9500 } as const
let stopping = false
const shutdown = () => {
  if (stopping) return
  stopping = true
  setTimeout(() => process.exit(0), STOP.hardMs).unref()
  const http = 'closeIdleConnections' in server ? server : null
  const idle = setInterval(() => http?.closeIdleConnections(), 250)
  const closed = new Promise<void>((resolve) => server.close(() => resolve()))
  const drained = new Promise<void>((resolve) => setTimeout(resolve, STOP.drainMs).unref())
  void Promise.race([closed, drained])
    .then(() => {
      clearInterval(idle)
      http?.closeAllConnections()
      return Promise.all([sql.end({ timeout: STOP.poolSeconds }), health.end(), diagnosis.end(), errors.flush()])
    })
    .finally(() => process.exit(0))
}
process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
