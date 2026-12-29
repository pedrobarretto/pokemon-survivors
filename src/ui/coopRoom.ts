import { playSfx } from '../engine/audio'
import type { Input } from '../engine/input'
import { PLAYABLE } from '../data/hatchlings'
import { isLegend } from '../data/legends'
import type { CoopClient } from '../coop/client'
import { fitsRoom, memberState, readiness, seatPokemon } from '../coop/lobby'
import { parseLoadout, parseSettings } from '../coop/start'
import { roomLink } from '../coopShell'
import { DIFFICULTY_IDS, type Difficulty } from '../game/difficulty'
import { dailyCoopChallenge } from '../game/coopBoard'
import { brasiliaDay, type DayKey } from '../game/day'
import { christmasRunToday } from './save'
import { formatDay, inLanguage, t } from '../i18n'
import { parseRoomCode, ROOM_CODE_LENGTH, MAX_PLAYERS, type Member } from '../net/protocol'
import { arenaIcon, coopIcon, crownIcon, moveIcon, pokeballIcon } from '../render/art'
import { slotColor } from '../render/team'
import { portraitUrl } from '../render/sprites'
import { h, later } from './dom'
import { confirmDialog, difficultyTag, hint, type Screen } from './screens'
import { toast } from './toasts'
import { partnerState, PARTNER_WAIT, type QueueRoom } from '../coop/queue'
import { COOP_QUEUE_WORDS } from '../i18n/coopQueue'
import './coopQueue.css'
import { roleChip, teamColor } from './arenaBits'
import { isVersusPick, VERSUS_FORMATS, VERSUS_ROSTER, type Team } from '../data/versus'
import type { MapId } from '../data/versusMaps'
import { formatPlays } from '../game/versusRules'
import { ARENA_FORMAT_IDS, ARENA_FORMATS } from '../data/arenaFormats'

/**
 * Co-op outside a run: the hub (create a room, or join one by code) and the
 * room (`coopRoom`): its code and link, the seats with their Pokémon and
 * state, the host's difficulty, kick and start, the ready toggle, inviting
 * friends and leaving. The room screen redraws on every change the client
 * hears; the run starting is the shell's (`startCoopRun` replaces it).
 */

/* ---------------- Keys ---------------- */

/**
 * Arrow keys over the screen's buttons (`[data-nav]`, in page order), Enter
 * presses the highlighted one. Taps and clicks go to the buttons' own
 * handlers, so a redraw never swallows one. The highlight follows the
 * button's `data-nav` key across redraws.
 */
export const keyNav = (input: Input, el: HTMLElement, back: () => void) => {
  let current: string | null = null
  /** Where `focus` asked the highlight to be: it goes there once that button is enabled, until the player moves it. */
  let wanted: string | null = null
  const buttons = () => [...el.querySelectorAll<HTMLButtonElement>('[data-nav]')].filter((b) => !b.disabled && b.offsetParent !== null)
  const paint = () => {
    const all = buttons()
    if (wanted && all.some((b) => b.dataset.nav === wanted)) current = wanted
    if (!all.some((b) => b.dataset.nav === current)) current = all[0]?.dataset.nav ?? null
    for (const b of el.querySelectorAll<HTMLElement>('[data-nav]')) b.classList.toggle('selected', b.dataset.nav === current)
  }
  const step = (dir: 1 | -1) => {
    const all = buttons()
    if (all.length === 0) return
    const i = all.findIndex((b) => b.dataset.nav === current)
    current = all[(i + dir + all.length) % all.length]!.dataset.nav ?? null
    wanted = null
    playSfx('move')
    paint()
  }
  const off = input.onKey((k) => {
    if (k === 'ArrowLeft' || k === 'ArrowUp') step(-1)
    else if (k === 'ArrowRight' || k === 'ArrowDown') step(1)
    else if (k === 'Enter' || k === 'Space') buttons().find((b) => b.dataset.nav === current)?.click()
    else if (k === 'Escape' || k === 'Backspace') back()
  })
  return { paint, off, focus: (key: string) => ((wanted = current = key), paint()) }
}

