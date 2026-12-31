import { Hono, type Context } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { cors } from 'hono/cors'
import { createMiddleware } from 'hono/factory'
import { logger } from 'hono/logger'
import { parseAdminGift, parseAdminQuery } from '../../src/game/admin'
import { parseArenaResult } from '../../src/game/arenaRank'
import { parseBugReport } from '../../src/game/bugReport'
import { challengeOpen } from '../../src/game/challenge'
import { cosmeticPrice, isCosmeticId } from '../../src/data/cosmetics'
import { parseTeamSize } from '../../src/game/coopBoard'
import { parseDonation } from '../../src/data/donations'
import { isGemMarket, isGemPackId, packGemsOn, packPrice, type GemMarket } from '../../src/data/gems'
import { isPollOptionOf, type PollKind } from '../../src/data/supporters'
import { brasiliaDay, isDayKey } from '../../src/game/day'
import { parseDonationAmount } from '../../src/game/festival'
import { bundleOnSale, isFree, marketAllowed, onSale, type GemBuyResponse } from '../../src/game/gems'
import { isBundleId } from '../../src/data/lookBundles'
import { isDifficulty } from '../../src/game/difficulty'
import { christmasAt } from '../../src/game/christmas'
import { halloweenAt } from '../../src/game/halloween'
import { parseHandlePrefix, parsePresenceUpdate, parseRoomCode } from '../../src/game/friends'
import { parseSaveData } from '../../src/game/meta'
import { pushBuild } from '../../src/game/sync'
import { outbreakAt } from '../../src/game/outbreak'
import { ultraAt } from '../../src/game/ultraWeek'
import { isRecord } from '../../src/game/parse'
import type { LooksResponse } from '../../src/net/looks'
import type { ClawInserted as ClawInsertedBody, ClawState, CornerRedeemed, CornerSpun, CornerState, CornerSwept, DigStarted as DigStartedBody, DigState, ErrandClaimed, GameClaimed, RealmBook, RealmCities, RealmFriends, RealmMe, RealmSettings, SafariActed, SafariStarted as SafariStartedBody, SafariState } from '../../src/net/realmApi'
import { coinsFor, gameOpen, isMinigameId } from '../../src/data/minigames'
import { scoreFits } from '../../src/realm/games/scoreChecks'
import type { DeedsAnswer, IdentityRequest } from '../../src/net/realmRelay'
import { parseRealmModeration } from '../../src/realm/moderation'
import { isGameBoardPeriod, type GameBoard } from '../../src/realm/boards'
import { isBoardMetric, isBoardPeriod, isPlayable, isRunMode, parseDisplayName, parseHandle, parseRunResult } from '../../src/game/ranking'
import { parseReplay, RULES_VERSION, rulesStanding } from '../../src/game/replay'
import { parseChunk } from '../../src/game/replayStream'
import { BUSY, busyStatus } from '../../src/net/busy'
import { isLockTimeout, runTurns } from './lockWait'
import { banGated, parseModeration, parseReport } from '../../src/game/reports'
import { CREATOR_REVIEWS, parseCreatorRequest } from '../../src/net/creatorTag'
import { parseCode } from '../../src/game/supporters'
import { isSuggestionSort, isSuggestionStatus, isVote, parseSuggestionDraft } from '../../src/game/suggestions'
import type { AdminStore } from './admin'
import type { CreatorRefusal, CreatorStore, ReviewRefusal } from './creators'
import { ARENA_PAGES, parseAbandonedReport, parseArenaReport, shownSeason, verifyArenaSignature, type ArenaStore } from './arena'
import type { Verify } from './auth'
import type { BugReports } from './bugReports'
import { coopListing, legendsVouched, parseCoopReport, type CoopBoardStore } from './coopBoards'
import type { SaveStore } from './db'
import type { DiscordLink } from './discordLink'
import type { Report, TellRevenue } from './errors'
import type { CandyGoalStore } from './candyGoal'
import { parseStallBuy, stallFurniturePrice, type PresentGoalStore, type StallBuyError } from './communityGoals'
import type { DonateError, FestivalStore } from './festival'
import type { FriendStore } from './friends'
import type { GemStore } from './gems'
import type { GiftStore } from './gifts'
import type { ModerationStore } from './moderation'
import type { PatreonOAuth } from './patreon'
import type { Revenue } from './revenue'
import type { RankingStore } from './ranking'
import { parseClawDrop, parseClawInsert, type ClawRefusal, type ClawStore } from './claw'
import type { ChaletState } from '../../src/game/chaletGifts'
import { parseChaletOpen, type ChaletRefusal, type ChaletStore } from './christmasGifts'
import { parseCornerBank, parseCornerBuy, parseCornerFlip, parseCornerRedeem, parseCornerSpin, type CornerRefusal, type CornerStore } from './corner'
import { parseSafariAct, parseSafariStart, type SafariRefusal, type SafariStore } from './safari'
import { parseDigHit, parseDigStart, parseDigStop, type DigRefusal, type DigStore } from './dig'
import { parseDeedsReport, parseErrandClaim } from './realmDeeds'
import { furniturePrice, IDENTITY_BATCH, parseBaseSave, parseFurnitureBuy, parseGameClaim, parsePresenceReport, parseRealmReport, parseRealmSettings, type BuyError, type RealmStore } from './realm'
import { checkoutLocale, type StripeCheckout } from './stripe'
import type { StripeDonate } from './stripeDonations'
import { rateLimiter } from './rateLimit'
import { rulesVerdict } from './rulesGrace'
import type { SupporterStore } from './supporters'
import { SUGGESTION_ID, type SuggestionStore } from './suggestions'
import { requestCountry, requestIp } from './clientIp'
import { abacateDonation, abacateGems, patreonCharge, patreonMember, stripeDonation, stripeGems, verifyAbacate, verifyPatreon, verifyStandard, verifyStripe } from './webhooks'

export type AppDeps = {
  store: SaveStore
  ranking: RankingStore
  /** Friends (mutual follows), presence and co-op invites. */
  friends: FriendStore
  gifts: Pick<GiftStore, 'inbox' | 'claim' | 'refer' | 'credit' | 'invites'>
  verify: Verify
  /** Donation checkouts (Stripe Checkout, in reais), null when the server has no key for them. */
  donate: StripeDonate | null
  supporters: SupporterStore
  /** Gems: the ledger, packs bought with money, cosmetics bought with gems and the equipped Arena look. */
  gems: Pick<GemStore, 'status' | 'ledger' | 'purchase' | 'buy' | 'buyBundle' | 'setLook' | 'looks' | 'open' | 'opened' | 'event' | 'takeCheckout' | 'takeBuy' | 'takeLook'>
  /** Gem pack checkouts (Stripe Checkout); null when the server has no Stripe key (it answers 503). */
  gemCheckout: StripeCheckout | null
  /** Festival da Praça: the pot, donations from the stored save and the plaque. */
  festival: Pick<FestivalStore, 'status' | 'donate' | 'setPublic' | 'takeDonate' | 'takeToggle' | 'held' | 'review'>
  /** Meta da comunidade: every account's candy jar summed, toward the goal that opens Mega Darkrai. */
  candyGoal: Pick<CandyGoalStore, 'status'>
  presentGoal: Pick<PresentGoalStore, 'status' | 'takeBuy' | 'buyFurniture'>
  /** The idea board. */
  suggestions: SuggestionStore
  /** Bug reports: stored, then posted to the community Discord's #bug-reports. */
  bugReports: Pick<BugReports, 'submit'>
  /** The player's Discord account: the community server and its supporter role. */
  discord: Pick<DiscordLink, 'link' | 'unlink'>
  /** The gift desk: who is admin (asked of Clerk), finding players and sending them gifts. */
  admin: Pick<AdminStore, 'isAdmin' | 'search' | 'send' | 'recent'>
  /** The content creator's tag: the player's request and the admin's review. */
  creators: Pick<CreatorStore, 'mine' | 'request' | 'desk' | 'review'>
  /** Reports and bans: the write gate asks who is banned, players report, the admin acts. */
  moderation: Pick<ModerationStore, 'banned' | 'report' | 'open' | 'act'>
  /** The Arena's ranked layer: reports, ratings, history and the season's board. */
  arena: Pick<ArenaStore, 'report' | 'abandoned' | 'practice' | 'takePractice' | 'tickets' | 'profile' | 'history' | 'leaderboard'>
  /** The co-op boards and the Desafio co-op do dia's: the relay's run reports and the boards by team. */
  coop: Pick<CoopBoardStore, 'report' | 'board' | 'challengeBoard'>
  /** The Poké Realm: identities, visits and presence for the relay; bases, furniture and reports for the game; bans for the admin. */
  realm: Pick<
    RealmStore,
    'identity' | 'visit' | 'presence' | 'cities' | 'friends' | 'settings' | 'takeFriends' | 'takeSettings' | 'me' | 'base' | 'save' | 'list' | 'like' | 'buy' | 'claim' | 'deeds' | 'book' | 'claimErrand' | 'takeErrand' | 'board' | 'report' | 'desk' | 'act' | 'closed' | 'takeSave' | 'takeLike' | 'takeBuy' | 'takeGame'
  >
  /** The Máquina de Pelúcias: charges credits and decides drops. */
  claw: Pick<ClawStore, 'state' | 'insert' | 'drop' | 'take'>
  safari: Pick<SafariStore, 'state' | 'start' | 'act' | 'take'>
  dig: Pick<DigStore, 'state' | 'start' | 'hit' | 'stop' | 'take'>
  /** The Rocket Game Corner: tokens, spins, Koffing Sweep boards and the prize counter. */
  corner: Pick<CornerStore, 'state' | 'buy' | 'spin' | 'deal' | 'flip' | 'bank' | 'redeem' | 'take'>
  /** Natal 2026's Chalé do Delibird: the presents an account opened, and opening one. */
  chalet: Pick<ChaletStore, 'state' | 'open' | 'take'>
  /** The secret the relay signs Arena and co-op reports and ticket lookups with; unset, those routes answer 503. */
  arenaReportSecret: string | undefined
  /** Linking a Patreon account (its OAuth client), null when the server has none. */
  patreon: Pick<PatreonOAuth, 'linkUrl' | 'readState' | 'patronOf'> | null
  /** Webhook secrets: Stripe's signing secret and Payment Link, AbacatePay's URL secret, Patreon's secret and campaign currency. Unset ones answer 503. */
  webhooks: { stripeSecret?: string; stripePaymentLink: string | null; abacatePaySecret?: string; patreonSecret?: string; patreonCurrency: string }
  allowedOrigin: (origin: string) => boolean
  /** Whether the database answers, for `/health`: on a connection of its own, never the pool's, and within a deadline (`pingWithin`). */
  ping: () => Promise<boolean>
  /** Error tracking for the 500s (`errors.ts`). */
  report: Report
  /** A payment the webhooks just confirmed, for PostHog's revenue analytics (`errorReports`); none in tests. */
  revenue?: TellRevenue
}

type Auth = { Variables: { userId: string } }

type MaybeAuth = { Variables: { userId: string | null } }

/** Where donors land when the site that sent them isn't one we know. */
const SITE = 'https://www.pokemonsurvivors.com'

/** A same-site path to come back to (`/apoie/`, `/en/support/`). */
const SITE_PATH = /^\/[a-z0-9/-]{0,40}$/

/** A donation's `ref`: our uuid (`POST /donations`) or a Stripe Payment Link's Checkout Session id (from before). */
const DONATION_REF = /^(?:[0-9a-f-]{36}|cs_(?:test|live)_[A-Za-z0-9]{10,200})$/

/** What a hand-sent gift answers when it doesn't go, by `SendOutcome`. */
const SEND_ERRORS = { unknown: 404, 'bad request': 400 } as const

/** What posting or voting on an idea answers when it doesn't go. */
const SUGGESTION_ERRORS = { profile: 403, limit: 429, unknown: 404, closed: 409 } as const

/** What a report answers when it's refused, by `Reported`: only what's about the reporter. */
const REPORT_ERRORS = { self: 400, limit: 429 } as const

/** What inviting a friend answers when it doesn't go, by `Invited`'s error. */
const INVITE_ERRORS = { notFriend: 404, limit: 429 } as const

/** Donation checkouts an address may open: enough to change one's mind a few times, not to script sessions. */
const DONATION_LIMIT = { count: 10, windowMs: 10 * 60_000 } as const

