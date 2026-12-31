# Co-op relay

The room relay for co-op: a Cloudflare Worker that packs many rooms into each
Durable Object (a **shard**, `ShardObject`, SQLite storage). Each room owns its
run's clock (60 Hz, ticks derived from elapsed time), stamps inputs into the
next unsent tick, broadcasts frames without waiting on storage, writes the
input log once a second, compares the players' state hashes, keeps the latest
snapshot a majority agreed on, heals a diverged client and records a desync
dump. It runs no game code: it imports only `../src/net/protocol.ts` and the
Arena's wire and queue rules (`src/net/arena.ts`, `src/net/arenaQueue.ts`,
`src/data/arenaRanked.ts`), which import nothing else (a test checks it).

**Why shards.** Cloudflare bills a Durable Object's wall-clock time at 128 MB,
whatever it uses, and a room never sleeps (the relay owns its clock): one room
per object cost ~US$0.0058 a room-hour. A room uses ~1.1% of a core (130 s of
CPU over 11.9k s active, production, 2026-10-23) and sends ~6 messages a second,
so one object carries a couple of dozen (Limits and costs, below).

**Shards and codes** (`src/shards.ts`). A shard is named `<region>:<index>`: the
location hint of the room's host (`hintFor`, or the `region` a `POST /rooms` asks
for, as a group move does), `auto` without one, and an index from 0 to 30. Its
object is created with that `locationHint` (an object stays where it was first
made; an empty one is evicted and costs nothing). A room's code names its shard,
so `GET /rooms/<code>/ws` goes straight there with no lookup: 5 characters of
`ROOM_CODE_ALPHABET`, the first a letter of `RELAY_HOMES.cf` whose position
mod 8 is the region, the second the index, two random ones and a check
character over the other four. The game sees an ordinary Cloudflare code
(nothing changed under `src/`).

**Filling.** `POST /rooms` asks the region's shards in order, 0 first: a shard
refuses a create past `ROOMS_PER_SHARD` rooms (24 by default; a room the group
moved away from doesn't count) or while it takes more than 600 messages a
second (`INBOUND_BUDGET`, measured over 10 s), and the Worker asks the next. So
rooms fill a few shards rather than spreading (packing only pays when rooms
share an object), and no central object sits on the create or connect path; a
create costs one round trip to the shard per full shard before it.

**One room never takes the others down.** A room's step that throws restarts
only that room from its storage (its sockets closed with 1012, the clients
reconnect and resume), as on the VPS relay.

**Storage.** Each room keeps its keys in its shard: `room:<code>` (the room's
JSON) and `r:<code>:log:…`/`r:<code>:snap:…` (the log batches and snapshot
chunks of `src/store.ts`, shared with the other shells). A shard restart loads
every `room:` key back; a room that expires (idle, or 6 h old) has all its keys
deleted. The output gate is the whole object's, so a write that took it would
hold every room's frames until it committed (19–33 ms p50, up to 1.1 s
measured): every write in a shard, the room saves and the alarm included, goes
with `allowUnconfirmed`. As on the VPS relay, a step's writes are all issued
before anything it sends, in one synchronous turn, which the runtime commits as
one atomic batch, batches in order. The window this opens: a crash may lose a
room's newest steps that its clients already heard (a commit's time of them),
not only its newest second of log: a seat (it rejoins), a run's start (the room
is back in its lobby) or end, an agreed snapshot (the one before it stays, its
chunks deleted in the same batch or not at all). The clock bound still covers
it: written 3 s ahead with every batch (never under 2 s, so a lost batch is
covered while its commit takes under 2 s; the worst measured took 1.1 s), only
growing, and carried by every save too, so the restarted room never sends a
tick twice; the clients resume from their own state, and the hash check heals
anyone who rebuilt without it. The cost: after a restart the clock resumes at
the bound, so the players get 2 to 3 s of ticks without their input.

**Timers.** One frame timer per running room (each room's clock has its own
phase, so one shard-wide loop would make every room late by up to a frame), and
one alarm per shard: the earliest of its rooms' deadlines, which wakes only the
rooms whose own came.

