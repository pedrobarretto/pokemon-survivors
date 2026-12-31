import { isSafariHabitat } from '../data/safari'
import { HATCHLINGS, PLAYABLE } from '../data/hatchlings'
import { eggLegend, giftLegend, LEGENDS, type LegendId } from '../data/legends'
import { ULTRA_SHINY } from '../game/ultraGifts'
import type { CosmogLegend } from '../game/legendPaths'
import { BAG_ITEMS, EVO_ITEMS } from '../data/shop'
import { giftInbox, nextGift, openGift } from '../account'
import { isCosmeticId, slotOf } from '../data/cosmetics'
import { gemsSignedIn } from '../gems'
import { chaletWords } from '../i18n/natal/chalet'
import { xmasLookWords } from '../i18n/natal/cosmetics'
import { quickIcon } from '../render/chaletIcons'
import { slotIconUrl } from '../render/gemArt'
import { loadWearables, wearableIcon } from '../render/wearables'
import { xmasIconUrl } from '../render/xmasIcons'
import { isWearableId } from '../data/wearables'
import { itemName } from './gemBits'
import { playCry, playSfx } from '../engine/audio'
import { blitEllipse, context2d } from '../engine/pixelart'
import type { Input } from '../engine/input'
import type { Hatch } from '../game/eggs'
import type { Gift, StyleRef } from '../game/gifts'
import { companionForm } from '../game/supporters'
import { supportWords } from '../i18n/natal/apoiadores'
import { bossWords } from '../i18n/natal/bosses'
import { economyWords } from '../i18n/natal/economy'
import { lateWords } from '../i18n/natal/late'
import { newYearWords } from '../i18n/newYear'
import { formatDay, formatNumber, formatPokeDollars, formatPokeDollarsShort, t } from '../i18n'
import { bagIcon, coinIcon, eggIcon, giftIcon, itemArt, medalIcon, ribbonIcon, sparkleIcon } from '../render/art'
import { manaphyEggIcon } from '../render/manaphyEggArt'
import { styleThumb } from '../render/card'
import { frameArtUrl, frameIcon, titleMark, wallpaperUrl } from '../render/cosmetics'
import { cryUrl, drawPokemon, loadedSprites, loadSpecies, portraitUrl } from '../render/sprites'
import { h, later, rich } from './dom'
import { hint, menu, type Screen } from './screens'

const styleIcons = new Map<string, string>()

/** A style as a small picture: the frame's ball (or rings), a corner of the sky, the wallpaper's tile. */
export const styleIcon = (style: StyleRef) => {
  const key = `${style.slot}:${style.id}`
  let url = styleIcons.get(key)
  if (!url) {
    url = style.slot === 'frame' ? frameIcon(style.id) : style.slot === 'background' ? styleThumb(null, style.id, 14, 14).toDataURL() : wallpaperUrl(style.id)
    styleIcons.set(key, url)
  }
  return url
}