/** What a festival donation answers when it's refused, by `DonateError`. */
const DONATE_ERRORS = { closed: 409, profile: 403, runs: 403, cap: 409, funds: 409, nosave: 409, stale: 409 } as const satisfies Record<DonateError, number>

/** What a furniture purchase answers when it's refused, by `BuyError`. */
const BUY_ERRORS = { profile: 403, gems: 402, funds: 402, nosave: 409, stale: 409 } as const satisfies Record<BuyError, number>

/** What a purchase of the Christmas stall's furniture answers when it's refused, by `StallBuyError`. */
const STALL_BUY_ERRORS = { unsold: 404, closed: 409, profile: 403, nosave: 409, stale: 409, funds: 402 } as const satisfies Record<StallBuyError, number>

/** What a realm report answers when it's refused: only what's about the reporter. */
const REALM_REPORT_ERRORS = { self: 400, limit: 429 } as const

/** How far ahead of this clock a relay's `endedAt` (an Arena match's or a co-op run's) may be (its clock drifts a little). */
const ARENA_CLOCK_SKEW_MS = 5 * 60_000

/** An Arena practice's optional retry key. */
const PRACTICE_KEY = /^[A-Za-z0-9-]{8,64}$/

/** A query's whole number in [min, max], else `fallback`. */
const queryInt = (raw: string | undefined, min: number, max: number, fallback: number) => {
  const n = raw === undefined || raw === '' ? NaN : Number(raw)
  return Number.isSafeInteger(n) && n >= min && n <= max ? n : fallback
}

/** What a run's end answers when it's refused, by `FinishError`. */
const FINISH_ERRORS = { unknown: 404, replaced: 409, mismatch: 409, seed: 400, clock: 422, challenge: 400, rewrite: 409 } as const

/** What a replay chunk answers when it's refused, by `ChunkError`. */
const CHUNK_ERRORS = { unknown: 404, replaced: 409, committed: 409, gap: 409, clock: 422 } as const

/** How many requests may write runs at once in this process (`runTurns`): half the pool, so the other routes keep the rest. */
const RUN_WRITERS = 5