**A code with no room** (expired, mistyped, or naming no shard: a VPS relay's)
gets a socket that says `refused` (`unavailable`) and closes, from the shard or
straight from the Worker (`noSuchRoom` in `src/shell.ts`), as a room's own
refusal does. The one-room `RoomObject` of the rooms made before shards is gone
(`v3` deletes its class; `ShardObject` came with `v2`).

- `src/room.ts`: the room as a pure state machine (all the rules, tested in `test/room.test.ts`).
- `src/shardObject.ts`: the Durable Object, a thin shell doing each of its rooms' storage, sockets and timers.
- `src/shards.ts`: shard codes, the fill rule and the alarm's scheduling (pure, tested in `test/shards.test.ts`).
- `src/shell.ts`: what the Worker and the shards share (auth, where the isolate runs, timeouts, the answer for a code with no room).
- `src/vault.ts`: one Durable Object keeping desync dumps after their room is gone (30 days, the newest 500, pruned by its alarm), and the lab's kept runs (below).
- `src/telemetry.ts`: what makes every run diagnosable (below), kept out of the room's rules.
- `src/index.ts`: the Worker routes; `src/auth.ts`: Clerk session tokens (RS256 against the JWKS).
- `src/coopQueue.ts` / `src/coopQueueObject.ts`: the co-op's public queue, its rules (pure, `test/coopQueue.test.ts`) and its Durable Object; `src/siteBuild.ts`: the site's build id, asked at most once a minute (both queues).
- `src/matchmaker.ts` / `src/matchmakerObject.ts`: the Arena's queue, its rules (pure, `test/matchmaker.test.ts`) and its Durable Object; `src/report.ts`: the signed posts to the API and the outbox of match reports (below, Arena).

```bash
npm install
npm test             # vitest in the Workers runtime (pure rules, restarts of one room and of a shard of them)
npm run typecheck    # wrangler types + tsc
npm run dev          # wrangler dev on :8791
npm run deploy       # ps-coop-dev on workers.dev (also allows Vercel previews)
npm run deploy:prod  # ps-coop on coop.pokemonsurvivors.com and workers.dev (only pokemonsurvivors.com)
node scripts/probe.mjs --bots 3 --secs 40 --desync --rejoin   # bots against a deployed relay
```

## Addresses

| Worker | Address the game uses | Also answers on |
|---|---|---|
| `ps-coop` (`env.production`) | `https://coop.pokemonsurvivors.com` (the site's `VITE_COOP_URL`) | `https://ps-coop.pedrobarretto.workers.dev` |
| `ps-coop-dev` | `https://ps-coop-dev.pedrobarretto.workers.dev` (dev builds' `DEV_RELAY`) | |

Mainland China blocks `*.workers.dev` by SNI (and poisons its DNS), so the live site names the
relay by a domain of ours: a Workers Custom Domain on the `pokemonsurvivors.com` zone (`routes`
with `custom_domain: true`; the deploy creates its DNS record and certificate, never by hand).
`workers_dev` stays on so tabs of builds made before the switch still connect; turn it off once
no build in the wild names it (a tab lives days at most). The hostname changes nothing inside:
rooms are placed by the player's continent (`hintFor`, from `request.cf`, the client's IP), so
mainland China, Hong Kong and Taiwan (all `AS`) still get `apac` shards. What it doesn't change:
on the zone's plan a mainland player meets Cloudflare outside the mainland (often its US west
coast colos, by the carriers' routes; `conn.open`'s `colo` says which), so the hop to an `apac`
shard can be long. Origins are checked by `Origin` (`ALLOWED_ORIGINS`), never by host.

## Endpoints

- `POST /rooms` `{ v, build, region? }` → `{ code, region, claim }`. The room lives near the host
  (location hint from the request's continent, or `region`). Whoever says `claim` in its `hello`
  becomes its host (the room a group moves to, below, where teammates may land first).
- `GET /rooms/<code>/ws`: the WebSocket. The first message is `hello`. Co-op is for signed-in
  players (a Clerk session token in `hello.auth`): a guest hello is refused with `signIn`, except
  where `ALLOW_GUESTS` is `on` (the dev relay and local `wrangler dev`, for the soak, the in-tab
  bots and dev builds; `env.production` has it `off`).
- `GET /arena/queue`: the WebSocket to the Arena's matchmaker (below, Arena).
- `GET /coop/queue`: the WebSocket to the co-op's public queue (below, Co-op's public queue).
- `GET /health`: the Worker answering (no Durable Object is touched).
- `GET /admin/dumps` (the last 100) and `GET /admin/dumps/<id>` (gzipped JSON), with
  `Authorization: Bearer <ADMIN_TOKEN>`. Without the token they answer 404.
- `GET /admin/shards/<region>:<index>` (e.g. `enam:0`), same token: the shard's rooms (phase,
  sockets, running), its sockets and inbound rate, and its last minute's `shard.stats`.