/** What a gift brought: an icon and a line of light markup. The admin's desk previews gifts with it too. */
export const contentLine = (gift: Pick<Gift, 'content'>): { src: string; text: string } => {
  const m = t().gifts
  const c = gift.content
  switch (c.kind) {
    case 'egg':
      return { src: eggIcon(c.tier), text: m.egg(t().eggs.tiers[c.tier]) }
    case 'coins':
      return { src: coinIcon(2), text: m.coins(formatPokeDollars(c.amount)) }
    case 'title': {
      const mark = titleMark(c.title)
      return { src: mark ? frameArtUrl(mark) : medalIcon('gold'), text: m.newTitle(t().achievements.titles[c.title]) }
    }
    case 'style': {
      const names: Readonly<Record<string, string>> = t().mart.styles[c.style.slot]
      return { src: styleIcon(c.style), text: m.style[c.style.slot](names[c.style.id] ?? c.style.id) }
    }
    case 'shinyHatch':
      return { src: portraitUrl(HATCHLINGS[c.family].line[0].dex, true), text: m.shinyHatch(HATCHLINGS[c.family].name) }
    case 'family':
      return { src: portraitUrl(HATCHLINGS[c.family].line[0].dex, false), text: HATCHLINGS[c.family].name }
    case 'ribbon':
      return { src: ribbonIcon(c.ribbon.tier), text: m.ribbon(t().ribbons.names[c.ribbon.tier]) }
    case 'shinyPick':
      return { src: sparkleIcon(), text: m.shinyPick }
    case 'companion': {
      const form = companionForm(c.id)
      return { src: portraitUrl(form.dex), text: m.companion(form.name) }
    }
    case 'bag':
      return { src: bagIcon(c.item), text: m.bag(c.count, BAG_ITEMS[c.item].name) }
    case 'legend':
      // Manaphy comes as its egg, and hatches when opened (`ui/manaphyEgg.ts`); its shiny (a Phione's, `GATED_SHINY`) comes as itself.
      if (eggLegend(c.legend) && !c.shiny) return { src: manaphyEggIcon(), text: t().scWave.egg.gift }
      // A legend's shiny: Poipole's, the shiny Ultra Beasts' gift (`game/ultraGifts.ts`), or one that comes its own way (`OWN_WAY_SHINIES`: Zygarde's, Kubfu's, Keldeo's…).
      if (c.shiny) return { src: portraitUrl(LEGENDS[c.legend].line[0].dex, true), text: giftLegend(c.legend) ? t().ultra.shiny.gift : m.legendShiny(LEGENDS[c.legend].name) }
      return { src: portraitUrl(LEGENDS[c.legend].line[0].dex), text: m.legend(LEGENDS[c.legend].name) }
    case 'evoItem':
      return { src: itemArt(c.item), text: EVO_ITEMS[c.item].name }
    case 'shadow':
      return { src: portraitUrl(HATCHLINGS[c.family].line[0].dex), text: t().rocket.gifts.shadow(HATCHLINGS[c.family].name) }
    case 'reshadow':
      return { src: portraitUrl(PLAYABLE[c.id].line[0].dex), text: t().rocket.gifts.reshadow(PLAYABLE[c.id].name) }
    case 'cosmetic':
      // A gem shop look: its icon (its slot's until `reveal` draws a worn one itself) and its name (an id this build's catalog lacks reads as a look, unnamed).
      return isCosmeticId(c.id) ? { src: xmasIconUrl(c.id) ?? slotIconUrl(slotOf(c.id)), text: xmasLookWords().gift.look(itemName(c.id), gemsSignedIn()) } : { src: giftIcon(), text: xmasLookWords().gift.unknown }
    case 'quick':
      return { src: quickIcon(), text: chaletWords().gift.quick(c.count) }
    case 'cap':
      return { src: itemArt('bottleCap'), text: chaletWords().gift.cap }
    case 'bundle':
      // The gift box lists what's inside one by one (`reveal`); anywhere else it's a box and all of it in a line.
      return { src: giftIcon(), text: c.items.map((item) => contentLine({ content: item }).text).join(' ') }
  }
}