/** A button the arrows reach as `key`, its sound and its action after this press is dispatched. */
export const navButton = (key: string, label: string, run: () => void, cls = 'btn') =>
  h('button', { class: cls, type: 'button', 'data-nav': key, onclick: () => (playSfx('select'), later(run)) }, label)

const field = (label: string, control: HTMLElement) => h('label', { class: 'field' }, h('span', { class: 'field-label' }, label), h('span', { class: 'field-box' }, control))

/** A co-op screen's title, with the co-op icon (the Arena's in an Arena room). */
export const coopTitle = (text: string, arena = false) => h('div', { class: 'dialog-title coop-title' }, h('img', { src: arena ? arenaIcon() : coopIcon(), alt: '' }), h('span', {}, text))

/* ---------------- The hub ---------------- */

export type HubActions = {
  /** Encontrar parceiro, the public queue (`ui/coopQueue.ts`); null where it isn't offered (the Desafio co-op do dia's hub). */
  find: (() => void) | null
  /** Creates a room and joins it: null when it went through (the shell shows the room), else what went wrong. */
  create: () => Promise<string | null>
  /** Joins room `code` the same way. */
  join: (code: string) => Promise<string | null>
  /** Friends (signed in), or null (a dev build without accounts). */
  friends: (() => void) | null
  back: () => void
}

/**
 * Jogar junto (signed in: the team sees the account's @handle): create a room, or join one by its code (`code` prefills it).
 * `challenge` (from the Desafio do dia) says the room made here starts on the Desafio co-op do dia.
 */
export const coopHub = (root: HTMLElement, input: Input, actions: HubActions, code: string | null = null, challenge = false): Screen => {
  const m = t().coop.hub
  const codeInput = h('input', { class: 'field-input coop-code-input', type: 'text', maxlength: ROOM_CODE_LENGTH, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', enterkeyhint: 'go', placeholder: 'K7QF2' })
  if (code) codeInput.value = code
  const status = h('p', { class: 'field-message coop-status', role: 'status' })
  let busy = false

  const say = (text: string, error = false) => {
    status.textContent = text
    status.classList.toggle('error', error)
  }

  const attempt = async (pending: string, go: () => Promise<string | null>) => {
    if (busy) return
    busy = true
    el.classList.add('busy')
    say(pending)
    const failed = await go()
    busy = false
    el.classList.remove('busy')
    if (failed) {
      playSfx('denied')
      say(failed, true)
    }
  }

  const join = () => {
    const parsed = parseRoomCode(codeInput.value)
    if (!parsed) {
      playSfx('denied')
      say(m.badCode, true)
      return codeInput.focus()
    }
    codeInput.value = parsed
    void attempt(m.joining, () => actions.join(parsed))
  }
  codeInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') join()
    if (e.key === 'Escape') codeInput.blur()
  })
  codeInput.addEventListener('input', () => (codeInput.value = codeInput.value.toUpperCase().replace(/[^A-Z0-9]/g, '')))

  const el = h(
    'div',
    { class: 'screen dim profile-screen coop-screen' },
    h(
      'div',
      { class: 'dialog box pop profile coop-hub' },
      coopTitle(m.title),
      h(
        'div',
        { class: 'invite-body coop-body' },
        h('p', { class: 'invite-tip' }, m.intro),
        challenge && h('p', { class: 'coop-challenge-badge' }, h('img', { src: coopIcon(), alt: '' }), h('small', {}, m.challenge)),
        actions.find && h('div', { class: 'coopq-find' }, navButton('find', inLanguage(COOP_QUEUE_WORDS).find, actions.find, 'btn confirm'), h('p', { class: 'invite-tip' }, inLanguage(COOP_QUEUE_WORDS).findNote)),
        navButton('create', m.create, () => void attempt(m.creating, actions.create), `btn coop-create${actions.find ? '' : ' confirm'}`),
        h('p', { class: 'coop-or' }, m.or),
        h('div', { class: 'coop-join' }, field(m.code, codeInput), navButton('join', m.join, join)),
        status,
        actions.friends ? navButton('friends', m.friends, actions.friends) : null,
      ),
      h('div', { class: 'buttons' }, navButton('back', m.back, actions.back)),
      hint(m.hintKeys, m.hintTouch),
    ),
  )
  const nav = keyNav(input, el, () => (playSfx('select'), later(actions.back)))
  root.append(el)
  nav.focus(code ? 'join' : actions.find ? 'find' : 'create')
  return { el, dim: 0.5, dispose: () => (nav.off(), el.remove()) }
}