## Secrets

`ADMIN_TOKEN` is set with `wrangler secret put ADMIN_TOKEN` (add `--env production` for
`ps-coop`). The tokens are in `~/.config/ps-coop/dev-admin-token` and `prod-admin-token` on
Pedro's Mac (mode 600). To fetch a dump:

```bash
H="Authorization: Bearer $(cat ~/.config/ps-coop/dev-admin-token)"
curl -s -H "$H" https://ps-coop-dev.pedrobarretto.workers.dev/admin/dumps
curl -s -H "$H" https://ps-coop-dev.pedrobarretto.workers.dev/admin/dumps/<id> | gunzip > dump.json
```

Production's are the same paths on `https://coop.pokemonsurvivors.com` with `prod-admin-token`.

A dump has `meta` (room, build, region, the run's start with seed and loadouts, the
hashes reported at the diverged tick, seats with builds and user agents), `log`
(`[tick, entries]` for every tick with inputs) and `hashes` (`[tick, {seat: hash}]`).
Re-simulating `meta.run` with `log` reproduces the run.

## Arena

The Arena (a 4v4 or 3v3 match, `src/game/versus.ts`) rides the co-op pipeline: a room whose settings say
`mode: 'versus'` and a deterministic match in which the seats nobody takes are bots. The relay adds
four things, all additive (no `PROTOCOL` bump: a client or relay before them works as it did):

- **Rooms of a format's size.** An Arena room seats both teams of its format (`settings.format`,
  `src/data/arenaFormats.ts`: 8 for the standard 4v4, the default when absent, 6 for the `quick`
  3v3; at most `MAX_ARENA_PLAYERS`); a co-op room stays at 4, and the host can't switch a room to
  anything that seats fewer than it holds (back to co-op, a 4v4 of 7 to the 3v3: `seatCap` in
  `src/room.ts`). A report's seats follow the format too (6 slots for a 3v3).
- **Locked rooms.** The matchmaker makes a room with an `ArenaLock` (the queue, its format when not the standard, whether it's rated,
  the matched identities and their teams): only those players sit down, each loadout's `team` is
  forced to theirs, the settings are the match's (`MatchedSettings`) for good, the host can't kick,
  move or start, and the run starts by itself once every matched player has a loadout in, or
  `joinTimeout` (20 s) after the room was made with whoever did (the game plays the rest as bots;
  nobody: the room goes).