/** Why it came: an invite, friends brought, a donation, the admin's present, joining the Discord, the Noite das Bruxas candy jar, its Caça aos Fantasmas or its supporters' gift, the Kecleon Shop, a Festival da Praça's pot or its Mecenas, being an OG Supporter, an Arena season's peak tier, finding a hidden zone, completing a region's Pokédex, or a day of the challenge (the place is in the ribbon). */
export const reasonLine = (gift: Gift) => {
  const c = gift.content
  if (c.kind === 'ribbon') return t().gifts.ribbonWhy(formatDay(c.ribbon.day), c.ribbon.rank, c.ribbon.total)
  const r = gift.reason
  if (!r) return null
  switch (r.kind) {
    case 'welcome':
      return t().gifts.welcome(r.from)
    case 'friends':
      return t().gifts.friends(r.count)
    case 'support':
      return t().gifts.support(r.tier)
    case 'staff':
      return t().gifts.staff(r.from)
    case 'discord':
      return t().gifts.discord
    case 'halloween':
      return t().gifts.halloween
    case 'halloweenSupport':
      return t().gifts.halloweenSupport
    case 'christmasSupport':
      return supportWords().gift
    case 'christmasGoal':
      return economyWords().gifts.goal(r.stage)
    case 'christmasSack':
      return economyWords().gifts.sack(formatNumber(r.presents))
    case 'christmasLate':
      return lateWords().gift
    case 'newYear':
      return newYearWords().gift
    case 'ghostHunt':
      return t().gifts.ghostHunt
    case 'blizzardHunt':
      return r.nightmare ? bossWords().giftNightmare(t().difficulty.names.nightmare) : bossWords().gift
    case 'loyalty':
      return t().gifts.loyalty(r.stamps)
    case 'tycoon':
      return t().gifts.tycoon
    case 'festival':
      return t().gifts.festival(t().festival.names[r.festival], formatPokeDollarsShort(r.pot))
    case 'patron':
      return t().gifts.patron(t().festival.names[r.festival])
    case 'og':
      return t().gifts.og
    case 'ultraBeasts':
      return c.kind === 'legend' && c.shiny ? t().ultra.shiny.reason(ULTRA_SHINY.need) : t().gifts.ultraBeasts
    case 'arenaSeason':
      return t().gifts.arenaSeason(r.season)
    case 'hiddenZone':
      return t().gifts.hiddenZone[r.zone]
    case 'season':
      return t().seasonUnlocks.way[r.way]
    case 'dex':
      return t().gifts.dex(r.region === 'national' ? null : t().dex.regions[r.region])
    case 'mastery':
      return t().mastery.reason
    case 'dexCaught':
      return t().dexMilestones.reason(r.percent)
    case 'rocket':
      return t().rocket.gifts.reason
    case 'chalet':
      return chaletWords().gift.reason
    case 'bugContest':
      return t().gifts.bugContest(r.rank)
    case 'safariDex':
      return isSafariHabitat(r.habitat) ? t().gifts.safariDex(t().minigames.safari.habitats[r.habitat].name) : t().gifts.safariDexAll
    case 'path':
      return t().paths.gift[r.path]
    case 'quest':
      return t().quests.gifts[r.way]
    case 'era1': {
      const rk = t().ranking
      const side = r.side === 'standard' || r.side === 'legend' ? rk.modes[r.side] : rk.sizes[r.side]
      return t().gifts.era1(r.rank, `${side} · ${t().difficulty.names[r.difficulty]}`)
    }
  }
}

/** The side one of a bundle's icons fills at most, px (`.gift-set-icon` in the CSS). */
const SET_ICON = 48

/** A bundle's icon as big as `SET_ICON` takes in whole pixels, whatever its own size. */
const wholeIcon = (src: string) => {
  const img = h('img', { alt: '' })
  img.addEventListener('load', () => {
    const scale = Math.max(1, Math.floor(SET_ICON / Math.max(img.naturalWidth, img.naturalHeight)))
    img.width = img.naturalWidth * scale
    img.height = img.naturalHeight * scale
  })
  img.src = src
  return img
}

/** How long the box shakes before it bursts open, in ms (`.gift-big.opening` in the CSS). */
const OPENING_MS = 700

type Action = { label: string; run: () => void }

export type GiftScreenActions = {
  /** A shiny hatch came out: play its scene (this screen is gone by then). */
  hatch: (hatch: Hatch) => void
  /** A shiny ticket came out and the player wants to pick now: the Hall's shiny picker. */
  pick: () => void
  /** Cosmog's legend came out (its path's gift): the evolution scene plays. */
  evolve: (legend: CosmogLegend) => void
  /** A legend's egg came out (the Ovo de Manaphy): its hatching scene plays (`ui/manaphyEgg.ts`). */
  legendEgg: (legend: LegendId) => void
  /** Back to the lobby. */
  close: () => void
}