/* ---------------- The room ---------------- */

export type RoomActions = {
  /** Opens the partner select for this player's Pokémon in the room. */
  partner: () => void
  /** In an Arena room: the Arena's picker instead (the 27 starters). */
  arena: () => void
  /** Friends to invite (signed in), or null. */
  friends: (() => void) | null
  /** Leaves the room for good (asked first here). */
  leave: () => void
  /** Back into the run the team is playing (this player left its screen). Null: none to go back to. */
  rejoin: (() => void) | null
  /** Whether this player has a legend captured (a legend room needs one to get ready or start). */
  hasLegend: () => boolean
  /** A room the public queue made (`coop/queue.ts`): the partner as this device follows them; null in any other room. */
  queued: () => QueueRoom | null
  /** This player removed someone. */
  kicked: () => void
  /** Leaves this room and looks for another partner. */
  findOther: () => void
}

/** Phones and tablets share through the system sheet; computers copy. */
const sheet = () => typeof navigator.share === 'function' && matchMedia('(pointer: coarse)').matches

const shareRoom = async (root: HTMLElement, code: string) => {
  const m = t().coop.lobby
  const url = roomLink(code)
  try {
    if (sheet()) return await navigator.share({ text: `${m.shareText} ${url}` })
    await navigator.clipboard.writeText(url)
    playSfx('unlock')
    toast(root, m.copied, 2400, 'coopLink')
  } catch {
    // Dismissed, or no clipboard: show the link to copy by hand.
    if (!sheet()) toast(root, url, 6000, 'coopLink')
  }
}

/**
 * A seat's card: their Pokémon's portrait in the seat's color, name, crown,
 * partner and what they're up to; the host can remove them. In an Arena room
 * (`team` set, the card in its team's column) the color is their team's, with the Pokémon's role.
 * In a legend room (`legendRoom`) the card shows the legend the seat asked for, with a gold
 * frame, or that the seat has no legend to play.
 */
const seatCard = (member: Member, index: number, me: boolean, kick: (() => void) | null, team: Team | null = null, legendRoom = false) => {
  const m = t().coop.lobby
  const pick = member.loadout ? parseLoadout(member.loadout) : null
  const shown = member.loadout ? seatPokemon(member.loadout, legendRoom) : null
  const form = shown ? PLAYABLE[shown].line[0] : null
  const state = memberState(member)
  const role = team !== null && pick && isVersusPick(pick.starter) ? roleChip(VERSUS_ROSTER[pick.starter]) : null
  const legend = legendRoom && shown !== null && isLegend(shown)
  const missing = legendRoom && member.loadout !== null && !fitsRoom(member.loadout, true)
  return h(
    'div',
    { class: `coop-seat ${state}${me ? ' me' : ''}${legend ? ' legend' : ''}${team !== null ? ` arena-seat team${team}` : ''}`, style: `--slot:${team !== null ? teamColor(team) : slotColor(index)}` },
    h('img', { class: 'coop-seat-portrait', src: form && pick ? portraitUrl(form.dex, pick.shiny) : pokeballIcon(), alt: '' }),
    h(
      'div',
      { class: 'coop-seat-text' },
      h('b', { class: 'coop-seat-name' }, member.host ? h('img', { class: 'coop-crown', src: crownIcon(), alt: m.host, title: m.host }) : null, h('span', {}, member.name)),
      h('span', { class: 'coop-seat-partner' }, form?.name ?? '…', missing && h('small', { class: 'coop-seat-nolegend' }, m.noLegendSeat), role, me ? h('em', { class: 'coop-you' }, m.you) : null),
      h('span', { class: `coop-seat-state ${state}` }, m.state[state]),
    ),
    kick ? navButton(`kick:${member.seat}`, m.kick, kick, 'btn small coop-kick') : null,
  )
}