- **Result consensus and the report.** Each client's `over` of an Arena match carries its
  `ArenaResult` as JSON (`result`, opaque here). When the run ends (the hash majority, as for
  co-op), the result more than half of the end's voters sent is posted to the API as an
  `ArenaReport` (`POST <ARENA_API_URL>/arena/report`, header `x-arena-signature`: hex HMAC-SHA256
  of the raw body with `ARENA_REPORT_SECRET`): kind `room` for a friends' room, else its queue's,
  `ranked` only when the matchmaker rated it and at least `minHumansRanked` humans played;
  `confirmed` only when at least `minHumansRanked` of them agreed on the result (unconfirmed, the API
  rates only who left, as a loss: no lone client rates a match, no leaver dodges one); seats by slot
  (Clerk user id and handle, bots' slots null, `left` for a human who left the run). Once per run. It goes into an
  outbox: posted at once, retried with backoff (5 s, 30 s, 2 min, 10 min, 30 min, 1 h) on a 5xx,
  408, 429 or no answer, dropped on any other 4xx; the shard keeps it under `out:<id>` and its alarm
  retries (it outlives the room); the VPS relay keeps it in `vault.db` (`outbox`) with a timer. The
  id is `<room>-<run>-<endedAt>` (`coop-` before it for a co-op run); the API dedupes a retry that
  had landed by room and run. Each entry keeps its path (one stored before paths reads as `/arena/report`).
- **Co-op boards' report.** A run-mode room's clients send their `CoopResult` on `over` the same way
  (`src/game/coopBoard.ts`). A run of 2 to 4 players whose end's voters agree on it (more than half
  of them) is posted as a `CoopReport` (`src/net/coopReport.ts`, `POST <ARENA_API_URL>/coop/report`,
  signed and kept in the same outbox): seats by slot (Clerk id and handle, `left` for a leaver), the
  result and its `votes`, and what the relay saw of the run (`startedAt`, its tick 0's wall clock, and
  the `ticks` it sent). The API decides what lists (accounts only, 2+ votes). A room of one, a
  split result, a run its room closed on mid-run or a result whose `time` runs past the ticks sent
  (`relayedTimeFits`: agreeing clients can be one person's accounts) is never reported; the last is
  logged as `coop.refused`.
- **The matchmaker** (`GET /arena/queue`, one `Matchmaker` Durable Object for everyone, created on
  the US east coast): the first message is `queue` (`QueueClientMessage` in `src/net/arena.ts`)
  with its auth, checked like a room's hello (a guest only where `ALLOW_GUESTS` is `on`), and its
  `format` (absent: the standard 4v4, as every client before formats; Ranked only in a format that
  has it, else the message is dropped). Tickets pool by queue, format and build. One ticket
  per account (`refused: duplicate`); a build other than the site's (`SIM_BUILD_URL`, its
  `/sim-build.json`, read at most once a minute) is refused (`build`), and so are tickets waiting
  on one after a deploy (not on the dev relay, which has no `SIM_BUILD_URL`: Vercel previews share
  it); `ARENA_QUEUE=off` closes it (`closed`). New accounts' MMR comes from `POST
  <ARENA_API_URL>/arena/tickets` (`{ userIds }`, signed the same way; no answer: `mmr.start`). Every
  second (`formMatches`): pools by kind and build, the oldest party anchors a match within its MMR
  window (`mmrWindow`), parties stay on one team and solo humans spread across both
  (`splitTeams`), the match goes at 8 humans or once
  its anchor waited `botsAfter` (bots fill the rest), a ranked match of fewer than
  `minHumansRanked` humans plays unrated (`matched.ranked: false`). Its locked room is made in a
  shard of the region most of its players are nearest, everyone gets `matched` (room, team) and the
  socket closes; the rest get `queued` (waited, found, botsIn). Tickets live in memory: a restart
  drops the sockets and clients queue again. **Cloudflare only in v1**: the VPS relay seats Arena
  rooms of 8 and reports their results, but has no queue, so matchmade rooms are always
  Cloudflare's.

**Secrets and vars.** `ARENA_REPORT_SECRET` (`wrangler secret put ARENA_REPORT_SECRET --env
production`; the API's `ARENA_REPORT_SECRET`, the same value) and `ARENA_API_URL` (a var:
`https://api.pokemonsurvivors.com` in `env.production`, unset on the dev relay so dev matches never
reach the production ladder). Without both, nothing is posted (`arena.report.noApi` in the logs)
and every queued account matches at `mmr.start`. On the VPS relay they are env vars of the
Dokploy app, and its watch paths need `src/net/arena.ts`, `src/net/arenaQueue.ts`, `src/net/coopReport.ts`,
`src/net/looks.ts` and `src/data/arenaRanked.ts` too (the image bundles them).

**Running it locally.** `npm run dev` (wrangler dev on :8791, guests on). For reports and MMR
against a local API (`npm run dev --prefix server`, :3000), put in `relay/.dev.vars`:

```
ARENA_API_URL=http://localhost:3000
ARENA_REPORT_SECRET=dev-arena-secret   # the same value as the API's ARENA_REPORT_SECRET
```

A client queues with `new WebSocket('ws://localhost:8791/arena/queue')`, sends
`{ t: 'queue', kind: 'casual', starter: 'pikachu', party: null, build, auth: { kind: 'guest', id } }`
(a guest id of 16 to 64 `[A-Za-z0-9_-]`; `build` the game's `__SIM_BUILD__`, which the room will
require), waits for `matched` and joins `matched.room` on the same relay like any room (`hello`,
then a loadout). Eight sockets match at once; fewer wait `botsAfter` (90 s in both queues).

## Co-op's public queue

Encontrar parceiro (`src/ui/coopQueue.ts` in the game): `GET /coop/queue`, one `CoopMatchmaker`
Durable Object for everyone (`src/coopQueueObject.ts`), its wire in `src/net/coopQueue.ts` and its
rules in `src/coopQueue.ts`. The first message is `queue` (difficulty, or any; the Modo Lendário or
not; rooms to avoid; the build) with its auth, checked like a room's hello.

- **Who pairs with whom** (`formPairs`, every second, the oldest ticket first): two accounts on the
  same build and mode, on a difficulty both take. The build is the simulation's id
  (`__SIM_BUILD__`, `RULES_VERSION` included), and one other than the site's (`SIM_BUILD_URL`) is
  refused (`build`), waiting tickets too after a deploy.