/**
 * Presente Misterioso: the lobby's gift box opens the waiting gifts one at a
 * time (`nextGift`). The closed box says why it came; a tap or Abrir shakes
 * it open (`openGift` lands it in the save) and shows what it brought. A
 * shiny hatch goes straight to its hatching scene, a shiny ticket offers its
 * picker, several things in one box come out as a list, and Próximo opens
 * the next. An egg with the incubator full waits in the box, with all that came with it. Esc or Backspace go back to the lobby, except while it opens.
 */
export const giftScreen = (root: HTMLElement, input: Input, actions: GiftScreenActions): Screen => {
  const el = h('div', { class: 'screen dim' })
  let nav: ReturnType<typeof menu> | null = null
  let timer = 0
  let busy = false
  let closed = false

  /** A legend that came as a gift stands on a lit stage, alive (`tick`), instead of a portrait. */
  let stage: { canvas: HTMLCanvasElement; dex: number; shiny: boolean } | null = null

  const show = (gift: Gift, body: readonly (HTMLElement | false)[], buttons: readonly Action[], opening = true) => {
    const m = t().gifts
    const why = reasonLine(gift)
    const els = buttons.map((a) => h('button', { class: 'btn' }, a.label))
    nav?.off()
    nav = menu(input, els, (i) => (playSfx('select'), later(buttons[i]!.run)), { horizontal: true })
    el.replaceChildren(
      h(
        'div',
        { class: opening ? 'dialog box pop gift-dialog' : 'dialog box gift-dialog' },
        why && h('small', { class: 'gift-why' }, why),
        h('div', { class: 'dialog-title' }, m.title),
        ...body,
        h('div', { class: 'buttons' }, ...els),
        hint(m.hintKeys, m.hintTouch),
      ),
    )
  }

  /** The next gift's closed box, or the lobby when none waits. */
  const closedBox = () => {
    const m = t().gifts
    const next = nextGift()
    if (!next) return close()
    const more = giftInbox().length - 1
    const box = h('button', { class: 'gift-big', type: 'button', 'aria-label': m.open }, h('img', { src: giftIcon(), alt: '' }))
    if (next.blocked) return show(next.gift, [box, h('p', { class: 'gift-note' }, m.full)], [{ label: m.ok, run: close }])
    box.addEventListener('click', () => open(next.gift, box))
    show(next.gift, [box, h('p', { class: 'gift-note' }, m.tapToOpen), more > 0 && h('small', { class: 'gift-more' }, m.more(more))], [
      { label: m.open, run: () => open(next.gift, box) },
      { label: m.later, run: close },
    ])
  }

  /** Shakes the box, then lands the gift and shows what came out. */
  const open = (gift: Gift, box: HTMLElement) => {
    if (busy) return
    busy = true
    nav?.off()
    box.classList.add('opening')
    playSfx('item')
    timer = window.setTimeout(() => {
      busy = false
      reveal(gift)
    }, OPENING_MS)
  }

  const reveal = (gift: Gift) => {
    const m = t().gifts
    const out = openGift(gift.id)
    if (!out || out.status === 'claimed') return closedBox()
    if (out.status === 'wait') return closedBox()
    if (out.hatch) {
      const hatch = out.hatch
      dispose()
      return later(() => actions.hatch(hatch))
    }
    const content = gift.content
    // A legend's shiny (Manaphy's from a Phione, Solgaleo's from a Cosmog grown again) is revealed as itself, not hatched or evolved again.
    if (content.kind === 'legend' && eggLegend(content.legend) && !content.shiny) {
      const legend = content.legend
      dispose()
      return later(() => actions.legendEgg(legend))
    }
    if (gift.reason?.kind === 'path' && gift.reason.path === 'cosmog' && content.kind === 'legend' && !content.shiny && (content.legend === 'solgaleo' || content.legend === 'lunala')) {
      const legend = content.legend
      dispose()
      return later(() => actions.evolve(legend))
    }
    playSfx('unlock')
    const line = contentLine(gift)
    const left = giftInbox().length
    stage = null
    const c = gift.content
    let shown: HTMLElement = h('img', { src: line.src, alt: '' })
    if (c.kind === 'legend') {
      const dex = LEGENDS[c.legend].line[0].dex
      const shiny = c.shiny === true
      stage = { canvas: h('canvas', { class: 'gift-stage', width: STAGE.w, height: STAGE.h, 'aria-hidden': 'true' }), dex, shiny }
      shown = stage.canvas
      void loadSpecies(dex, shiny)
      playCry(cryUrl(dex), 0.5)
    }
    // A worn look shows as the piece itself, once the wearables' engine drew it.
    if (c.kind === 'cosmetic' && isWearableId(c.id)) {
      const [id, img] = [c.id, shown]
      void loadWearables().then(() => {
        const icon = wearableIcon(id)
        if (!icon || !(img instanceof HTMLImageElement)) return
        // Three times its pixels, whatever its size: whole pixels, never stretched to the box.
        img.src = icon.toDataURL()
        img.style.width = `${icon.width * 3}px`
        img.style.height = `${icon.height * 3}px`
      }, () => undefined)
    }
    const burst = () => h('span', { class: 'gift-burst', 'aria-hidden': 'true' })
    const body =
      c.kind === 'bundle'
        ? [h('ul', { class: 'gift-set' }, ...c.items.map((item) => contentLine({ content: item })).map((l) => h('li', {}, h('span', { class: 'gift-set-icon' }, burst(), wholeIcon(l.src)), rich(l.text))))]
        : [h('div', { class: c.kind === 'legend' ? 'gift-prize gift-legend' : 'gift-prize' }, burst(), shown), rich(line.text, { class: 'gift-note' })]
    const buttons: Action[] = [
      ...(gift.content.kind === 'shinyPick' ? [{ label: m.pickNow, run: () => (dispose(), later(actions.pick)) }] : []),
      left > 0 ? { label: m.next(left), run: closedBox } : { label: m.ok, run: close },
    ]
    show(gift, body, buttons, false)
  }

  const offKeys = input.onKey((key) => (key === 'Escape' || key === 'Backspace') && !busy && close())

  const dispose = () => {
    closed = true
    window.clearTimeout(timer)
    nav?.off()
    offKeys()
    el.remove()
  }

  const close = () => {
    if (closed) return
    playSfx('select')
    dispose()
    later(actions.close)
  }

  /** The legend's stage: a pool of gold light, sparkles winking round it, and the legend at twice its size when it fits. */
  const tick = (time: number) => {
    if (!stage || !stage.canvas.isConnected) return
    const ctx = context2d(stage.canvas)
    const { w, h: height } = STAGE
    ctx.clearRect(0, 0, w, height)
    blitEllipse(ctx, 40, 9, 'rgba(248,208,72,0.35)', w / 2, height - 12)
    blitEllipse(ctx, 26, 6, 'rgba(255,244,192,0.55)', w / 2, height - 12)
    for (let i = 0; i < 8; i++) {
      if (Math.floor(time * 3 + i * 1.7) % 4 === 0) continue
      const a = (i / 8) * Math.PI * 2 + time * 0.4
      const x = Math.round(w / 2 + Math.cos(a) * 46)
      const y = Math.round(height / 2 - 4 + Math.sin(a) * 30)
      ctx.fillStyle = '#fff4c0'
      ctx.fillRect(x, y - 1, 1, 3)
      ctx.fillRect(x - 1, y, 3, 1)
    }
    const s = loadedSprites(stage.dex, stage.shiny)
    if (!s) return
    const scale = Math.max(s.bodyW, s.bodyH) * 2 <= height - 16 ? 2 : 1
    drawPokemon(ctx, s, 'Idle', 0, time, w / 2, height - 12, { scale })
  }

  root.append(el)
  closedBox()
  return { el, dispose, tick }
}

/** The legend gift's stage canvas, px (shown at twice that, `.gift-stage`). */
const STAGE = { w: 112, h: 96 } as const