/**
 * The room before (and between) runs. `client` is the tab's co-op client:
 * the screen reads its state and redraws on its room, status and denied
 * events; the host's controls call it directly.
 */
export const coopRoom = (root: HTMLElement, input: Input, client: CoopClient, actions: RoomActions): Screen => {
  const el = h('div', { class: 'screen dim profile-screen coop-screen' })
  /** A confirmation open over the room. */
  let sub: Screen | null = null
  /** A refusal to say for a few seconds (the start denied), over the waiting line. */
  let notice: { text: string; until: number } | null = null
  /** The next look at a partner still on the way (`partnerState`). */
  let partnerDue: ReturnType<typeof setTimeout> | undefined

  const ask = (text: string, yes: string, then: () => void) => {
    nav.off()
    sub = confirmDialog(root, input, text, (ok) => {
      sub?.dispose()
      sub = null
      nav = keyNav(input, el, escape)
      render()
      if (ok) then()
    }, { yes, no: t().mart.no })
  }

  const confirmLeave = () => ask(t().coop.lobby.leaveConfirm, t().coop.lobby.leave, actions.leave)
  /** Esc and Backspace: alone in the room there's nobody to ask for, so they leave at once; with others they ask first. */
  const escape = () => {
    const room = client.state().room
    if (room && room.members.length <= 1) (playSfx('select'), later(actions.leave))
    else confirmLeave()
  }

  let nav = keyNav(input, el, escape)

  /** The host's Start: a challenge room set on a day gone by (left open past midnight) plays today's, and a run room today's Tera Raid and, on one of Natal's days, today's Christmas run. */
  const startNow = (challenge: DayKey | null, difficulty: Difficulty) => {
    const today = brasiliaDay(new Date())
    const settings = client.state().room?.settings
    const run = settings === undefined || settings.mode !== 'versus'
    const christmas = run ? christmasRunToday() : null
    if ((challenge && challenge !== today) || (run && settings?.raid !== today) || (settings?.christmas ?? null) !== christmas) {
      const { christmas: _other, ...kept } = settings ?? { difficulty }
      client.setSettings({ ...kept, difficulty, ...(challenge && { challenge: today }), ...(run && { raid: today }), ...(christmas && { christmas }) })
    }
    client.start()
  }

  const render = () => {
    if (sub) return
    const m = t().coop.lobby
    const st = client.state()
    const room = st.room
    if (!room) {
      el.replaceChildren(h('div', { class: 'dialog box profile coop-room' }, coopTitle(t().coop.hub.title), h('p', { class: 'invite-note blink' }, t().coop.hub.joining)))
      return nav.paint()
    }
    const me = room.members.find((x) => x.seat === st.seat) ?? null
    const host = me?.host ?? false
    const lobby = room.phase !== 'playing'
    const settings = parseSettings(room.settings)
    const arena = settings.mode === 'versus'
    const ready = readiness(room)
    const v = t().versus
    const mine = me?.loadout ? parseLoadout(me.loadout) : null
    /** The Modo Lendário (`settings.legend`): every seat plays a captured legend; one without any can't get ready or start. */
    const legendRoom = !arena && settings.legend === true
    const blocked = legendRoom && !actions.hasLegend()
    const teamOf = (member: Member): Team | null => (arena ? (member.loadout ? (parseLoadout(member.loadout).team ?? 0) : 0) : null)

    const kickOf = (member: Member) => (host && lobby && member.seat !== st.seat ? () => ask(m.kickConfirm(member.name), m.kick, () => (actions.kicked(), client.kick(member.seat))) : null)
    const seats = Array.from({ length: MAX_PLAYERS }, (_, i) => {
      const member = room.members[i]
      if (member) return seatCard(member, i, member.seat === st.seat, kickOf(member), teamOf(member), legendRoom)
      return h(
        'div',
        { class: 'coop-seat empty' },
        h('span', { class: 'coop-seat-empty' }, m.empty),
        actions.friends && i === room.members.length ? navButton(`invite:${i}`, m.invite, actions.friends, 'btn small') : null,
      )
    })

    /** The host's Horda / Arena switch: what the room plays next. */
    const mode = host && lobby
      ? h(
          'div',
          { class: 'shell-seg coop-mode', role: 'radiogroup', 'aria-label': v.room.mode },
          ...(['run', 'versus'] as const).map((id) =>
            h(
              'button',
              { class: `shell-seg-option${(id === 'versus') === arena ? ' on' : ''}`, type: 'button', 'data-nav': `mode:${id}`, 'aria-pressed': String((id === 'versus') === arena), onclick: () => (id === 'versus') !== arena && (playSfx('move'), client.setSettings({ difficulty: settings.difficulty, mode: id, format: settings.format, map: settings.map })) },
              v.room.modes[id],
            ),
          ),
        )
      : h('span', { class: 'coop-difficulty-read' }, v.room.modes[arena ? 'versus' : 'run'], h('small', {}, m.hostPicks))

    /**
     * An Arena room's format, the host's switch: 4v4 (the Vale or the
     * Enseada) or 3v3 (the Clareira or the Recife); the relay keeps a room of
     * more trainers than the 3v3 seats on the 4v4. A new format drops a map
     * it doesn't play.
     */
    const format = settings.format ?? 'standard'
    const formatPick = host && lobby
      ? h(
          'div',
          { class: 'shell-seg coop-format', role: 'radiogroup', 'aria-label': v.room.format },
          ...ARENA_FORMAT_IDS.map((id) =>
            h(
              'button',
              {
                class: `shell-seg-option${id === format ? ' on' : ''}`,
                type: 'button',
                'data-nav': `format:${id}`,
                'aria-pressed': String(id === format),
                disabled: id !== format && room.members.length > ARENA_FORMATS[id].teamSize * 2,
                onclick: () => id !== format && (playSfx('move'), client.setSettings({ difficulty: settings.difficulty, mode: 'versus', format: id, ...(settings.map && formatPlays(id, settings.map) && { map: settings.map }) })),
              },
              `${v.formats[id].size} ${v.formats[id].name}`,
            ),
          ),
        )
      : h('span', { class: 'coop-difficulty-read' }, `${v.formats[format].size} ${v.formats[format].name}`, h('small', {}, m.hostPicks))
    /** An Arena room's map, the host's switch: Random (drawn as the match starts) or one of the format's. */
    const mapChoice = settings.map && formatPlays(format, settings.map) ? settings.map : 'random'
    const mapName = (id: MapId | 'random') => (id === 'random' ? v.room.random : v.maps[id])
    const mapPick = host && lobby
      ? h(
          'div',
          { class: 'shell-seg coop-map', role: 'radiogroup', 'aria-label': v.room.map },
          ...(['random', ...VERSUS_FORMATS[format].maps] as const).map((id) =>
            h(
              'button',
              {
                class: `shell-seg-option${id === mapChoice ? ' on' : ''}`,
                type: 'button',
                'data-nav': `map:${id}`,
                'aria-pressed': String(id === mapChoice),
                onclick: () => id !== mapChoice && (playSfx('move'), client.setSettings({ difficulty: settings.difficulty, mode: 'versus', format, ...(id !== 'random' && { map: id }) })),
              },
              mapName(id),
            ),
          ),
        )
      : h('span', { class: 'coop-difficulty-read' }, mapName(mapChoice), h('small', {}, m.hostPicks))
    const teamSize = ARENA_FORMATS[format].teamSize
    /** Where each member plays once the match starts (`seatMatch`'s rule): the side they asked for, or the other once theirs is full. */
    const sideOf = new Map<Member, Team>()
    const filled = [0, 0]
    for (const member of room.members) {
      const want = teamOf(member) ?? 0
      const side: Team = filled[want]! < teamSize ? want : want === 0 ? 1 : 0
      filled[side]!++
      sideOf.set(member, side)
    }

    /**
     * Arena: the seats in two columns, Azul and Vermelho, each with its
     * players and, for the rest of the format's team, the bots that will take them (the
     * first one on your side invites, when there are friends to ask). Your
     * column's head switches you to the other side (a full side sends the
     * rest to the other when the match starts).
     */
    const myTeam: Team = mine?.team ?? 0
    const columns = arena
      ? ([0, 1] as const).map((team) => {
          const members = room.members.filter((member) => sideOf.get(member) === team)
          const open = Math.max(0, teamSize - members.length)
          const other: Team = team === 0 ? 1 : 0
          const switcher = lobby && mine && team === myTeam
            ? h('button', { class: 'btn small arena-switch', type: 'button', style: `--team:${teamColor(other)}`, 'data-nav': 'team', onclick: () => (playSfx('move'), client.setLoadout({ ...mine, team: other })) }, v.room.switchTo(v.teams[other]!))
            : null
          return h(
            'div',
            { class: `arena-room-team team${team}${team === myTeam ? ' mine' : ''}`, style: `--team:${teamColor(team)}` },
            h('div', { class: 'arena-room-head' }, h('b', {}, v.teams[team]), h('span', {}, `${members.length}/${teamSize}`), switcher),
            ...members.map((member) => seatCard(member, room.members.indexOf(member), member.seat === st.seat, kickOf(member), team)),
            ...Array.from({ length: open }, (_, i) =>
              h(
                'div',
                { class: 'coop-seat arena-bot-seat', style: `--slot:${teamColor(team)}` },
                h('img', { class: 'coop-seat-portrait', src: pokeballIcon(), alt: '' }),
                h('div', { class: 'coop-seat-text' }, h('b', { class: 'coop-seat-name' }, v.room.open), h('span', { class: 'coop-seat-partner' }, v.room.bot)),
                actions.friends && lobby && team === myTeam && i === 0 && room.members.length < MAX_PLAYERS ? navButton(`invite:${team}`, m.invite, actions.friends, 'btn small') : null,
              ),
            ),
          )
        })
      : null

    /**
     * A run room's Desafio co-op do dia (`settings.challenge`): the host's
     * switch sets it to today (Brasília); while on, the difficulty is the
     * day's and can't change, and every seat sees the badge.
     */
    const challenge = arena ? null : (settings.challenge ?? null)
    const challengePick = host && lobby
      ? h(
          'div',
          { class: 'shell-seg coop-challenge', role: 'radiogroup', 'aria-label': m.challenge },
          ...(['off', 'on'] as const).map((id) =>
            h(
              'button',
              {
                class: `shell-seg-option${(id === 'on') === (challenge !== null) ? ' on' : ''}`,
                type: 'button',
                'data-nav': `challenge:${id}`,
                'aria-pressed': String((id === 'on') === (challenge !== null)),
                onclick: () =>
                  (id === 'on') !== (challenge !== null) &&
                  (playSfx('move'), client.setSettings({ difficulty: settings.difficulty, ...(id === 'on' && { challenge: brasiliaDay(new Date()) }) })),
              },
              m.challengeModes[id],
            ),
          ),
        )
      : h('span', { class: 'coop-difficulty-read' }, m.challengeModes[challenge ? 'on' : 'off'], h('small', {}, m.hostPicks))
    const challengeBadge =
      challenge &&
      h(
        'div',
        { class: 'coop-challenge-badge', role: 'status' },
        h('img', { src: coopIcon(), alt: '' }),
        h('span', {}, h('b', {}, m.challengeBadge(formatDay(challenge))), h('small', {}, m.challengeRules)),
      )

    /**
     * A run room's Modo Lendário (`settings.legend`), the host's switch:
     * off while the Desafio co-op do dia is on (the challenge is the normal
     * mode's), and turning it on leaves the challenge.
     */
    const legendPick = host && lobby && !challenge
      ? h(
          'div',
          { class: 'shell-seg coop-legend', role: 'radiogroup', 'aria-label': m.legend },
          ...(['off', 'on'] as const).map((id) =>
            h(
              'button',
              {
                class: `shell-seg-option${(id === 'on') === legendRoom ? ' on' : ''}`,
                type: 'button',
                'data-nav': `legend:${id}`,
                'aria-pressed': String((id === 'on') === legendRoom),
                onclick: () => (id === 'on') !== legendRoom && (playSfx('move'), client.setSettings({ difficulty: settings.difficulty, ...(id === 'on' && { legend: true }) })),
              },
              m.challengeModes[id],
            ),
          ),
        )
      : h('span', { class: 'coop-difficulty-read' }, m.challengeModes[legendRoom ? 'on' : 'off'], h('small', {}, challenge ? m.legendOff : m.hostPicks))
    const legendBadge =
      legendRoom &&
      h(
        'div',
        { class: 'coop-challenge-badge coop-legend-badge', role: 'status' },
        h('img', { src: moveIcon('dragonAscent'), alt: '' }),
        h('span', {}, h('b', {}, m.legendBadge), h('small', {}, m.legendRules)),
      )

    const difficulty = challenge
      ? h('span', { class: 'coop-difficulty-read' }, difficultyTag(dailyCoopChallenge(challenge).difficulty), h('small', {}, m.challengeFixed))
      : host && lobby
        ? h(
            'div',
            { class: 'shell-seg coop-difficulty', role: 'radiogroup', 'aria-label': m.difficulty },
            ...DIFFICULTY_IDS.map((d: Difficulty) =>
              h(
                'button',
                { class: `shell-seg-option ${d}${d === settings.difficulty ? ' on' : ''}`, type: 'button', 'data-nav': `diff:${d}`, 'aria-pressed': String(d === settings.difficulty), onclick: () => d !== settings.difficulty && (playSfx('move'), client.setSettings({ difficulty: d, ...(legendRoom && { legend: true }) })) },
                t().difficulty.names[d],
              ),
            ),
          )
        : h('span', { class: 'coop-difficulty-read' }, difficultyTag(settings.difficulty), h('small', {}, m.hostPicks))

    const connecting = st.status.kind === 'connecting'
    /** What became of the public queue's partner, between runs: nobody is left waiting for someone who isn't coming. */
    const met = lobby && !connecting && st.moving === null ? actions.queued() : null
    const partner = met && partnerState(met, room, st.seat, performance.now())
    const words = inLanguage(COOP_QUEUE_WORDS).room
    clearTimeout(partnerDue)
    if (met && (partner === 'coming' || partner === 'back')) partnerDue = setTimeout(render, met.aloneSince + PARTNER_WAIT[partner === 'coming' ? 'join' : 'back'] - performance.now() + 50)
    const strip =
      met &&
      partner &&
      h(
        'div',
        { class: `coopq-strip${partner === 'missing' || partner === 'left' ? ' gone' : ''}`, role: 'status' },
        h('span', {}, words[partner], partner === 'here' && met.far && h('small', {}, inLanguage(COOP_QUEUE_WORDS).far)),
        partner === 'missing' || partner === 'left' ? navButton('other', words.next, actions.findOther, 'btn small confirm') : null,
      )
    // The room moving to the relay best for the group (the host's Start): a moment, then the run.
    const moving = st.moving !== null
    const waiting = moving
      ? m.choosing
      : connecting
        ? m.reconnecting
        : !lobby
          ? m.playing
          : host
            ? room.members.length === 1
              ? partner === 'coming'
                ? words.waitPartner
                : m.alone
              : ready.all
                ? m.allReady
                : m.waitAll(ready.ready, ready.total)
            : me?.ready
              ? m.waitHost
              : m.getReady
    const said = notice && notice.until > performance.now() ? notice.text : blocked && lobby ? m.noLegend : waiting

    const main = !lobby
      ? actions.rejoin && navButton('rejoin', m.rejoin, actions.rejoin, 'btn confirm')
      : host
        ? h('button', { class: 'btn confirm', type: 'button', 'data-nav': 'start', disabled: !ready.all || connecting || moving || blocked || partner === 'coming', onclick: () => (playSfx('select'), startNow(challenge, settings.difficulty)) }, m.start)
        : h(
            'button',
            { class: me?.ready ? 'btn' : 'btn confirm', type: 'button', 'data-nav': 'ready', disabled: blocked && !me?.ready, onclick: () => (playSfx('select'), later(() => client.setReady(!me?.ready))) },
            me?.ready ? m.unready : m.ready,
          )

    el.replaceChildren(
      h(
        'div',
        { class: 'dialog box profile coop-room' },
        coopTitle(arena ? `${v.title} · ${v.formats[format].size} ${v.formats[format].name}` : t().coop.hub.title, arena),
        h(
          'div',
          { class: 'invite-body coop-body' },
          strip,
          h(
            'div',
            { class: 'coop-code' },
            h('span', { class: 'coop-code-label' }, m.code),
            h('b', { class: 'coop-code-value' }, room.code),
            navButton('share', sheet() ? m.share : m.copy, () => void shareRoom(root, room.code), 'btn small'),
          ),
          columns ? h('div', { class: 'arena-room-teams' }, columns[0]!, h('span', { class: 'arena-vs' }, 'VS'), columns[1]!) : h('div', { class: 'coop-seats' }, ...seats),
          h('div', { class: 'coop-settings' }, h('span', { class: 'field-label' }, v.room.mode), mode),
          arena && h('div', { class: 'coop-settings' }, h('span', { class: 'field-label' }, v.room.format), formatPick),
          arena && h('div', { class: 'coop-settings' }, h('span', { class: 'field-label' }, v.room.map), mapPick),
          !arena && h('div', { class: 'coop-settings' }, h('span', { class: 'field-label' }, m.challenge), challengePick),
          !arena && h('div', { class: 'coop-settings' }, h('span', { class: 'field-label' }, m.legend), legendPick),
          !arena && h('div', { class: 'coop-settings' }, h('span', { class: 'field-label' }, m.difficulty), difficulty),
          challengeBadge,
          legendBadge,
          arena
            ? h('ol', { class: 'arena-room-steps' }, ...v.room.steps.map((step, i) => h('li', {}, h('span', { class: 'arena-step-n' }, String(i + 1)), h('span', {}, step))))
            : h('p', { class: 'invite-tip coop-rules' }, `${t().coop.hub.intro} ${m.rules}`),
        ),
        h('p', { class: `coop-wait${(notice && notice.until > performance.now()) || (blocked && lobby) ? ' error' : ''}`, role: 'status' }, said),
        h(
          'div',
          { class: 'buttons coop-buttons' },
          lobby ? navButton('partner', arena ? v.room.pokemon : legendRoom ? m.legendPick : m.partner, arena ? actions.arena : actions.partner) : null,
          main,
          actions.friends ? navButton('friends', m.friends, actions.friends) : null,
          navButton('leave', m.leave, confirmLeave),
        ),
        hint(m.hintKeys, m.hintTouch),
      ),
    )
    nav.paint()
  }

  const off = client.on((e) => {
    if (e.kind === 'denied') {
      playSfx('denied')
      notice = { text: t().coop.denied[e.why], until: performance.now() + 4000 }
      setTimeout(render, 4100)
    }
    if (e.kind === 'room' || e.kind === 'status' || e.kind === 'denied' || e.kind === 'moving') render()
  })
  root.append(el)
  render()
  // The highlight starts on what the player came to do: start (the host) or get ready.
  nav.focus(client.state().room?.members.some((x) => x.seat === client.state().seat && x.host) ? 'start' : 'ready')
  return { el, dim: 0.5, dispose: () => (off(), clearTimeout(partnerDue), nav.off(), sub?.dispose(), el.remove()) }
}