- **The room is an ordinary one**: made in a shard near the one who waited longest, unlocked, on
  the settings the pair asked for. The first in hosts, and its code, link, kick, friends' invites and
  the host's Start (which moves it to the relay best for both) work as in any room.
- **Distance.** The queue knows a player's place only by their location hint (`hintFor`, their
  connection's continent). Players near each other pair at once; far ones (`isFar`) once either
  waited 15 s (`farAfter`), and both are told (`matched.far`). In the room, the members' measured
  round trips take over (the host's Start).
- **One seat, one partner.** A ticket is in one pair at most, and is out of the pairing while its room
  is made. Both must still be there once it is: else the one left keeps its place and its wait, and the room,
  whose code nobody heard, expires empty (`TIMES.idle`, 10 min).
- **Nobody stuck.** A cancel or a closed socket leaves at once; a ticket silent for 20 s
  (`silent`) is dropped, and one that waited 15 min (`maxWait`) is told so (`timeout`). One ticket per
  account, the newest (`replaced` for the other tab or device).
- **Who isn't paired again.** The last pairs (at most 400, for 6 h: the room's code and the two account ids) are the only thing
  stored (key `matches`). Two who parted less than 10 min ago pair again only after 30 s with nobody
  else; and a client names in `avoid` the rooms where one of the two removed the other: never again, while remembered.
- **What a ticket learns**: how long it waited, then a room code. Never who or how many wait.

`COOP_QUEUE=off` (a var) closes it: tickets are refused with `closed`, and links, codes and
invites go on. The Durable Object is migration `v5` in `wrangler.jsonc`, applied by the deploy; a
`wrangler rollback` can't cross it, so the var is the way to turn the queue off. **Deploy
the relay before the site**: a game that asks a relay without the route says the queue isn't answering
after a few tries, and the rest of co-op works. The VPS relay has no queue; a matched room may
still move there at Start.

Two clients on a local relay: `npm run dev` here, `VITE_COOP_URL=http://localhost:8791 npm run dev`
at the root, and `ps.coop('queue', 'go')` in two browsers (not two tabs: they share the guest id).

## Telemetry

JSON lines in Workers Logs (observability is on), one per event:

Every line from a shard carries its name (`shard`, e.g. `enam:0`).