/**
 * The HTTP API. Routes marked (auth) need a Clerk session token
 * (`Authorization: Bearer …`) and act on that player; the public ones read it
 * when present (to answer "me" and "following"). A banned account's writes
 * (`BAN_GATED`: run starts and ends, save pushes, reports, ideas and votes)
 * get 403 `{ error: 'banned' }`, and banned players are left off every board,
 * profile and list.
 *
 * - `GET /health`: 200 while the database answers `select 1` within `HEALTH_MS` on a connection of its own
 *   (never the pool's: runs waiting on a lock don't make it late), else 503.
 *
 * A run's writes (`POST /runs`, `POST /runs/:token/start`, `PUT /runs/:token/chunks/:seq`, `PUT /runs/:token`)
 * take turns (`runTurns`) once their body has arrived whole: one request per run at a time, at most
 * `RUN_WRITERS` at once, so a slow upload never holds a turn. One that finds its
 * turn taken, or whose transaction waited on a lock past `LOCK_WAIT.timeout` (rolled back whole), is refused
 * as busy (`{ error: 'busy' }`, `Retry-After`), and the game sends it again later: 503, but 401 for a chunk
 * of a game that doesn't say it knows (`busyStatus`: an older build drops a chunk on any other refusal).
 * - `GET /save` (auth): the stored save and its revision, 404 before the first push.
 * - `PUT /save` (auth) `{ save, base, build? }`: pushes the device's save on top of
 *   revision `base` (null if it never synced) from game build `build` (its commit's
 *   time in Unix seconds; older games send none, and a time ahead of the API's clock
 *   is dropped). Returns `{ save, revision, merged }`, what is stored now, for the
 *   device to keep (see `applyPush`: a build older than the one that stored the save merges).
 * - `GET /me` (auth): `{ profile }`, the player's handle and name, null before they pick them.
 * - `PUT /me` (auth) `{ handle, name }`: sets them. 409 `{ suggestion }` when the handle is taken.
 * - `POST /runs` (auth) `{ challenge? }`: `{ token, seed, rules }` for the player's next run: the start
 *   token, the seed the run must play (random, from `crypto`) and the rules its replay must play by
 *   (`RULES_VERSION`: a game behind them loads the newer build first). It replaces the player's other
 *   unfinished token of the same kind, so only one regular and one challenge token are live at a
 *   time. 429 past the start rate limit. With `challenge` (a `YYYY-MM-DD` Brasília day) it's that
 *   day's Desafio do dia, whose seed is the day's (`dailyChallenge`); 400 when that day's challenge
 *   isn't open (`challengeOpen`).
 * - `POST /runs/:token/start` (auth): the run of a token asked for ahead really starts now: its
 *   clock restarts (`stampRun`). 204, 404 for an unknown or finished token, 409 for a replaced one.
 * - `PUT /runs/:token/chunks/:seq` (auth) `ReplayChunk` (`src/game/replayStream.ts`): the replay's ticks
 *   `[from, to)` while the run plays, chunk `seq` (0, 1, 2…), committing them. `{ lag }`, how late it came
 *   (seconds, `commitLag`; null for a retry of a chunk already in, which changes nothing). 400 for a chunk
 *   of the wrong shape or size, 404 for an unknown token or a run that ended (only a victory's goes on,
 *   into endless mode), 409 for a replaced token, a `seq` another chunk holds (`committed`) or a chunk
 *   that doesn't start where the stream is (`gap`), 422 when the clock can't fit it.
 * - `PUT /runs/:token` (auth) `RunResult & { replay }`: records how it ended and
 *   returns `{ ranks, challenge, listed }` (`ChallengePlace`, null for any other run, with `refused`: why the player's
 *   official attempt of that day finished off its board, `check` or `unlisted`, else null; `listed`
 *   false when, with `STREAM_ENFORCE` on, it wasn't streamed in time and stays off the boards); the
 *   replay is kept for a re-simulation only when the run is on show (`checkRank`; the verifier, `checks.ts`, takes it from the database), and the run may make the player's invite count (`gifts.credit`). A challenge run's replay must
 *   be its day's challenge.
 *   400 for an implausible result, a missing replay or a replay of another run,
 *   `seed` for a replay of another seed than the token's (`reportProblem`; a token from before the
 *   server dealt seeds takes any), 404 for an unknown token, 409 for a replaced one (a challenge one only once a newer attempt is in play) or when it
 *   contradicts what the run already recorded or rewrites what its chunks committed (`rewrite`), 422 when the clock can't fit it. The replay must play by this
 *   server's rules (`RULES_VERSION`), so every run on the boards can be
 *   re-simulated: 400 `outdated` for older ones (the run straddled a deploy),
 *   503 for newer ones (the API isn't deployed yet: the game keeps the result
 *   and sends it again later).
 * - `GET /boards/:difficulty?period=day|week|all&starter=&friends=1&mode=standard|legend`: `Board`.
 *   `friends` needs a token. `mode=legend` is the Legend mode's board (runs played with a legend); without it, the regular one.
 * - `GET /challenge/:day?friends=1`: `ChallengeBoard`, the day's official attempts, and with a token why the asker's own
 *   is off the board (`refused`). `friends` needs a token.
 * - `GET /profiles/:handle`: `PublicProfile`, 404 if nobody has that handle.
 * - `PUT|DELETE /follows/:handle` (auth): follows or unfollows. `{ followed, followers, friend }`: following
 *   someone who follows back makes friends (`friend`). 429 past the follows rate limit.
 * - `GET /players?q=` (auth): `{ players }`, up to `FRIENDS.searchMax` `PlayerMatch` whose handle starts
 *   with `q` (2+ characters), without the asker. 429 past the search rate limit (player and IP).
 * - `GET /friends` (auth): `FriendList`, friends and pending requests both ways.
 * - `DELETE /followers/:handle` (auth): declines `handle`'s request. `DELETE /friends/:handle` (auth):
 *   unfriends (drops both follows). `{ ok }`, 404 for an unknown handle.
 * - `PUT /presence` (auth) `PresenceUpdate`: a heartbeat. `PresenceView`: the friends' presence and the
 *   co-op invites waiting. 400 invalid, 429 past the heartbeat rate limit. `DELETE /presence` (auth): offline now.
 * - `PUT /presence/settings` (auth) `{ appearOffline }`: friends see the player offline. `{ appearOffline }`.
 * - `POST /coop-invites` (auth) `{ to, room }`: invites the friend `to` into the co-op room. 201
 *   `{ expiresAt }`; 404 when `to` isn't a friend, 429 past the invite rate limit.
 * - `DELETE /coop-invites/:id` (auth): dismisses an invite the player got. `{ dismissed }`, 404 unknown.
 * - `GET /gifts` (auth): `{ gifts }`, the player's unclaimed Mystery Gifts, oldest first.
 * - `POST /gifts/claim` (auth) `{ ids }`: marks those gifts claimed (the game applied them). `{ claimed }`.
 * - `POST /referral` (auth) `{ ref }`: the inviter's handle a new account came with. `{ referred }`:
 *   whether it counted (only a new account, never oneself: `canRefer`).
 * - `GET /invites` (auth): `{ friends }` (`InvitedFriend[]`), who signed up with the player's link, newest first.
 * - `POST /donations` `{ amount, page, handle?, locale? }`: `{ url }`, a Stripe Checkout (Pix and cards in reais,
 *   the donor's own currency abroad by Adaptive Pricing) for `amount` whole reais (`parseDonation`), for the
 *   account of `handle` (400 when nobody has it), in `locale`'s language. The donor comes back to `page` on the
 *   site, with `?thanks=<ref>` once paid. 429 past `DONATION_LIMIT` an address, 503 without a Stripe key.
 *   Donations of AbacatePay checkouts opened before still land through its webhook.
 * - `GET /donations/:ref`: `DonationStatus`, for the thank-you page (404 until the payment is known).
 * - `POST /donations/redeem` (auth) `{ code }`: credits a donation's code to the player. `{ tier }`;
 *   404 for an unknown code, 409 for one already used.
 * - `POST /webhooks/stripe`, `POST /webhooks/abacatepay`: the payment providers say a donation or a gem pack is paid (or a pack refunded or disputed)
 *   (signed: `webhooks.ts`; AbacatePay's the Standard Webhooks way, or with `?webhookSecret=` for an
 *   older webhook). 401 for a bad signature, 503 without the secret. A payment confirmed for the first time (a pack credited,
 *   a donation or a Patreon charge recorded) goes to PostHog as `payment` (`revenue.ts`), on the account's distinct id.
 * - `POST /webhooks/patreon`: a patron's `members:` event (signed with the webhook's secret: `verifyPatreon`): their
 *   tier from the active pledge (`patreonMember`), applied to the account that linked them (or kept until one does),
 *   and a paid charge recorded as history. 401 for a bad signature, 503 without the secret.
 * - `GET /patreon/link?page=` (auth): `{ url }`, Patreon's authorize URL for the player, coming back to `page` on the
 *   game's origin. `GET /patreon/callback` (Patreon sends the player there) links the account, gives it the patron's tier
 *   and files their waiting charges, then redirects to the game with `?patreon=linked` (or `failed`). `DELETE /patreon/link` (auth):
 *   forgets it, `{ unlinked: true }`. 503 without the Patreon client.
 * - `GET /gems` (auth): `GemsStatus` `{ balance, owned, locked, look, taken }` (`locked`: owned but not wearable while the balance is
 *   negative, `lockedCosmetics`; the look leaves them out). `GET /gems/ledger` (auth): the latest 50 `GemLedgerEntry`, newest first.
 * - `GET /gems/purchase/:ref` (auth): `GemPurchaseResponse` `{ status, gems, balance }`, where the account's own pack `ref` (the
 *   checkout's `?gems=<ref>`) stands; 404 for anyone else's or an unknown one.
 * - `POST /gems/checkout` (auth) `{ pack, market, locale? }`: `{ url }`, a Stripe Checkout for a gem pack, in reais at
 *   `market`'s price (`br` Brazil's, `intl` everyone else's, which Stripe shows in the buyer's currency); a page from before
 *   2026-11-20 sends `{ method, currency }` instead (`brl` or Pix as `br`). Paid, it comes back to the game with
 *   `?gems=<ref>`; given up, with `?gems=<ref>&cancel=<pack>`; the webhook credits the pack. 400 invalid, 409 refused
 *   (`once`, `cap`, `market`: Brazil's price from another country, `marketAllowed`), 429 past the checkout limit, 503 without the Stripe key.
 * - `POST /gems/buy` (auth) `{ id }`: buys a cosmetic. `{ balance, owned, locked }`; 402 `{ error: 'gems' }` short (or negative),
 *   409 owned already (a free one too), 404 unknown or not on sale. The debit and the ownership land together, once.
 * - `POST /gems/bundle` (auth) `{ id }`: buys a skin bundle (`SKIN_BUNDLES`): the skins the account lacks, for what they cost
 *   it now (`bundlePrice`). `{ balance, owned, locked }`; 402 short, 409 all owned already, 404 unknown or not on sale (a launch
 *   offer past its days). Once, like a buy.
 * - `PUT /gems/look` (auth) `{ look }`: stores the equipped look, keeping only what the account owns (and isn't locked) or what's free. `{ look }`.
 * - `GET /me/supporter` (auth): `SupporterStatus` (`patreon` null when the server has no Patreon client). `PUT /me/supporter` (auth) `{ public }`: shows or hides the badge and name.
 * - `GET /supporters`: `{ supporters, hidden }`, the wall (`WallEntry[]`, with each one's title and Hall da Fama Pokémon) and how many supporters per tier stay off it.
 * - `GET /poll`: `Poll`. `PUT /poll` (auth) `{ choice }`: a supporter's vote, 403 for anyone else. `GET /poll/diamond`,
 *   `PUT /poll/diamond`: Diamond's monthly poll (`DIAMOND_POLL`), the same way; 403 for anyone under Diamond.
 * - `GET /suggestions?sort=board|top|new|done`: `{ suggestions }` (`Suggestion[]`), the idea board's columns (`board`,
 *   with the asker's own ideas waiting for review) or an earlier build's tab, with the asker's votes.
 * - `POST /suggestions` (auth) `{ title, body }`: posts an idea (`parseSuggestionDraft`), 201 `{ suggestion }`, `pending`
 *   until staff approve it in the Discord.
 *   400 invalid, 403 before the player has a handle, 429 past `SUGGESTION.perDay` in 24 hours.
 * - `PUT /suggestions/:id/vote` (auth) `{ vote }` (1, -1, or 0 to take it back): `{ score, vote }`. 404 unknown (or under review), 409 shipped.
 * - `POST /bug-reports` `{ text, tech? }`: a bug report (`parseBugReport`), from a guest or (with a token)
 *   a player. 201 `{ id }`, stored and on its way to Discord. 400 invalid, 429 past `BUG_REPORT.perHour`
 *   for the IP or the account.
 * - `POST /reports` (auth) `{ target, run?, reason, note? }` (`parseReport`): reports a player by handle, or one
 *   of their runs on the boards. 202 `{ received: true }` whatever becomes of it (nothing about the target
 *   comes back). 400 invalid or reporting oneself, 429 past `REPORT.perDay` in 24 hours.
 * - `GET /festival`: `FestivalBoard & { me }`, the Festival da Praça the plaza shows (the running one, else the last;
 *   null before the first): its `start` and `end` days, every festival's `pots`, its `pot` and milestones `reached`,
 *   the `top` donors by @handle (counted donations of players who show their name) and how many `donors`; the
 *   public part is cached 30 s. With a token, `me` (`FestivalMine`): ₽ given today (the cap), per festival, held, the plaque setting and the place among the festival's donors (`rank`).
 * - `GET /present-goal`: `PresentGoal`, Natal 2026's Meta da comunidade (`game/christmasGoal.ts`): the `presents` counted over every
 *   account (each up to the cap, banned players' left out; the highest sum ever seen, so a stage never falls back), the API's
 *   Brasília `day` (the last stage's gift follows it) and the day each stage was `reached`. Public, cached 2 min.
 * - `POST /christmas/stall/furniture` (auth) `{ id, base }`: one piece of furniture from Delibird's stall (`STALL_FURNITURE`) for
 *   presents out of the stored save at revision `base`. `{ save, revision, count }`; 404 `unsold`, 409 `closed`, `nosave` or
 *   `stale`, 403 `profile`, 402 `funds`.
 * - `POST /festival/donate` (auth) `{ amount, base }`: puts `amount` whole ₽ of the stored save in the running festival's
 *   pot, on top of revision `base`. `{ save, revision, held, today }`: the save with the ₽ moved to `spent`, for the device
 *   to keep. 400 invalid amount, 403 `profile` (no @handle) or `runs` (fewer than `FESTIVAL.minRuns` verified runs),
 *   409 `closed` (no festival running), `cap` (past ₽200k today), `funds` (the stored wallet can't cover it), `nosave`
 *   or `stale` (sync first), 429 past the rate limit. `held`: the wallet was above `FESTIVAL.heldWallet`, so it counts once the admin approves it.
 * - `PUT /festival/public` (auth) `{ public }`: shows or hides the player's @handle on the plaque. `{ public }`.
 * - `GET /candy-goal`: `CandyGoal`, the Meta da comunidade: every account's candy jar summed (each up to
 *   `HALLOWEEN.community.cap`), the goal and whether they reached it. Public, cached 2 min.
 * - `POST /discord/link` (auth): links the Discord account the player connected in Clerk, joins them
 *   to the community server and gives them their supporter role. `{ username, joined }`; 404 when
 *   Clerk has no verified Discord account for them, 503 when Clerk can't answer.
 * - `DELETE /discord/link` (auth): forgets it (the player unlinked Discord). `{ unlinked: true }`.
 * - `GET /creator` (auth): `{ request }` (`CreatorRequest`, null if none), the account's own content creator request.
 * - `POST /creator` (auth) `{ links }` (strings as typed, `parseCreatorRequest`): sends it, `{ request }`. 400 `empty`,
 *   `many` or `invalid` (with `index`), 403 `profile` (no @handle) or `banned`, 409 `open` (one waits or is approved).
 * - `/admin…` (admin): the gift desk, 403 for anyone whose verified email isn't in `ADMIN_EMAILS`.
 *   `GET /admin`: `{ admin: true }`. `GET /admin/users?q=`: `{ users }` (`AdminUser[]`) by handle or email.
 *   `POST /admin/gifts` `{ userId, content, request }`: sends a gift (`parseAdminGift`), `{ sent }`
 *   (false when that `request` already went); 404 for an unknown player. `GET /admin/gifts`: `{ gifts }`
 *   (`AdminSent[]`), the latest sent by hand. `PUT /admin/suggestions/:id` `{ status }`: moves an idea
 *   to a column (`open` the Backlog, `todo`, `cooking`, `done` shipped) or `hidden` (off the board). `{ status }`, 404 for an unknown idea.
 *   `GET /admin/reports`: `{ groups, open }`, the open reports grouped by run or player (`ReportGroup[]`)
 *   and how many are open. `POST /admin/moderation` (`parseModeration`) `{ userId, action, run?, reason? }`:
 *   `remove` a run from the boards, `reset` the save, `ban` (with a reason) or `unban`, or `dismiss`,
 *   resolving the reports it answers. `{ resolved }`, 404 for an unknown player or run.
 *   `GET /admin/festival`: `{ donations }` (`HeldDonation[]`), the festival donations held for review.
 *   `POST /admin/festival/:id/approve` (it counts in the pot) or `/void` (it never counts; its ₽ stays spent): `{ ok }`, 404 for an unknown or already settled one.
 * - `POST /arena/report` (relay, signed: `x-arena-signature`) `ArenaReport`: a finished match, once per (room, run); an abandoned one (`abandoned: true`) only moves Fair Play.
 *   `ArenaReportResponse`; a retry gets the stored match with `duplicate`. 400 invalid, 401 bad signature, 503 without `ARENA_REPORT_SECRET`.
 * - `POST /arena/tickets` (relay, signed) `{ userIds }`: `ArenaTicketsResponse`, each player's current-season MMR, RP and games, and their Fair Play.
 * - `POST /looks` (relay, signed) `{ userIds }`: `LooksResponse`, each account's vouched look and captured legends (from its stored
 *   save, for a co-op room's Legend mode); a room, co-op or Arena, asks as its run starts.
 * - `POST /arena/practice` (auth) `ArenaPracticeRequest`: a quick match against bots, for history and totals only.
 *   201 `{ match }` (200 `{ duplicate: true }` for a retried `key`), 400 invalid or a bot's slot, 429 past the hourly limit.
 * - `GET /arena/me` (auth): `ArenaProfile`. `GET /arena/history?before=<ms>&limit=` (auth): `ArenaHistoryEntry[]`, newest first.
 * - `GET /arena/leaderboard?season=N&limit=`: `ArenaLeaderboard`, the season's top rows, with a token the asker's own.
 * - `POST /coop/report` (relay, signed like `/arena/report`) `CoopReport`: a finished co-op run, once per (room, run, endedAt).
 *   `CoopReportResponse`: the stored run (a retry gets it with `duplicate`), or `run: null` (200) when it doesn't list
 *   (`coopListing`: a guest seat, a single player, under 2 votes, a result that doesn't parse, a challenge off its day or
 *   difficulty, a Legend run with a seat that isn't a legend or on a challenge). 400 malformed or ended in the future, 401 bad signature, 503 without `ARENA_REPORT_SECRET`.
 * - `GET /coop/boards/:difficulty?size=duo|trio|squad&period=day|week|all&friends=1&mode=standard|legend`: `CoopBoard`, the top
 *   teams (best run each; challenge runs stay off it) and with a token the asker's best team (`me`). `size` 2 to 4 or its key
 *   (duo when left out), `period` all when left out, `friends` (needs a token) only teams with the asker or someone they follow,
 *   `mode=legend` the co-op Legend runs' side (the Lendário boards), the regular side without it.
 * - `GET /coop/challenge/:day?size=&friends=1`: `CoopChallengeBoard`, the day's Desafio co-op board for that size.
 * - The Poké Realm (`src/realm.ts`): the game's routes as `src/net/realmApi.ts` lists them (`/realm/me`, `/realm/cities`,
 *   `/realm/friends`, `/realm/settings`, `/realm/base…`, `/realm/bases`, `/realm/furniture/buy`, `/realm/game/claim`, `/realm/claw…`, `/realm/corner…`, `/realm/safari…`, `/realm/dig…`, `/realm/boards/:game`, `/realm/report`, `/realm/book`, `/realm/errands/claim`), and the relay's, signed like
 *   `/looks`, as `src/net/realmRelay.ts` lists them (`/realm/identity`, `/realm/visit`, `/realm/presence`, `/realm/deeds`). A realm-banned
 *   account's realm writes get 403 `{ error: 'banned' }`. The desk's `GET /admin/realm`: `RealmDesk` (open realm reports
 *   by trainer, bans in force); `POST /admin/realm/moderation` (`parseRealmModeration`) `{ userId, action, days?, reason? }`:
 *   `ban` (days, or for good), `unban`, `dismiss`, resolving their realm reports. `{ resolved }`, 404 for an unknown player.
 *   `GET /admin/creators`: `CreatorDesk` (requests waiting, approved creators). `POST /admin/creators/:userId/approve`
 *   (the tag, and the creator title and frame as gifts), `/reject` or `/revoke`: `{ status }`, 404 `unknown`, 409 `state`.
 */