- `shard.boot`: a shard started (`colo`, how many rooms and sockets it brought back); `do.boot`: each of its rooms started (`colo`: where it runs, from Cloudflare's trace asked once per isolate; the run and tick it resumes at).
- `shard.stats`: once a minute while a run's clock runs, the shard's rooms, running rooms, sockets, inbound messages a second, frames sent and the frame timers' lateness (p50, p99, max ms) all rooms together. `room.error`: a room's step threw and the room started over (`fatal`: it failed again and left memory).
- `conn.open` / `conn.close`: a socket, with where it meets Cloudflare (`colo`, `country`, `asn`, `rtt`: the edge's TCP round trip, set by the Worker in `X-PS-Edge`), and at close its code or the relay's reason and how long it lived.
- `run.summary`: at a run's end or when its room goes (`why`, `final`), and also when everyone left it (`why: 'left'`, `final: false`: an idle room's object is usually evicted before it expires, and its counts with it): frames sent and those carrying more than a tick, the frame timer's lateness (p50, p99, max ms), messages in by kind (a `batch` once, and each message it carries by its own kind), stick inputs coalesced and messages dropped, bytes per seat, storage writes by kind (log batches, room saves, snapshot chunks, deletes), snapshot sizes, pauses, and per seat its edge, how many times it joined, and its own link report (`net`: round trip, hold, underruns, stalls, reconnects, sent every 15 s).

`welcome` also says where the room runs (`net`: `colo`, `region`, the socket's `edge` and `edgeRtt`), for the client's own `coop_net` event.

**Kept runs.** A run that lasted a minute or more is offered to the vault when it is summed up (above): its input log, as a dump (`kind: 'run'`, `meta.why`, `meta.net` per seat, `score`; one id per run, so an offer made when everyone left is replaced if the run goes on), so a laggy run can be replayed in the lab. At most 20 a UTC day, the laggiest win (`score`: the worst seat's round trip p95, plus 20 per underrun and 50 per reconnect), kept 14 days. `/admin/dumps` lists them with the rest (`kind`, `score`).

## VPS relay: São Paulo (`node/`)

Cloudflare has no Durable Objects in South America, so a Brazilian room runs in the US
(116–140 ms away). `node/` runs the same room (`src/room.ts`, `src/store.ts`, `src/auth.ts`,
`src/codes.ts`) on Node 24 as a Docker image, on Pedro's VPS through Dokploy:

| Relay | Home (`RELAY_HOME`) | Codes start with | Where | Address | Game env |
|---|---|---|---|---|---|
| São Paulo | `sa` | 2–5 | the main VPS (72.60.58.225, next to the API, ~9 ms from a Brazilian player) | `coop-sa.pokemonsurvivors.com` | `VITE_COOP_URL_SA` |

- **Routing:** a room's code says its relay (`RELAY_HOMES` in the protocol). Cloudflare makes
  codes starting with a letter, each VPS relay with its own digits. The game (`src/coop/relays.ts`)
  measures every VPS relay it has a URL for and creates on the one with the lowest round trip
  within 70 ms that isn't full, else on Cloudflare (also the fallback when that relay can't take it). A build
  without a relay's `VITE_COOP_URL_*` sends its codes to Cloudflare. Another relay is one entry in
  `RELAY_HOMES` (6–9 are free: US east's until it was retired, 2026-10-25), one in `RELAY_URLS`
  (`src/coopShell.ts`), its env var and this image with its `RELAY_HOME`.
- **Moving for the group:** the host picks the relay at create, but the group can be elsewhere
  (the first 4-player room ran in São Paulo with players in Spain at 230 ms). In the lobby every
  client reports its round trips (`rtt`: each VPS relay's `/health` median, and a Cloudflare
  room's own pings), kept on its seat and shown in the room. At the host's Start, `groupHome`
  (`src/coop/relays.ts`) scores each VPS relay, and the Cloudflare room it's in, by the worst
  member's round trip, and moves only when one beats the current room by 40 ms and every member
  reported. The host makes a room there (`POST /rooms`, its `claim`), sends `move`; the old room
  tells every seat `moved` and closes them, and keeps answering any `hello` (an old link) with
  `moved` until it expires (6 h from its creation, past the idle limit). Clients follow with their
  Pokémon, ready and settings; the host's Start completes once everyone is in, or after 8 s with
  whoever made it. Any failure (the relay down, no claim, no `moved` within 3 s) starts the run
  where the room is. Only before a room's first run, once. All of it is additive: a relay that
  doesn't say `moves` in its `welcome` is never asked, a client that doesn't report keeps its room
  where it is.
- **Capacity: a VPS relay never caps the game.** Past its capacity it takes no new room and
  Cloudflare, which scales on its own, gets it: the worst case is a Brazilian player with a higher
  ping, never a failed create or a laggy room. The rule is `fullWhy` (`node/src/capacity.ts`):
  full at `MAX_ROOMS` rooms (default 40; it counts every room holding a lobby or a run, not one the
  group moved away from; an empty room leaves within 10 minutes) or while the last minute starved
  it (event-loop p99 over 30 ms, or the whole machine's CPU busy over 90%; read once a minute with
  `relay.stats`, so it doesn't flap). A running 2-player room costs ~1.1% of a core and the relay is
  one event loop, so 40 keeps it near half a core; on 2026-10-22 the São Paulo VPS starved it to a
  ~75 ms p99 with no room at all, the case the guard routes around. `/health` adds `rooms` and
  `full`; a full relay answers `POST /rooms` with `{ error: 'full' }` (503) and logs `room.refused`
  (`why`: `rooms`, `loop` or `host`). The game skips a relay whose `/health` said full, creates on
  Cloudflare when one refuses (the `coop` event's `create` step says `overflow: '<home>'` in
  PostHog), and never moves a room to one; a move refused starts the run where the room is.
  Joining or resuming a room already there is never refused for capacity. `MAX_ROOMS=0` drains a
  relay (no new rooms; the ones in play finish). A relay before this answers no `full`: not full.
- **One process, every room:** one SQLite file per room (`node:sqlite`, WAL) on the `/data`
  volume, a 60 Hz timer per running room, the Worker's routes, origin checks, Clerk tokens,
  rate limits (by `X-Real-Ip` from Traefik) and the dump vault. An exclusive lock on
  `/data/relay.lock` keeps a second container off the same rooms.
- **Storage as the Durable Object's (`src/store.ts`):** the same log batch a second with its
  clock bound (3 s ahead, never under 2 s), the same keys (rows of the room's `kv` here) and the
  same restart (the clock resumes at the newest batch's bound). No output gate: a step's writes
  go in one local transaction (microseconds) before anything it sends.
- **A deploy or a crash loses only sockets:** SIGTERM writes the log still in memory, closes
  the sockets with 1012 (clients reconnect at once and resume) and rooms load back from the
  volume. A crash may lose the newest second of log, covered as on Cloudflare. A room whose
  step throws starts over from its file without touching the others. Logs are the room's
  events as on the Workers, plus `relay.stats` a minute (rooms, sockets, event-loop lag, CPU,
  memory, and the whole VPS's: `hostBusyPct`, `hostStealPct`, `hostIowaitPct`, `load1`, since
  the relay shares its cores with other apps). `welcome`'s `net` says `colo: vps:<home>` and the
  room's region, with no edge; the rest of the telemetry (`run.summary`, `conn.*`, kept runs)
  is Cloudflare's only for now.

- **The Poké Realm (`node/src/realms.ts`):** the online town (`src/net/realm.ts`) runs only on the
  VPS relays, never on Cloudflare (a city full of walkers would keep a Durable Object billed all
  day). `GET /realm/<city>/ws` takes a city this relay is home to (`REALM_CITIES`; any other is a
  404). It's one pure machine (`src/realm.ts`, no storage: a restart closes the sockets with 1012
  and clients say hello again) for every city, beating at `REALM.moveHz`: each hello's Clerk token
  is checked here, then the API says who the account is (`POST /realm/identity`, batched while an
  ask is out), whether a base may be entered (`POST /realm/visit`) and hears who walks each city
  every 15 s (`POST /realm/presence`), all signed with `ARENA_REPORT_SECRET` (`src/realmApi.ts`).
  With `ALLOW_GUESTS`, a `guest:<id>` token walks as that handle with no API asked. `/health` adds
  `realm` (sockets, trainers per city) and `relay.stats` the same. The game's in-page twin with
  bots is `src/realm/localRealm.ts`.

```bash
cd node && npm ci
npm test && npm run typecheck   # the Node shell (restart, lock and rate-limit tests)
npm run dev                     # :8795, guests on; the game: ps.coop('relay', 'sa', 'http://localhost:8795')
node ../scripts/probe.mjs --url http://localhost:8795 --bots 3 --secs 40 --desync --rejoin
docker build -f relay/node/Dockerfile -t ps-relay .   # from the repository root, as Dokploy does
```

### One-time setup (Pedro)

The same steps for each relay, with its row of the table above (`<home>`: `sa`).

1. **DNS** (GoDaddy, `ns23`/`ns24.domaincontrol.com`): an `A` record per relay, TTL 600:
   `coop-sa` → `72.60.58.225` (the main VPS, like `api`).
   Check: `dig +short coop-<home>.pokemonsurvivors.com`.
2. **Dokploy** (a relay on another machine: first add it as a **remote server** in Dokploy,
   Settings → Remote Servers, and set it up so it runs Traefik; its app then deploys there), project
   **Pokémon Survivors**, a new application `coop-<home>`:
   - Source: this GitHub repository, branch `main`. Build type **Dockerfile**, Dockerfile
     `relay/node/Dockerfile`, build context `.` (the repository root).
   - Auto deploy on, with watch paths `relay/src/**`, `relay/node/**`, `src/net/protocol.ts`,
     `src/net/arena.ts`, `src/net/arenaQueue.ts`, `src/net/looks.ts` and `src/data/arenaRanked.ts` (all the image bundles:
     game deploys never restart it).
   - **Volume** (Advanced → Mounts): a volume mount, name `ps-relay-<home>-data`, mount path `/data`.
     Without it every deploy loses the rooms in play.
   - **Rollout: stop-first** (Advanced → Swarm → Update config, `Order: stop-first`, Swarm's
     default; not the API's start-first). Two relays can't share the rooms: a new container
     started first would wait on the lock, never get healthy, and roll back.
   - **Environment:**
     ```
     RELAY_HOME=<home>
     ALLOWED_ORIGINS=https://www.pokemonsurvivors.com,https://pokemonsurvivors.com
     ALLOW_GUESTS=off
     ADMIN_TOKEN=<openssl rand -base64 32, kept in ~/.config/ps-coop/<home>-admin-token, mode 600>
     ARENA_API_URL=https://api.pokemonsurvivors.com
     ARENA_REPORT_SECRET=<the API's ARENA_REPORT_SECRET>
     ```
     (`CLERK_ISSUER` defaults to `https://clerk.pokemonsurvivors.com`; `PORT`, `DATA_DIR` and
     `IP_HEADER=x-real-ip` come from the image.)
   - **Domain:** host `coop-<home>.pokemonsurvivors.com`, path `/`, container port `8080`, HTTPS on,
     certificate Let's Encrypt.
3. Deploy, then check: `curl https://coop-<home>.pokemonsurvivors.com/health` answers
   `{"ok":true,"home":"<home>","version":…}`. To soak one, set `ALLOW_GUESTS=on` for a while and run
   the probe with `--url https://coop-<home>.pokemonsurvivors.com`: it must keep its sockets well past
   a minute (Traefik's timeouts) and end with every check green.
4. Ship the Cloudflare relay's code change (`npm run deploy:prod` here: its codes now always start
   with a letter) and wait 6 h, a room's longest life, so no live Cloudflare room has a digit code.
5. The Site workflow's repo variable `VITE_COOP_URL_SA=https://coop-sa.pokemonsurvivors.com`, then redeploy the site.

No Clerk change is needed: the issuer is the same, and a token's `azp` is checked against `ALLOWED_ORIGINS`.

### Running it

- **Deploy:** a push to `main` touching the watch paths, or Deploy in Dokploy. The old container
  stops (1012 to every socket), the new one loads the rooms from the volume: players freeze for
  about a second and resume.
- **Rollback:** Dokploy's Deployments tab, redeploy the previous one (the volume stays).
- **Logs:** the app's Logs tab in Dokploy (JSON lines: `run.*`, `seat.*`, `room.*`, `relay.stats`).
- **Dumps:** `curl -s -H "Authorization: Bearer $(cat ~/.config/ps-coop/<home>-admin-token)" https://coop-<home>.pokemonsurvivors.com/admin/dumps`
  (then `/admin/dumps/<id> | gunzip > dump.json`).
- **Costs:** São Paulo shares the main VPS (nothing extra). A 4-player room takes ~1–1.5% of a core and
  ~1 MB of memory past the process's ~80 MB.

### US east (retired)

A US east relay ran in Boston (`us`, codes 6–9) until 2026-10-25: Cloudflare serves North America,
with Durable Objects on both US coasts, and scales on its own. Its home is gone from the code; a
6–9 code (an old link) goes to Cloudflare, which refuses it (`unavailable`). Left to clean up at
leisure: the stopped `coop-us` app and its volume, the Boston remote server in Dokploy, the
`coop-us` DNS record and the Hostinger plan.

## Limits and costs

**Per shard** (`ROOMS_PER_SHARD`, 24 by default). By production numbers a room
takes ~1.1% of a core and ~6 inbound messages a second: 24 rooms are ~26% of a
core and ~150 messages a second, against a Durable Object's soft limit of about
1 000 requests a second. The headroom is for 4-player rooms, catch-up syncs and
snapshot uploads, and it keeps a shard restart (a deploy) to 24 rooms at most.
The message rate is the real limit, not CPU: on the dev relay 24 probe rooms at
`--hz 30` (two bots each sending 30 stick inputs a second, ~10× a real room,
~1 500 messages a second into one object) had their shard reset about once a
minute at only ~19% of a core, while 12 of them (~750 a second) never were.
Hence the inbound budget (600 a second) on top of the count. Memory: a room
holds ~1 MB, well inside an isolate's 128 MB.

**Cost per room-hour** (Workers Paid: duration US$12.50 per million GB-s, billed
at 128 MB per active object; requests US$0.15 per million, incoming WebSocket
messages counted 20:1):

| | Duration | Requests (6 msg/s) | Total |
|---|---|---|---|
| One room per object (before) | US$0.0056 | US$0.00016 | ~US$0.0058 |
| A shard of *n* rooms | US$0.0056 / *n* | US$0.00016 | n = 24: ~US$0.0004 |

So a full shard is ~14× cheaper a room-hour, and any two rooms that share one
halve their duration. Shards fill in order, so only a region's last shard is
partly full.

**Storage writes per run**: one log batch a second (the ticks with inputs, the
hashes decided and the clock bound), the snapshot chunks every 10 s (and the
old ones' deletes), and a room save for each rare change. A 20-minute run writes
a couple of thousand rows (it was about 75k with a row per input tick). The
Workers Free plan allows 100k rows written a day. An expired room's keys are
deleted with it, so a shard's storage holds only its live rooms.