export const createApp = ({ store, ranking, friends, gifts, verify, donate, supporters, gems, gemCheckout, festival, candyGoal, presentGoal, suggestions, bugReports, discord, admin, creators, moderation, arena, coop, realm, claw, safari, dig, corner, chalet, arenaReportSecret, patreon, webhooks, allowedOrigin, ping, report, revenue = () => {} }: AppDeps) => {
  // `userId` is set by `auth` or `maybeAuth` on the routes that ask who's calling; `onError` reports it.
  const app = new Hono<MaybeAuth>()
  const donations = rateLimiter(DONATION_LIMIT.count, DONATION_LIMIT.windowMs)

  app.use(logger())
  app.use(cors({ origin: (origin) => (allowedOrigin(origin) ? origin : null), allowMethods: ['GET', 'PUT', 'POST', 'DELETE'], allowHeaders: ['Authorization', 'Content-Type'], maxAge: 86400 }))

  app.get('/health', async (c) => ((await ping()) ? c.json({ ok: true }) : c.json({ ok: false }, 503)))

  const bearer = (header: string | undefined) => header?.match(/^Bearer (.+)$/)?.[1]

  const asker = (c: Context) => {
    const token = bearer(c.req.header('Authorization'))
    return token ? verify(token) : Promise.resolve(null)
  }

  // Only the writes ask: a banned account still reads its save, boards and gifts.
  const bannedWrite = (c: Context, userId: string) => banGated(c.req.method, c.req.path) && moderation.banned(userId)

  const auth = createMiddleware<Auth>(async (c, next) => {
    const userId = await asker(c)
    if (!userId) return c.json({ error: 'unauthorized' }, 401)
    c.set('userId', userId)
    if (await bannedWrite(c, userId)) return c.json({ error: 'banned' }, 403)
    await next()
  })

  /** `auth` in two steps, for a run's write to take its turn between them (`runWrite`): who's asking… */
  const signedIn = createMiddleware<Auth>(async (c, next) => {
    const userId = await asker(c)
    if (!userId) return c.json({ error: 'unauthorized' }, 401)
    c.set('userId', userId)
    await next()
  })

  /** …and the ban check. */
  const notBanned = createMiddleware<Auth>(async (c, next) => {
    if (await bannedWrite(c, c.var.userId)) return c.json({ error: 'banned' }, 403)
    await next()
  })

  /** A temporary refusal the game sends again (`busyStatus`): a run's turn taken, or a lock waited on too long. */
  const busy = (c: Context) => {
    c.header('Retry-After', String(BUSY.retryAfterS))
    return c.json({ error: 'busy' }, busyStatus(c.req.routePath === '/runs/:token/chunks/:seq', c.req.query('busy') !== undefined))
  }

  const turns = runTurns(RUN_WRITERS)

  /**
   * A run's write takes its turn (`runTurns`) once its body arrived (`bodyFirst`) and before anything touches the
   * pool (the ban check included), and gives it back however it ends. Keyed by the account and the token: nobody else's request can hold it.
   */
  const runTurn = createMiddleware<Auth>(async (c, next) => {
    const token = c.req.param('token')
    const key = token === undefined ? null : `${c.var.userId}\n${token}`
    if (!turns.enter(key)) return busy(c)
    try {
      await next()
    } finally {
      turns.leave(key)
    }
  })

  /** Public routes: a valid token says who's asking, anything else reads as a guest. */
  const maybeAuth = createMiddleware<MaybeAuth>(async (c, next) => {
    const token = bearer(c.req.header('Authorization'))
    c.set('userId', token ? await verify(token) : null)
    await next()
  })

  const smallBody = bodyLimit({ maxSize: 4 * 1024 })
  // A run's result and its replay: an hour of play records up to ~450 KB, so this fits the longest run `RANKED.maxTime` allows.
  const runBody = bodyLimit({ maxSize: 4 * 1024 * 1024 })

  const json = (c: { req: { json: () => Promise<unknown> } }) => c.req.json().catch(() => null)

  /**
   * Receives a request's whole body before its run's turn (`runTurn`): a slow upload (a phone sending a 4 MB
   * result) holds no turn while it arrives. Hono keeps what it read, so the route's own `json(c)` reads it again.
   */
  const bodyFirst = createMiddleware<Auth>(async (c, next) => {
    await json(c)
    await next()
  })

  /**
   * What a run's write goes through: who's asking, its body (within `limit`) received whole, its turn, then the
   * ban check, the first thing that touches the pool.
   */
  const runWrite = (limit: ReturnType<typeof bodyLimit>) => [signedIn, limit, bodyFirst, runTurn, notBanned] as const
  const chunkBody = bodyLimit({ maxSize: 64 * 1024 })

  app.get('/save', auth, async (c) => {
    const stored = await store.read(c.var.userId)
    return stored ? c.json(stored) : c.json({ error: 'no save yet' }, 404)
  })

  app.put('/save', auth, bodyLimit({ maxSize: 256 * 1024 }), async (c) => {
    const body = await json(c)
    if (!isRecord(body) || !isRecord(body.save)) return c.json({ error: 'expected { save, base }' }, 400)
    const base = typeof body.base === 'number' && Number.isInteger(body.base) ? body.base : null
    return c.json(await store.push(c.var.userId, { save: parseSaveData(body.save), base, build: pushBuild(body.build, Date.now()) }))
  })

  app.get('/me', auth, async (c) => c.json({ profile: await ranking.profileName(c.var.userId) }))

  app.put('/me', auth, smallBody, async (c) => {
    const body = await json(c)
    const handle = isRecord(body) ? parseHandle(body.handle) : null
    const name = isRecord(body) ? parseDisplayName(body.name) : null
    if (!handle || !name) return c.json({ error: 'invalid handle or name' }, 400)
    const set = await ranking.setProfileName(c.var.userId, { handle, name })
    return set.ok ? c.json({ profile: { handle, name } }) : c.json({ error: 'taken', suggestion: set.suggestion }, 409)
  })

  app.post('/runs', ...runWrite(smallBody), async (c) => {
    // An older game sends no body: a run like any other.
    const body = await json(c)
    const challenge = isRecord(body) && body.challenge !== undefined ? body.challenge : null
    if (challenge !== null && (!isDayKey(challenge) || !challengeOpen(challenge, new Date()))) return c.json({ error: 'not an open challenge' }, 400)
    const started = await ranking.startRun(c.var.userId, challenge)
    // The day by this clock (the one `outbreakFits`, `halloweenFits`, `ultraFits` and `christmasFits` check against): its outbreak, whether it's haunted, the week's Ultra Beast and Natal's Christmas run (its day, or false outside the event), so a wrong device clock can't play another day's.
    const now = new Date()
    return started ? c.json({ ...started, outbreak: outbreakAt(now), halloween: halloweenAt(now), ultra: ultraAt(now), christmas: christmasAt(now) ?? false, rules: RULES_VERSION }, 201) : c.json({ error: 'too many runs' }, 429)
  })

  app.post('/runs/:token/start', signedIn, runTurn, notBanned, async (c) => {
    const stamped = await ranking.stampRun(c.var.userId, c.req.param('token'))
    return stamped === 'ok' ? c.body(null, 204) : c.json({ error: stamped }, stamped === 'replaced' ? 409 : 404)
  })

  // 15 s of play is ~2 KB of JSON; the limits of `STREAM` keep a chunk far below this.
  app.put('/runs/:token/chunks/:seq', ...runWrite(chunkBody), async (c) => {
    const seq = Number(c.req.param('seq'))
    const chunk = parseChunk(await json(c))
    if (!Number.isSafeInteger(seq) || seq < 0 || !chunk) return c.json({ error: 'invalid chunk' }, 400)
    const taken = await ranking.putChunk(c.var.userId, c.req.param('token'), seq, chunk)
    return taken.ok ? c.json({ lag: taken.lag }) : c.json({ error: taken.error }, CHUNK_ERRORS[taken.error])
  })

  // A 30-minute replay is ~60 KB of JSON.
  app.put('/runs/:token', ...runWrite(runBody), async (c) => {
    const body = await json(c)
    const result = parseRunResult(body)
    if (!result) return c.json({ error: 'implausible result' }, 400)
    // A run without a replay, or with one this server can't judge, could claim anything: none counts.
    const replay = isRecord(body) ? parseReplay(body.replay) : null
    if (!replay || replay.start.starter !== result.starter || replay.start.difficulty !== result.difficulty) {
      return c.json({ error: 'replay of another run' }, 400)
    }
    // Older rules count only on a token pinned to them, within the grace window: a run that straddled a rules deploy.
    const token = c.req.param('token')
    const pinned = rulesStanding(replay.rules) === 'older' ? await ranking.tokenRules(c.var.userId, token) : null
    const verdict = rulesVerdict(replay.rules, pinned)
    if (verdict === 'outdated') return c.json({ error: 'outdated' }, 400)
    if (verdict === 'behind') return c.json({ error: 'api behind' }, 503)
    const finished = await ranking.finishRun(c.var.userId, token, result, replay)
    if (!finished.ok) return c.json({ error: finished.error }, FINISH_ERRORS[finished.error])
    if (verdict === 'grace') console.log(`run ${token}: taken under the previous rules (${replay.rules})`)
    void gifts.credit(c.var.userId).catch((err) => console.error('invite credit failed', err))
    const challenge = finished.challenge ? await ranking.challengePlace(c.var.userId, finished.challenge, finished.official === true) : null
    // `gems` only when the report brought some (an older client ignores it): the results' gem line.
    return c.json({ ranks: finished.ranks, challenge, listed: finished.listed, ...(finished.gems && { gems: finished.gems }) })
  })

  app.get('/boards/:difficulty', maybeAuth, async (c) => {
    const difficulty = c.req.param('difficulty')
    const period = c.req.query('period') ?? 'all'
    const starter = c.req.query('starter') || null
    const friends = c.req.query('friends') === '1'
    const mode = c.req.query('mode') ?? 'standard'
    if (!isDifficulty(difficulty) || !isBoardPeriod(period) || !isRunMode(mode) || (starter !== null && !isPlayable(starter))) return c.json({ error: 'unknown board' }, 400)
    // A fastest win board is whole and live: only its top is checked, and Era 1's wins were never timed.
    const by = c.req.query('by') ?? 'survival'
    if (!isBoardMetric(by) || (by === 'win' && (period === 'era1' || starter !== null || friends))) return c.json({ error: 'unknown board' }, 400)
    if (friends && !c.var.userId) return c.json({ error: 'unauthorized' }, 401)
    return c.json(await ranking.board({ by, mode, difficulty, period, starter, friends, viewer: c.var.userId }))
  })

  app.get('/challenge/:day', maybeAuth, async (c) => {
    const day = c.req.param('day')
    const friends = c.req.query('friends') === '1'
    if (!isDayKey(day)) return c.json({ error: 'unknown day' }, 400)
    if (friends && !c.var.userId) return c.json({ error: 'unauthorized' }, 401)
    return c.json(await ranking.challengeBoard(day, friends, c.var.userId))
  })

  app.get('/coop/boards/:difficulty', maybeAuth, async (c) => {
    const difficulty = c.req.param('difficulty')
    const size = parseTeamSize(c.req.query('size') ?? 'duo')
    const period = c.req.query('period') ?? 'all'
    const friends = c.req.query('friends') === '1'
    const mode = c.req.query('mode') ?? 'standard'
    if (!isDifficulty(difficulty) || size === null || !isBoardPeriod(period) || !isRunMode(mode)) return c.json({ error: 'unknown board' }, 400)
    if (friends && !c.var.userId) return c.json({ error: 'unauthorized' }, 401)
    return c.json(await coop.board({ mode, size, difficulty, period, friends, viewer: c.var.userId }))
  })

  app.get('/coop/challenge/:day', maybeAuth, async (c) => {
    const day = c.req.param('day')
    const size = parseTeamSize(c.req.query('size') ?? 'duo')
    const friends = c.req.query('friends') === '1'
    if (!isDayKey(day) || size === null) return c.json({ error: 'unknown board' }, 400)
    if (friends && !c.var.userId) return c.json({ error: 'unauthorized' }, 401)
    return c.json(await coop.challengeBoard(day, size, friends, c.var.userId))
  })

  const CREATOR_REFUSALS = { profile: 403, banned: 403, open: 409 } as const satisfies Record<CreatorRefusal, number>

  app.get('/creator', auth, async (c) => c.json({ request: await creators.mine(c.var.userId) }))

  app.post('/creator', auth, smallBody, async (c) => {
    const body = await json(c)
    const parsed = parseCreatorRequest(isRecord(body) ? body.links : null)
    if (!parsed.ok) return c.json(parsed, 400)
    const sent = await creators.request(c.var.userId, parsed.links)
    return sent.ok ? c.json({ request: sent.request }) : c.json({ error: sent.error }, CREATOR_REFUSALS[sent.error])
  })

  app.get('/profiles/:handle', maybeAuth, async (c) => {
    const handle = parseHandle(c.req.param('handle'))
    const profile = handle ? await ranking.profile(handle, c.var.userId) : null
    return profile ? c.json(profile) : c.json({ error: 'no such player' }, 404)
  })

  for (const [method, on] of [['put', true], ['delete', false]] as const) {
    app[method]('/follows/:handle', auth, async (c) => {
      const handle = parseHandle(c.req.param('handle'))
      if (on && !friends.takeFollow(c.var.userId)) return c.json({ error: 'too many follows' }, 429)
      const followed = handle ? await ranking.follow(c.var.userId, handle, on) : null
      if (!followed || !handle) return c.json({ error: 'no such player' }, 404)
      return c.json({ ...followed, friend: on && (await friends.followsBack(c.var.userId, handle)) })
    })
  }

  app.get('/players', auth, async (c) => {
    const prefix = parseHandlePrefix(c.req.query('q'))
    if (!prefix) return c.json({ players: [] })
    if (!friends.takeSearch(c.var.userId, requestIp((name) => c.req.header(name)))) return c.json({ error: 'too many searches' }, 429)
    return c.json({ players: await friends.search(prefix, c.var.userId) })
  })

  app.get('/friends', auth, async (c) => c.json(await friends.list(c.var.userId)))

  for (const [path, drop] of [['/followers/:handle', friends.decline], ['/friends/:handle', friends.unfriend]] as const) {
    app.delete(path, auth, async (c) => {
      const handle = parseHandle(c.req.param('handle'))
      return handle && (await drop(c.var.userId, handle)) ? c.json({ ok: true }) : c.json({ error: 'no such player' }, 404)
    })
  }

  app.put('/presence', auth, smallBody, async (c) => {
    const update = parsePresenceUpdate(await json(c))
    if (!update) return c.json({ error: 'expected { activity, room? }' }, 400)
    if (!friends.takeBeat(c.var.userId)) return c.json({ error: 'too many heartbeats' }, 429)
    return c.json(await friends.beat(c.var.userId, update))
  })

  app.delete('/presence', auth, async (c) => {
    await friends.offline(c.var.userId)
    return c.json({ offline: true })
  })

  app.put('/presence/settings', auth, smallBody, async (c) => {
    const body = await json(c)
    if (!isRecord(body) || typeof body.appearOffline !== 'boolean') return c.json({ error: 'expected { appearOffline }' }, 400)
    await friends.setAppearOffline(c.var.userId, body.appearOffline)
    return c.json({ appearOffline: body.appearOffline })
  })

  app.post('/coop-invites', auth, smallBody, async (c) => {
    const body = await json(c)
    const to = isRecord(body) ? parseHandle(body.to) : null
    const room = isRecord(body) ? parseRoomCode(body.room) : null
    if (!to || !room) return c.json({ error: 'expected { to, room }' }, 400)
    const invited = await friends.invite(c.var.userId, to, room)
    return invited.ok ? c.json({ expiresAt: invited.expiresAt }, 201) : c.json({ error: invited.error }, INVITE_ERRORS[invited.error])
  })

  app.delete('/coop-invites/:id', auth, async (c) => {
    const id = c.req.param('id')
    return SUGGESTION_ID.test(id) && (await friends.dismiss(c.var.userId, id)) ? c.json({ dismissed: true }) : c.json({ error: 'unknown invite' }, 404)
  })

  app.get('/gifts', auth, async (c) => c.json({ gifts: await gifts.inbox(c.var.userId) }))

  app.post('/gifts/claim', auth, smallBody, async (c) => {
    const body = await json(c)
    const ids = isRecord(body) && Array.isArray(body.ids) ? body.ids.filter((id): id is string => typeof id === 'string').slice(0, 50) : null
    if (!ids) return c.json({ error: 'expected { ids }' }, 400)
    return c.json({ claimed: await gifts.claim(c.var.userId, ids) })
  })

  app.get('/invites', auth, async (c) => c.json({ friends: await gifts.invites(c.var.userId) }))

  app.post('/referral', auth, smallBody, async (c) => {
    const body = await json(c)
    const ref = isRecord(body) ? parseHandle(body.ref) : null
    if (!ref) return c.json({ error: 'expected { ref }' }, 400)
    return c.json({ referred: await gifts.refer(c.var.userId, ref) })
  })

  app.post('/donations', smallBody, async (c) => {
    if (!donate) return c.json({ error: 'donations are off' }, 503)
    const body = await json(c)
    const amount = isRecord(body) ? parseDonation(body.amount) : null
    if (!amount) return c.json({ error: 'expected { amount } in whole reais' }, 400)
    const typed = isRecord(body) && typeof body.handle === 'string' ? body.handle.trim() : ''
    const handle = typed ? parseHandle(typed) : null
    if (typed && !handle) return c.json({ error: 'no such player' }, 400)
    if (!donations.take([requestIp((name) => c.req.header(name))], Date.now())) return c.json({ error: 'too many checkouts' }, 429)
    const origin = c.req.header('Origin')
    const base = origin && allowedOrigin(origin) ? origin : SITE
    const page = isRecord(body) && typeof body.page === 'string' && SITE_PATH.test(body.page) ? body.page : '/'
    const locale = (isRecord(body) ? checkoutLocale(body.locale) : null) ?? 'pt'
    const ref = crypto.randomUUID()
    if (!(await supporters.open(ref, handle, 'stripe'))) return c.json({ error: 'no such player' }, 400)
    const url = await donate({ ref, amount, handle, locale, successUrl: `${base}${page}?thanks=${ref}`, cancelUrl: `${base}${page}` })
    return c.json({ url })
  })

  app.get('/donations/:ref', async (c) => {
    const ref = c.req.param('ref')
    const status = DONATION_REF.test(ref) ? await supporters.status(ref) : null
    return status ? c.json(status) : c.json({ error: 'unknown donation' }, 404)
  })

  app.post('/donations/redeem', auth, smallBody, async (c) => {
    const body = await json(c)
    const code = isRecord(body) ? parseCode(body.code) : null
    if (!code) return c.json({ error: 'unknown code' }, 404)
    const redeemed = await supporters.redeem(c.var.userId, code)
    if (!redeemed.ok) return c.json({ error: redeemed.error }, redeemed.error === 'used' ? 409 : 404)
    return c.json({ tier: redeemed.tier })
  })

  app.get('/gems', auth, async (c) => c.json(await gems.status(c.var.userId)))

  app.get('/gems/ledger', auth, async (c) => c.json(await gems.ledger(c.var.userId)))

  app.get('/gems/purchase/:ref', auth, async (c) => {
    const p = await gems.purchase(c.var.userId, c.req.param('ref'))
    return p ? c.json(p) : c.json({ error: 'no such purchase' }, 404)
  })

  app.post('/gems/checkout', auth, smallBody, async (c) => {
    const body = await json(c)
    const pack = isRecord(body) && isGemPackId(body.pack) ? body.pack : null
    // Pages from before one price list per market sent a method and a currency: reais (or Pix, reais only) were Brazil's.
    const legacy = isRecord(body) && (body.currency === 'brl' || body.method === 'pix') ? 'br' : isRecord(body) && body.currency === 'usd' ? 'intl' : null
    const market: GemMarket | null = isRecord(body) && isGemMarket(body.market) ? body.market : legacy
    if (!pack || !market) return c.json({ error: 'expected { pack, market }' }, 400)
    const locale = isRecord(body) ? checkoutLocale(body.locale) : null
    if (!gemCheckout) return c.json({ error: 'checkout is off' }, 503)
    // Brazil's price is Brazil's: from another country the game offers that one's instead.
    if (!marketAllowed(market, requestCountry((name) => c.req.header(name)))) return c.json({ error: 'market' }, 409)
    if (!gems.takeCheckout(c.var.userId)) return c.json({ error: 'too many checkouts' }, 429)
    const origin = c.req.header('Origin')
    const base = origin && allowedOrigin(origin) ? origin : SITE
    const ref = crypto.randomUUID()
    // The pack's gems (a promotion's included) and price as the Loja shows them today: stored now, so a checkout paid after either changed still lands, at what it showed.
    const day = brasiliaDay(new Date())
    const packGems = packGemsOn(pack, day)
    const amount = packPrice(pack, market, day)
    // A once pack bought already, or past the day's limit: 409 with why (`GemCheckoutRefusal`), before any payment opens.
    const refused = await gems.open({ ref, userId: c.var.userId, pack, gems: packGems, provider: 'stripe', market, amount })
    if (refused) return c.json({ error: refused }, 409)
    const opened = await gemCheckout({
      ref,
      userId: c.var.userId,
      pack,
      gems: packGems,
      market,
      amount,
      locale: locale ?? (market === 'br' ? 'pt' : 'en'),
      successUrl: `${base}/?gems=${ref}`,
      // Given up (Stripe's back link): the Boutique's "Não deu certo?" sheet, which offers the same pack again.
      cancelUrl: `${base}/?gems=${ref}&cancel=${pack}`,
    })
    await gems.opened(ref, opened.session)
    return c.json({ url: opened.url })
  })

  app.post('/gems/buy', auth, smallBody, async (c) => {
    const body = await json(c)
    const id = isRecord(body) && isCosmeticId(body.id) ? body.id : null
    const price = id ? cosmeticPrice(id) : null
    if (id && isFree(id)) return c.json({ error: 'owned' }, 409)
    if (!id || price === null || !onSale(id, brasiliaDay(new Date()))) return c.json({ error: 'not sold' }, 404)
    if (!gems.takeBuy(c.var.userId)) return c.json({ error: 'too many buys' }, 429)
    const bought = await gems.buy(c.var.userId, id, price)
    if (!bought.ok) return bought.error === 'gems' ? c.json({ error: 'gems' }, 402) : c.json({ error: 'owned' }, 409)
    return c.json({ balance: bought.balance, owned: bought.owned, locked: bought.locked } satisfies GemBuyResponse)
  })

  app.post('/gems/bundle', auth, smallBody, async (c) => {
    const body = await json(c)
    const id = isRecord(body) && isBundleId(body.id) ? body.id : null
    if (!id || !bundleOnSale(id, brasiliaDay(new Date()))) return c.json({ error: 'not sold' }, 404)
    if (!gems.takeBuy(c.var.userId)) return c.json({ error: 'too many buys' }, 429)
    const bought = await gems.buyBundle(c.var.userId, id)
    if (!bought.ok) return bought.error === 'gems' ? c.json({ error: 'gems' }, 402) : c.json({ error: 'owned' }, 409)
    return c.json({ balance: bought.balance, owned: bought.owned, locked: bought.locked } satisfies GemBuyResponse)
  })

  app.put('/gems/look', auth, smallBody, async (c) => {
    const body = await json(c)
    if (!isRecord(body) || !isRecord(body.look)) return c.json({ error: 'expected { look }' }, 400)
    if (!gems.takeLook(c.var.userId)) return c.json({ error: 'too many changes' }, 429)
    return c.json({ look: await gems.setLook(c.var.userId, body.look) })
  })

  const hookBody = bodyLimit({ maxSize: 64 * 1024 })
  /** A payment a webhook just confirmed (null: a retry, or nothing paid) goes to `revenue`; telling it never fails the webhook. */
  const tell = (r: Revenue | null) => {
    try {
      if (r) revenue(r)
    } catch (err) {
      console.error('revenue capture failed', err)
    }
  }

  app.post('/webhooks/stripe', hookBody, async (c) => {
    if (!webhooks.stripeSecret) return c.json({ error: 'webhook off' }, 503)
    const raw = await c.req.text()
    if (!verifyStripe(raw, c.req.header('Stripe-Signature'), webhooks.stripeSecret, Date.now() / 1000)) return c.json({ error: 'bad signature' }, 401)
    const event: unknown = JSON.parse(raw)
    // A gem pack's payment, refund or dispute; anything else may be a donation.
    const gem = stripeGems(event)
    if (gem) {
      tell(await gems.event(gem))
      return c.json({ received: true })
    }
    const paid = stripeDonation(event, webhooks.stripePaymentLink)
    if (paid) tell(await supporters.paid(paid))
    // A paid session dropped only for its link is usually a mistyped STRIPE_PAYMENT_LINK (ids are case-sensitive).
    const dropped = paid ? null : stripeDonation(event, null)
    if (dropped) console.warn(`stripe session ${dropped.ref} is paid but ignored: its payment link isn't STRIPE_PAYMENT_LINK (${webhooks.stripePaymentLink})`)
    return c.json({ received: true })
  })

  // AbacatePay signs the Standard Webhooks way since 01/10/2026; webhooks made before still send the URL secret and the public-key HMAC.
  app.post('/webhooks/abacatepay', hookBody, async (c) => {
    const secret = webhooks.abacatePaySecret
    if (!secret) return c.json({ error: 'webhook off' }, 503)
    const raw = await c.req.text()
    const standard = { id: c.req.header('webhook-id'), timestamp: c.req.header('webhook-timestamp'), signature: c.req.header('webhook-signature') }
    const ok = standard.signature
      ? verifyStandard(raw, standard, secret, Date.now() / 1000)
      : c.req.query('webhookSecret') === secret && verifyAbacate(raw, c.req.header('X-Webhook-Signature'))
    if (!ok) return c.json({ error: 'bad signature' }, 401)
    const event: unknown = JSON.parse(raw)
    const gem = abacateGems(event)
    if (gem) tell(await gems.event(gem))
    const paid = abacateDonation(event)
    if (paid) tell(await supporters.paid(paid))
    return c.json({ received: true })
  })

  app.post('/webhooks/patreon', hookBody, async (c) => {
    if (!webhooks.patreonSecret) return c.json({ error: 'webhook off' }, 503)
    const raw = await c.req.text()
    if (!verifyPatreon(raw, c.req.header('X-Patreon-Signature'), webhooks.patreonSecret)) return c.json({ error: 'bad signature' }, 401)
    const event = c.req.header('X-Patreon-Event')
    const body: unknown = JSON.parse(raw)
    const member = patreonMember(event, body)
    if (member) await supporters.patreonPledge(member)
    const charge = patreonCharge(event, body, webhooks.patreonCurrency)
    if (charge) tell(await supporters.patreonCharge(charge))
    return c.json({ received: true })
  })

  app.get('/patreon/link', auth, (c) => {
    if (!patreon) return c.json({ error: 'patreon is off' }, 503)
    const origin = c.req.header('Origin')
    const page = c.req.query('page')
    const back = `${origin && allowedOrigin(origin) ? origin : SITE}${page && SITE_PATH.test(page) ? page : '/'}`
    return c.json({ url: patreon.linkUrl(c.var.userId, back, Date.now() / 1000) })
  })

  // Patreon sends the player here, approved (`code`) or not (`error`); either way they go back to the game.
  app.get('/patreon/callback', async (c) => {
    if (!patreon) return c.json({ error: 'patreon is off' }, 503)
    const link = patreon.readState(c.req.query('state'), Date.now() / 1000)
    const code = c.req.query('code')
    const back = (outcome: 'linked' | 'failed') => c.redirect(`${link?.back ?? SITE}?patreon=${outcome}`)
    if (!link || !code) return back('failed')
    try {
      await supporters.linkPatreon(link.userId, await patreon.patronOf(code))
      return back('linked')
    } catch (err) {
      console.error(`patreon link failed for ${link.userId}`, err)
      return back('failed')
    }
  })

  app.delete('/patreon/link', auth, async (c) => {
    if (!patreon) return c.json({ error: 'patreon is off' }, 503)
    await supporters.unlinkPatreon(c.var.userId)
    return c.json({ unlinked: true })
  })

  app.post('/discord/link', auth, async (c) => {
    const linked = await discord.link(c.var.userId).catch((err: unknown) => (console.error('discord link failed', err), null))
    if (!linked) return c.json({ error: 'clerk unavailable' }, 503)
    if (!linked.linked) return c.json({ error: 'no discord account' }, 404)
    return c.json({ username: linked.username, joined: linked.joined })
  })

  app.delete('/discord/link', auth, async (c) => {
    await discord.unlink(c.var.userId)
    return c.json({ unlinked: true })
  })

  /** The player's standing; whether they linked a Patreon only while the server has the Patreon client. */
  const mine = async (userId: string) => {
    const s = await supporters.mine(userId)
    return { ...s, patreon: patreon ? s.patreon : null }
  }

  app.get('/me/supporter', auth, async (c) => c.json(await mine(c.var.userId)))

  app.put('/me/supporter', auth, smallBody, async (c) => {
    const body = await json(c)
    if (!isRecord(body) || typeof body.public !== 'boolean') return c.json({ error: 'expected { public }' }, 400)
    await supporters.setPublic(c.var.userId, body.public)
    return c.json(await mine(c.var.userId))
  })

  app.get('/supporters', async (c) => {
    c.header('Cache-Control', 'public, max-age=60')
    const [wall, hidden] = await Promise.all([supporters.wall(), supporters.hidden()])
    return c.json({ supporters: wall, hidden })
  })

  /** A poll's routes over `POLLS[kind]`: the supporters' at `/poll`, Diamond's at `/poll/diamond`. */
  const pollRoutes = <K extends PollKind>(path: string, kind: K) => {
    app.get(path, async (c) => c.json(await supporters.poll(kind)))
    app.put(path, auth, smallBody, async (c) => {
      const body = await json(c)
      const choice = isRecord(body) && isPollOptionOf(kind, body.choice) ? body.choice : null
      if (!choice) return c.json({ error: 'expected { choice }' }, 400)
      if (!(await supporters.vote(c.var.userId, kind, choice))) return c.json({ error: kind === 'diamond' ? 'diamond supporters only' : 'supporters only' }, 403)
      return c.json(await supporters.poll(kind))
    })
  }
  pollRoutes('/poll', 'supporters')
  pollRoutes('/poll/diamond', 'diamond')

  app.get('/festival', maybeAuth, async (c) => {
    if (!c.var.userId) c.header('Cache-Control', 'public, max-age=30')
    return c.json(await festival.status(c.var.userId))
  })

  app.get('/candy-goal', async (c) => {
    c.header('Cache-Control', 'public, max-age=60')
    return c.json(await candyGoal.status())
  })

  app.get('/present-goal', async (c) => {
    c.header('Cache-Control', 'public, max-age=60')
    return c.json(await presentGoal.status())
  })

  app.post('/christmas/stall/furniture', auth, smallBody, async (c) => {
    const buy = parseStallBuy(await json(c))
    if (!buy) return c.json({ error: 'expected { id, base }' }, 400)
    const price = stallFurniturePrice(buy.id)
    if (price === null) return c.json({ error: 'unsold' }, 404)
    if (!presentGoal.takeBuy(c.var.userId)) return c.json({ error: 'too many buys' }, 429)
    const bought = await presentGoal.buyFurniture(c.var.userId, buy.id, price, buy.base)
    if (!bought.ok) return c.json({ error: bought.error }, STALL_BUY_ERRORS[bought.error])
    return c.json({ save: bought.save, revision: bought.revision, count: bought.count })
  })

  app.post('/festival/donate', auth, smallBody, async (c) => {
    const body = await json(c)
    const amount = isRecord(body) ? parseDonationAmount(body.amount) : null
    if (!isRecord(body) || amount === null) return c.json({ error: 'expected { amount, base }' }, 400)
    const base = typeof body.base === 'number' && Number.isInteger(body.base) ? body.base : null
    if (!festival.takeDonate(c.var.userId)) return c.json({ error: 'too many donations' }, 429)
    const done = await festival.donate(c.var.userId, amount, base)
    if (!done.ok) return c.json({ error: done.error }, DONATE_ERRORS[done.error])
    return c.json({ save: done.save, revision: done.revision, held: done.held, today: done.today })
  })

  app.put('/festival/public', auth, smallBody, async (c) => {
    const body = await json(c)
    if (!isRecord(body) || typeof body.public !== 'boolean') return c.json({ error: 'expected { public }' }, 400)
    if (!festival.takeToggle(c.var.userId)) return c.json({ error: 'too many changes' }, 429)
    await festival.setPublic(c.var.userId, body.public)
    return c.json({ public: body.public })
  })

  app.get('/suggestions', maybeAuth, async (c) => {
    const sort = c.req.query('sort') ?? 'top'
    if (!isSuggestionSort(sort)) return c.json({ error: 'unknown sort' }, 400)
    return c.json({ suggestions: await suggestions.list(sort, c.var.userId) })
  })

  app.post('/suggestions', auth, smallBody, async (c) => {
    const draft = parseSuggestionDraft(await json(c))
    if (!draft) return c.json({ error: 'expected { title, body }' }, 400)
    const posted = await suggestions.post(c.var.userId, draft)
    if (!posted.ok) return c.json({ error: posted.error }, SUGGESTION_ERRORS[posted.error])
    return c.json({ suggestion: posted.suggestion }, 201)
  })

  app.put('/suggestions/:id/vote', auth, smallBody, async (c) => {
    const id = c.req.param('id')
    const body = await json(c)
    const vote = isRecord(body) && isVote(body.vote) ? body.vote : null
    if (vote === null) return c.json({ error: 'expected { vote }' }, 400)
    if (!SUGGESTION_ID.test(id)) return c.json({ error: 'unknown' }, 404)
    const voted = await suggestions.vote(c.var.userId, id, vote)
    if (!voted.ok) return c.json({ error: voted.error }, SUGGESTION_ERRORS[voted.error])
    return c.json({ score: voted.score, vote: voted.vote })
  })

  app.post('/reports', auth, smallBody, async (c) => {
    const draft = parseReport(await json(c))
    if (!draft) return c.json({ error: 'expected { target, run?, reason, note? }' }, 400)
    const reported = await moderation.report(c.var.userId, draft)
    if (reported !== 'stored') return c.json({ error: reported }, REPORT_ERRORS[reported])
    return c.json({ received: true }, 202)
  })

  app.post('/bug-reports', maybeAuth, bodyLimit({ maxSize: 32 * 1024 }), async (c) => {
    const report = parseBugReport(await json(c))
    if (!report) return c.json({ error: 'expected { text, tech? }' }, 400)
    const submitted = await bugReports.submit(report, { userId: c.var.userId, ip: requestIp((name) => c.req.header(name)) })
    return submitted.ok ? c.json({ id: submitted.id }, 201) : c.json({ error: 'too many reports' }, 429)
  })

  /** A relay's signed body, parsed: the JSON, or a response to send back (503 without the secret, 401 for a bad signature, 400 for bad JSON). */
  const relayBody = async (c: Context) => {
    if (!arenaReportSecret) return { error: c.json({ error: 'arena is off' }, 503) }
    const raw = await c.req.text()
    if (!verifyArenaSignature(raw, c.req.header('x-arena-signature'), arenaReportSecret)) return { error: c.json({ error: 'bad signature' }, 401) }
    try {
      return { body: JSON.parse(raw) as unknown }
    } catch {
      return { error: c.json({ error: 'invalid json' }, 400) }
    }
  }

  app.post('/arena/report', bodyLimit({ maxSize: 32 * 1024 }), async (c) => {
    const signed = await relayBody(c)
    if ('error' in signed) return signed.error
    // A match every human left has no result: only its Fair Play lands.
    const gone = parseAbandonedReport(signed.body)
    if (gone) return gone.endedAt > Date.now() + ARENA_CLOCK_SKEW_MS ? c.json({ error: 'invalid report' }, 400) : c.json(await arena.abandoned(gone))
    const r = parseArenaReport(signed.body)
    if (!r || r.endedAt > Date.now() + ARENA_CLOCK_SKEW_MS) return c.json({ error: 'invalid report' }, 400)
    return c.json(await arena.report(r))
  })

  app.post('/coop/report', bodyLimit({ maxSize: 32 * 1024 }), async (c) => {
    const signed = await relayBody(c)
    if ('error' in signed) return signed.error
    const r = parseCoopReport(signed.body)
    if (!r || r.endedAt > Date.now() + ARENA_CLOCK_SKEW_MS) return c.json({ error: 'invalid report' }, 400)
    // A run that doesn't list is still taken (200), so the relay's outbox lets it go.
    const listing = coopListing(r)
    // A Legend run lists only when every seat's legend is one its account captured (the stored save's, not the relay's word alone).
    const vouched = listing !== null && (!listing.result.legend || legendsVouched(listing, await store.capturedLegends(listing.members.map((m) => m.userId))))
    return c.json(listing && vouched ? await coop.report(r, listing) : { run: null, duplicate: false })
  })

  app.post('/arena/tickets', smallBody, async (c) => {
    const signed = await relayBody(c)
    if ('error' in signed) return signed.error
    const ids = isRecord(signed.body) && Array.isArray(signed.body.userIds) ? signed.body.userIds : null
    if (!ids || ids.length > 64 || !ids.every((id): id is string => typeof id === 'string' && id.length > 0 && id.length <= 64)) return c.json({ error: 'expected { userIds }' }, 400)
    return c.json(await arena.tickets(ids))
  })

  const looksLookup = async (c: Context) => {
    const signed = await relayBody(c)
    if ('error' in signed) return signed.error
    const ids = isRecord(signed.body) && Array.isArray(signed.body.userIds) ? signed.body.userIds : null
    if (!ids || ids.length > 64 || !ids.every((id): id is string => typeof id === 'string' && id.length > 0 && id.length <= 64)) return c.json({ error: 'expected { userIds }' }, 400)
    const [looks, legends] = await Promise.all([gems.looks(ids), store.capturedLegends(ids)])
    return c.json({
      looks: Object.fromEntries(ids.map((id) => [id, looks.get(id) ?? {}])),
      legends: Object.fromEntries(ids.map((id) => [id, legends.get(id) ?? []])),
    } satisfies LooksResponse)
  }
  app.post('/looks', smallBody, looksLookup)
  // The old path, for relays deployed before the API's rename: drop it once both relays ask `/looks`.
  app.post('/arena/looks', smallBody, looksLookup)

  app.post('/arena/practice', auth, bodyLimit({ maxSize: 16 * 1024 }), async (c) => {
    const body = await json(c)
    const result = isRecord(body) ? parseArenaResult(body.result) : null
    const slot = isRecord(body) && typeof body.slot === 'number' && Number.isInteger(body.slot) ? body.slot : null
    const key = isRecord(body) && body.key !== undefined ? body.key : null
    if (!result || slot === null || (key !== null && (typeof key !== 'string' || !PRACTICE_KEY.test(key)))) return c.json({ error: 'expected { result, slot, key? }' }, 400)
    if (!arena.takePractice(c.var.userId)) return c.json({ error: 'too many matches' }, 429)
    const stored = await arena.practice(c.var.userId, result, slot, key)
    if (!stored) return c.json({ error: 'not your seat' }, 400)
    return stored.duplicate ? c.json({ duplicate: true }) : c.json({ match: stored.match }, 201)
  })

  app.get('/arena/me', auth, async (c) => c.json(await arena.profile(c.var.userId)))

  app.get('/arena/history', auth, async (c) => {
    const before = queryInt(c.req.query('before'), 0, Number.MAX_SAFE_INTEGER, Date.now() + 86_400_000)
    const limit = queryInt(c.req.query('limit'), 1, 50, ARENA_PAGES.history)
    return c.json(await arena.history(c.var.userId, before, limit))
  })

  app.get('/arena/leaderboard', maybeAuth, async (c) => {
    const current = shownSeason(Date.now()).id
    const season = queryInt(c.req.query('season'), 1, current, current)
    const limit = queryInt(c.req.query('limit'), 1, 100, ARENA_PAGES.board)
    if (!c.var.userId) c.header('Cache-Control', 'public, max-age=30')
    return c.json(await arena.leaderboard(season, limit, c.var.userId))
  })

  /* ---------------- The Poké Realm ---------------- */

  app.get('/realm/me', auth, async (c) => {
    const me = await realm.me(c.var.userId)
    if (!me.ok) return c.json({ error: me.error }, 403)
    return c.json({ handle: me.handle, furniture: me.furniture, base: me.base } satisfies RealmMe)
  })

  app.get('/realm/cities', (c) => {
    c.header('Cache-Control', 'public, max-age=5')
    return c.json(realm.cities() satisfies RealmCities)
  })

  app.get('/realm/friends', auth, async (c) => {
    if (!realm.takeFriends(c.var.userId)) return c.json({ error: 'too many asks' }, 429)
    return c.json((await realm.friends(c.var.userId)) satisfies RealmFriends)
  })

  app.put('/realm/settings', auth, smallBody, async (c) => {
    const next = parseRealmSettings(await json(c))
    if (!next) return c.json({ error: 'expected { showWhere }' }, 400)
    if (!realm.takeSettings(c.var.userId)) return c.json({ error: 'too many changes' }, 429)
    return c.json((await realm.settings(c.var.userId, next)) satisfies RealmSettings)
  })

  app.get('/realm/base/:handle', auth, async (c) => {
    const got = await realm.base(c.var.userId, c.req.param('handle'))
    if (!got.ok) return got.error === 'private' ? c.json({ error: 'private' }, 403) : c.json({ error: 'missing' }, 404)
    return c.json(got.base)
  })

  app.put('/realm/base', auth, bodyLimit({ maxSize: 16 * 1024 }), async (c) => {
    const next = parseBaseSave(await json(c))
    if (!next) return c.json({ error: 'expected { layout, visibility }' }, 400)
    if (!realm.takeSave(c.var.userId)) return c.json({ error: 'too many saves' }, 429)
    const saved = await realm.save(c.var.userId, next)
    if (saved.ok) return c.json({ base: saved.base })
    if (saved.error === 'layout') return c.json({ error: saved.layout }, 400)
    return c.json({ error: saved.error }, 403)
  })

  app.get('/realm/bases', auth, async (c) => {
    const sort = c.req.query('sort') ?? 'top'
    if (sort !== 'top' && sort !== 'new' && sort !== 'friends') return c.json({ error: 'unknown sort' }, 400)
    return c.json({ bases: await realm.list(c.var.userId, sort) })
  })

  app.post('/realm/base/:handle/like', auth, async (c) => {
    if (await realm.closed(c.var.userId)) return c.json({ error: 'banned' }, 403)
    if (!realm.takeLike(c.var.userId)) return c.json({ error: 'too many likes' }, 429)
    const liked = await realm.like(c.var.userId, c.req.param('handle'))
    if (liked.ok) return c.json({ likes: liked.likes })
    return c.json({ error: liked.error }, liked.error === 'private' ? 403 : liked.error === 'self' ? 400 : 404)
  })

  app.post('/realm/furniture/buy', auth, smallBody, async (c) => {
    const buy = parseFurnitureBuy(await json(c))
    if (!buy) return c.json({ error: 'expected { id, pay, base? }' }, 400)
    const price = furniturePrice(buy.id, buy.pay, brasiliaDay(new Date()))
    if (price === null) return c.json({ error: 'not sold' }, 404)
    if (!realm.takeBuy(c.var.userId)) return c.json({ error: 'too many buys' }, 429)
    const bought = await realm.buy(c.var.userId, buy, price)
    if (!bought.ok) return c.json({ error: bought.error }, BUY_ERRORS[bought.error])
    return c.json(bought.pay === 'gems' ? { furniture: bought.furniture, pay: 'gems', balance: bought.balance } : { furniture: bought.furniture, pay: 'coins', save: bought.save, revision: bought.revision })
  })

  app.post('/realm/game/claim', auth, smallBody, async (c) => {
    const claim = parseGameClaim(await json(c))
    if (!claim) return c.json({ error: 'expected { game, outcome, ms, feats }' }, 400)
    const day = brasiliaDay(new Date())
    // An event's game outside its days (Natal's): there's no such game to have played.
    if (!gameOpen(claim.game, day)) return c.json({ error: 'closed' }, 400)
    const coins = coinsFor(claim.game, claim.outcome, claim.ms)
    if (coins === null || !scoreFits(claim.game, claim.outcome, claim.ms)) return c.json({ error: 'outcome' }, 400)
    if (!realm.takeGame(c.var.userId)) return c.json({ error: 'too many claims' }, 429)
    const got = await realm.claim(c.var.userId, claim, coins, day)
    if (!got.ok) return c.json({ error: got.error }, 403)
    return c.json({ coins: got.coins, today: got.today, trophies: got.trophies, furniture: got.furniture, family: got.family, shiny: got.shiny, presents: got.presents } satisfies GameClaimed)
  })

  const CLAW_REFUSALS = { profile: 403, banned: 403, cap: 403, funds: 402, nosave: 409, stale: 409 } as const satisfies Record<ClawRefusal, number>

  app.get('/realm/claw', auth, async (c) => {
    const state = await claw.state(c.var.userId)
    return state ? c.json(state satisfies ClawState) : c.json({ error: 'profile' }, 403)
  })

  app.post('/realm/claw/insert', auth, smallBody, async (c) => {
    const body = parseClawInsert(await json(c))
    if (!body) return c.json({ error: 'expected { base?, mode?, offset? }' }, 400)
    if (!claw.take(c.var.userId)) return c.json({ error: 'too many credits' }, 429)
    const got = await claw.insert(c.var.userId, body.base)
    if (!got.ok) return c.json({ error: got.error }, CLAW_REFUSALS[got.error])
    return c.json({ play: got.play, used: got.used, ...(got.paid ?? {}) } satisfies ClawInsertedBody)
  })

  app.post('/realm/claw/drop', auth, smallBody, async (c) => {
    const body = parseClawDrop(await json(c))
    if (!body) return c.json({ error: 'expected { id, x, y }' }, 400)
    if (!claw.take(c.var.userId)) return c.json({ error: 'too many drops' }, 429)
    const got = await claw.drop(c.var.userId, body.id, body.at)
    if (!got.ok) return c.json({ error: got.error }, got.error === 'missing' ? 404 : 403)
    return c.json(got.dropped)
  })

  const CORNER_REFUSALS = { profile: 403, banned: 403, cap: 403, funds: 402, nosave: 409, stale: 409, tokens: 403, owned: 403, missing: 404, unpurified: 409 } as const satisfies Record<CornerRefusal, number>

  app.get('/realm/corner', auth, async (c) => {
    const state = await corner.state(c.var.userId)
    return state ? c.json(state satisfies CornerState) : c.json({ error: 'profile' }, 403)
  })

  app.post('/realm/corner/buy', auth, smallBody, async (c) => {
    const body = parseCornerBuy(await json(c))
    if (!body) return c.json({ error: 'expected { pack, base }' }, 400)
    if (!corner.take(c.var.userId)) return c.json({ error: 'too many calls' }, 429)
    const got = await corner.buy(c.var.userId, body.pack, body.base)
    if (!got.ok) return c.json({ error: got.error }, CORNER_REFUSALS[got.error])
    return c.json({ tokens: got.tokens, bought: got.bought, ...got.paid })
  })

  app.post('/realm/corner/spin', auth, smallBody, async (c) => {
    const body = parseCornerSpin(await json(c))
    if (!body) return c.json({ error: 'expected { bet, nonce }' }, 400)
    if (!corner.take(c.var.userId)) return c.json({ error: 'too many spins' }, 429)
    const got = await corner.spin(c.var.userId, body.bet, body.nonce)
    if (!got.ok) return c.json({ error: got.error }, CORNER_REFUSALS[got.error])
    return c.json(got.spun satisfies CornerSpun)
  })

  app.post('/realm/corner/sweep/start', auth, smallBody, async (c) => {
    if (!corner.take(c.var.userId)) return c.json({ error: 'too many calls' }, 429)
    const got = await corner.deal(c.var.userId)
    if (!got.ok) return c.json({ error: got.error }, CORNER_REFUSALS[got.error])
    return c.json(got.swept satisfies CornerSwept)
  })

  app.post('/realm/corner/sweep/flip', auth, smallBody, async (c) => {
    const body = parseCornerFlip(await json(c))
    if (!body) return c.json({ error: 'expected { id, at }' }, 400)
    if (!corner.take(c.var.userId)) return c.json({ error: 'too many calls' }, 429)
    const got = await corner.flip(c.var.userId, body.id, body.at)
    if (!got.ok) return c.json({ error: got.error }, CORNER_REFUSALS[got.error])
    return c.json(got.swept satisfies CornerSwept)
  })

  app.post('/realm/corner/sweep/bank', auth, smallBody, async (c) => {
    const body = parseCornerBank(await json(c))
    if (!body) return c.json({ error: 'expected { id }' }, 400)
    if (!corner.take(c.var.userId)) return c.json({ error: 'too many calls' }, 429)
    const got = await corner.bank(c.var.userId, body.id)
    if (!got.ok) return c.json({ error: got.error }, CORNER_REFUSALS[got.error])
    return c.json(got.swept satisfies CornerSwept)
  })

  app.post('/realm/corner/redeem', auth, smallBody, async (c) => {
    const body = parseCornerRedeem(await json(c))
    if (!body) return c.json({ error: 'expected { prize, target? }' }, 400)
    if (!corner.take(c.var.userId)) return c.json({ error: 'too many calls' }, 429)
    const got = await corner.redeem(c.var.userId, body.prize, body.target)
    if (!got.ok) return c.json({ error: got.error }, CORNER_REFUSALS[got.error])
    return c.json({ tokens: got.tokens, gift: got.gift } satisfies CornerRedeemed)
  })

  const CHALET_REFUSALS = { closed: 403, opened: 409, locked: 403, today: 403 } as const satisfies Record<ChaletRefusal, number>

  // Natal 2026's Presente do dia: the day is this server's (Brasília), one wrapped box a day, the golden one from Christmas Day.
  app.get('/christmas', auth, async (c) => c.json((await chalet.state(c.var.userId)) satisfies ChaletState))

  app.post('/christmas/open', auth, smallBody, async (c) => {
    const body = parseChaletOpen(await json(c))
    if (!body) return c.json({ error: 'expected { box }' }, 400)
    if (!chalet.take(c.var.userId)) return c.json({ error: 'too many calls' }, 429)
    const got = await chalet.open(c.var.userId, body.box)
    if (!got.ok) return c.json({ error: got.error }, CHALET_REFUSALS[got.error])
    return c.json({ state: got.state, gift: got.gift, gems: got.gems })
  })

  const SAFARI_REFUSALS = { profile: 403, banned: 403, cap: 403, funds: 402, nosave: 409, stale: 409, closed: 403 } as const satisfies Record<SafariRefusal, number>

  app.get('/realm/safari', auth, async (c) => {
    const state = await safari.state(c.var.userId)
    return state ? c.json(state satisfies SafariState) : c.json({ error: 'profile' }, 403)
  })

  app.post('/realm/safari/start', auth, smallBody, async (c) => {
    const body = parseSafariStart(await json(c))
    if (!body) return c.json({ error: 'expected { base?, mode?, offset? }' }, 400)
    if (!safari.take(c.var.userId)) return c.json({ error: 'too many sessions' }, 429)
    const got = await safari.start(c.var.userId, body)
    if (!got.ok) return c.json({ error: got.error }, SAFARI_REFUSALS[got.error])
    return c.json({ session: got.session, used: got.used, ...(got.paid ?? {}) } satisfies SafariStartedBody)
  })

  app.post('/realm/safari/act', auth, smallBody, async (c) => {
    const body = parseSafariAct(await json(c))
    if (!body) return c.json({ error: 'expected { id, turn, action, slot? }' }, 400)
    if (!safari.take(c.var.userId)) return c.json({ error: 'too many actions' }, 429)
    const got = await safari.act(c.var.userId, body.id, body.turn, body.action)
    if (!got.ok) return c.json({ error: got.error }, got.error === 'missing' ? 404 : got.error === 'stale' || got.error === 'illegal' ? 409 : 403)
    return c.json(got.acted satisfies SafariActed)
  })

  const DIG_REFUSALS = { profile: 403, banned: 403, cap: 403, funds: 402, nosave: 409, stale: 409 } as const satisfies Record<DigRefusal, number>

  app.get('/realm/dig', auth, async (c) => {
    const state = await dig.state(c.var.userId)
    return state ? c.json(state satisfies DigState) : c.json({ error: 'profile' }, 403)
  })

  app.post('/realm/dig/start', auth, smallBody, async (c) => {
    const body = parseDigStart(await json(c))
    if (!body) return c.json({ error: 'expected { partner, base }' }, 400)
    if (!dig.take(c.var.userId)) return c.json({ error: 'too many walls' }, 429)
    const got = await dig.start(c.var.userId, body.base, body.partner)
    if (!got.ok) return c.json({ error: got.error }, DIG_REFUSALS[got.error])
    return c.json({ wall: got.wall, used: got.used, ...(got.paid ?? {}) } satisfies DigStartedBody)
  })

  app.post('/realm/dig/hit', auth, smallBody, async (c) => {
    const body = parseDigHit(await json(c))
    if (!body) return c.json({ error: 'expected { id, seq, tool, cell }' }, 400)
    if (!dig.take(c.var.userId)) return c.json({ error: 'too many hits' }, 429)
    const got = await dig.hit(c.var.userId, body.id, body.seq, body.tool, body.cell)
    if (!got.ok) return c.json({ error: got.error }, got.error === 'missing' ? 404 : got.error === 'seq' || got.error === 'empty' || got.error === 'over' ? 409 : 403)
    return c.json(got.answer)
  })

  app.post('/realm/dig/stop', auth, smallBody, async (c) => {
    const body = parseDigStop(await json(c))
    if (!body) return c.json({ error: 'expected { id }' }, 400)
    if (!dig.take(c.var.userId)) return c.json({ error: 'too many stops' }, 429)
    const got = await dig.stop(c.var.userId, body.id)
    if (!got.ok) return c.json({ error: got.error }, got.error === 'missing' ? 404 : 403)
    return c.json({ end: got.end })
  })

  app.get('/realm/book', auth, async (c) => {
    const got = await realm.book(c.var.userId)
    if (!got.ok) return c.json({ error: got.error }, 403)
    return c.json(got.book satisfies RealmBook)
  })

  app.post('/realm/errands/claim', auth, smallBody, async (c) => {
    const claim = parseErrandClaim(await json(c))
    if (!claim) return c.json({ error: 'expected { id }' }, 400)
    if (!realm.takeErrand(c.var.userId)) return c.json({ error: 'too many claims' }, 429)
    const got = await realm.claimErrand(c.var.userId, claim.id)
    if (!got.ok) return c.json({ error: got.error }, got.error === 'profile' || got.error === 'banned' ? 403 : 409)
    return c.json({ coins: got.coins, presents: got.presents, book: got.book } satisfies ErrandClaimed)
  })

  app.get('/realm/boards/:game', maybeAuth, async (c) => {
    const game = c.req.param('game')
    const period = c.req.query('period') ?? 'day'
    // A game outside its days (`gameOpen`) has no board to show.
    if (!isMinigameId(game) || !isGameBoardPeriod(period) || !gameOpen(game, brasiliaDay(new Date()))) return c.json({ error: 'unknown board' }, 400)
    // Signed in, never from the browser's cache: "Ver placar" right after a claim must show it.
    c.header('Cache-Control', c.var.userId ? 'private, no-store' : 'public, max-age=30')
    return c.json((await realm.board(game, period, brasiliaDay(new Date()), c.var.userId)) satisfies GameBoard)
  })

  app.post('/realm/report', auth, smallBody, async (c) => {
    const report = parseRealmReport(await json(c))
    if (!report) return c.json({ error: 'expected { handle, reason, city }' }, 400)
    if (await realm.closed(c.var.userId)) return c.json({ error: 'banned' }, 403)
    const reported = await realm.report(c.var.userId, report)
    if (reported !== 'stored') return c.json({ error: reported }, REALM_REPORT_ERRORS[reported])
    return c.json({ received: true })
  })

  app.post('/realm/identity', smallBody, async (c) => {
    const signed = await relayBody(c)
    if ('error' in signed) return signed.error
    const ids: IdentityRequest['userIds'] | null = isRecord(signed.body) && Array.isArray(signed.body.userIds) ? signed.body.userIds : null
    if (!ids || ids.length > IDENTITY_BATCH || !ids.every((id): id is string => typeof id === 'string' && id.length > 0 && id.length <= 64)) return c.json({ error: 'expected { userIds }' }, 400)
    return c.json(await realm.identity(ids))
  })

  app.post('/realm/visit', smallBody, async (c) => {
    const signed = await relayBody(c)
    if ('error' in signed) return signed.error
    const b = signed.body
    if (!isRecord(b) || typeof b.visitor !== 'string' || !b.visitor || b.visitor.length > 64 || typeof b.owner !== 'string' || b.owner.length > 64) return c.json({ error: 'expected { visitor, owner, city }' }, 400)
    return c.json(await realm.visit(b.visitor, b.owner))
  })

  app.post('/realm/presence', bodyLimit({ maxSize: 64 * 1024 }), async (c) => {
    const signed = await relayBody(c)
    if ('error' in signed) return signed.error
    const report = parsePresenceReport(signed.body)
    if (!report) return c.json({ error: 'invalid presence' }, 400)
    realm.presence(report)
    return c.json({ ok: true })
  })

  app.post('/realm/deeds', bodyLimit({ maxSize: 128 * 1024 }), async (c) => {
    const signed = await relayBody(c)
    if ('error' in signed) return signed.error
    const entries = parseDeedsReport(signed.body)
    if (!entries) return c.json({ error: 'invalid deeds' }, 400)
    return c.json((await realm.deeds(entries)) satisfies DeedsAnswer)
  })

  /** The desk's routes, all behind a valid token whose user Clerk says is admin. Everyone else gets 403, whatever they send. */
  const desk = new Hono<Auth>()

  desk.use(auth, async (c, next) => {
    if (!(await admin.isAdmin(c.var.userId))) return c.json({ error: 'forbidden' }, 403)
    await next()
  })

  desk.get('/', (c) => c.json({ admin: true }))

  desk.get('/users', async (c) => {
    const q = parseAdminQuery(c.req.query('q'))
    if (!q) return c.json({ error: 'expected ?q= a handle or an email' }, 400)
    return c.json({ users: await admin.search(q) })
  })

  desk.post('/gifts', smallBody, async (c) => {
    const body = await json(c)
    const content = isRecord(body) ? parseAdminGift(body.content) : null
    if (!isRecord(body) || typeof body.userId !== 'string' || typeof body.request !== 'string' || !content) {
      return c.json({ error: 'expected { userId, content, request }' }, 400)
    }
    const outcome = await admin.send(c.var.userId, body.userId, content, body.request)
    if (outcome === 'unknown' || outcome === 'bad request') return c.json({ error: outcome }, SEND_ERRORS[outcome])
    return c.json({ sent: outcome === 'sent' })
  })

  desk.get('/gifts', async (c) => c.json({ gifts: await admin.recent() }))

  desk.put('/suggestions/:id', smallBody, async (c) => {
    const id = c.req.param('id')
    const body = await json(c)
    const status = isRecord(body) && isSuggestionStatus(body.status) ? body.status : null
    if (!status) return c.json({ error: 'expected { status }' }, 400)
    if (!SUGGESTION_ID.test(id) || !(await suggestions.setStatus(id, status))) return c.json({ error: 'unknown' }, 404)
    console.log(`admin ${c.var.userId} set suggestion ${id} to ${status}`)
    return c.json({ status })
  })

  desk.get('/reports', async (c) => c.json(await moderation.open()))

  desk.post('/moderation', smallBody, async (c) => {
    const m = parseModeration(await json(c))
    if (!m) return c.json({ error: 'expected { userId, action, run?, reason? }' }, 400)
    const done = await moderation.act(c.var.userId, m)
    return done ? c.json(done) : c.json({ error: 'unknown' }, 404)
  })

  desk.get('/festival', async (c) => c.json({ donations: await festival.held() }))

  for (const action of ['approve', 'void'] as const) {
    desk.post(`/festival/:id/${action}`, async (c) => ((await festival.review(c.var.userId, c.req.param('id'), action)) ? c.json({ ok: true }) : c.json({ error: 'unknown' }, 404)))
  }

  desk.get('/realm', async (c) => c.json(await realm.desk()))

  desk.post('/realm/moderation', smallBody, async (c) => {
    const m = parseRealmModeration(await json(c))
    if (!m) return c.json({ error: 'expected { userId, action, days?, reason? }' }, 400)
    const done = await realm.act(c.var.userId, m)
    return done ? c.json(done) : c.json({ error: 'unknown' }, 404)
  })

  const REVIEW_REFUSALS = { unknown: 404, state: 409 } as const satisfies Record<ReviewRefusal, number>

  desk.get('/creators', async (c) => c.json(await creators.desk()))

  for (const action of CREATOR_REVIEWS) {
    desk.post(`/creators/:userId/${action}`, async (c) => {
      const done = await creators.review(c.var.userId, c.req.param('userId'), action)
      return done.ok ? c.json({ status: done.status }) : c.json({ error: done.error }, REVIEW_REFUSALS[done.error])
    })
  }

  app.route('/admin', desk)

  app.onError((err, c) => {
    // A lock waited on past `LOCK_WAIT.timeout`: the transaction rolled back whole, and the game sends it again.
    if (isLockTimeout(err)) {
      console.warn(`lock timeout: ${c.req.method} ${c.req.routePath}`)
      return busy(c)
    }
    console.error(err)
    report(err, { userId: c.var.userId, method: c.req.method, route: c.req.routePath })
    return c.json({ error: 'internal error' }, 500)
  })

  return app
}
