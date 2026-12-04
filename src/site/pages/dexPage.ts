import { branchesAt, branchesOf, branchStage } from '../../data/branches'
import { familySource } from '../../data/familySource'
import { isHatchling, isStarter, PLAYABLE, type HatchlingId, type PlayableId } from '../../data/hatchlings'
import { legendEvent, LEGENDS, type LegendId, type LegendUnlock } from '../../data/legends'
import { MEGAS, megasOf } from '../../data/megas'
import { STARTER_IDS, type PlayableDef } from '../../data/starters'
import { formLine } from '../../game/branch'
import { branchNeeds } from '../../game/evoItems'
import { MOVES } from '../../game/moves'
import type { Locale } from '../../i18n'
import { MESSAGES } from '../../i18n/messages'
import { SITE_MESSAGES, type SiteMessages } from '../../i18n/site'
import { html, type Html } from '../html'
import { layout } from '../layout'
import { appearances, dexPages, siteLegends, type DexEntry, type DexPage } from '../pokedex'
import { dexPaths, ROUTES } from '../routes'
import { createSpriteCss } from '../spriteCss'
import { TIER_SNAPSHOT } from '../../data/tierRuns'
import { currentTierList, winPercent, type FamilyId } from '../tierList'
import { appearance, captureText, card, giftNote, ownShinyNote, pathNote } from './pokedex'

/** A question and its answer, shown on the page and repeated in its `FAQPage` JSON-LD. */
type Qa = { q: string; a: string }

/** What a family's page and its search snippet are called: its stages, or the first one "and its evolutions" past three (Eevee). */
const namesOf = (page: DexPage, m: SiteMessages) => {
  const names = page.entries.map((e) => e.name)
  return names.length > 3 ? [m.dexPage.family(names[0]!)] : names
}

const typesOf = (entry: DexEntry, m: SiteMessages) => entry.types.map((t) => m.types[t])

/** Each evolution of a line: the form (or the forms a branching one picks from) and its level. */
const evolutionSteps = (id: PlayableId, m: SiteMessages) => {
  const s: PlayableDef = PLAYABLE[id]
  return s.line.slice(1).map((stage, i) => {
    const options = branchesAt(id, i + 1)
    const names = options.length > 0 ? options.map((b) => branchStage(b).name) : [stage.name]
    return m.dexPage.step(names, s.line[i]!.evolveAt ?? 0)
  })
}

/** A family's place on the tier list (`site/tierList.ts`), or null while it's short of runs. */
const rankOf = (id: FamilyId) => currentTierList().ranked.find((f) => f.id === id) ?? null

/** The family's tier and Normal win rate under the play button, linking to the tier list. */
const tierLine = (id: FamilyId, m: SiteMessages, locale: Locale) => {
  const rank = rankOf(id)
  return html`<p class="dex-tier"><a href="${ROUTES.tierList[locale]}">${rank
    ? html`<span class="tier-chip tier-${rank.tier}">${rank.tier}</span> ${m.dexPage.tierLine(rank.tier, winPercent(rank.cells.normal))}`
    : m.dexPage.tierLineNone} →</a></p>`
}

const tierQa = (id: FamilyId, name: string, m: SiteMessages): Qa => {
  const rank = rankOf(id)
  return {
    q: m.dexPage.tierQ(name),
    a: rank ? m.dexPage.tierA(name, rank.tier, winPercent(rank.cells.normal), rank.cells.normal.runs, TIER_SNAPSHOT.days) : m.dexPage.tierNoneA(name),
  }
}

/** How a family is first had, by its source (`familySource`): the Safári, the Game Corner or its egg. */
const hatchA = (id: HatchlingId, name: string, m: SiteMessages, game: (typeof MESSAGES)[Locale]) => {
  const source = familySource(id)
  return source === 'safari' ? m.dexPage.safariA(name) : source === 'corner' ? m.dexPage.cornerA(name) : m.dexPage.eggA(name, game.eggs.tiers[source])
}

const familyFaq = (id: FamilyId, base: DexEntry, m: SiteMessages, locale: Locale): Qa[] => {
  const name = base.name
  const game = MESSAGES[locale]
  const steps = evolutionSteps(id, m)
  const needsItem = formLine(id, null).some((st) => st.item) || branchesOf(id).some((b) => branchNeeds(b))
  const megas = megasOf(id).map((mega) => MEGAS[mega].name)
  const unlock = isHatchling(id) ? hatchA(id, name, m, game) : m.dexPage.starterA(name)
  return [
    { q: m.dexPage.unlockQ(name), a: unlock },
    ...(steps.length > 0 ? [{ q: m.dexPage.evolveQ(name), a: `${m.dexPage.evolveA(steps)}${needsItem ? ` ${m.dexPage.evolveItem}` : ''}` }] : []),
    { q: m.dexPage.signatureQ(name), a: m.dexPage.signatureA(name, MOVES[PLAYABLE[id].signature].name) },
    ...(megas.length > 0 ? [{ q: m.dexPage.megaQ(name), a: m.dexPage.megaA(megas) }] : []),
    tierQa(id, name, m),
  ]
}

const legendFaq = (id: LegendId, entry: DexEntry, m: SiteMessages, locale: Locale): Qa[] => {
  const def = LEGENDS[id]
  const rule: LegendUnlock = def.unlock
  // A legend never fought says how it comes (a path, a gift), and its shiny its own way (Zygarde, Meltan, Diancie).
  const unlock = rule.path || rule.after ? pathNote(id, locale) : entry.source.kind === 'gift' ? giftNote(id, locale) : captureText(rule, m)
  const form = 'form' in def ? m.dexPage.awakens(def.form.name) : ''
  const where = entry.source.kind === 'wild' ? appearances(entry.source.id).map((a) => appearance(a, m)) : []
  return [
    { q: m.dexPage.catchQ(entry.name), a: [unlock, form, ownShinyNote(id, locale) ?? m.pokedex.captureShiny].filter(Boolean).join(' ') },
    ...(where.length > 0 ? [{ q: m.dexPage.whereQ(entry.name), a: `${where.join('; ')}.` }] : []),
  ]
}

/** The page's opening: what the Pokémon is in the game, in one sentence, then its blurb from the game. */
const intro = (page: DexPage, m: SiteMessages, locale: Locale) => {
  const base = page.entries[0]!
  const blurb = MESSAGES[locale].blurbs[page.id]
  if (page.kind === 'legend') {
    const event = legendEvent(page.id)
    const what = event === 'christmas' ? m.dexPage.eventLegendChristmas(base.name, typesOf(base, m)) : event ? m.dexPage.eventLegend(base.name, typesOf(base, m)) : m.dexPage.legend(base.name, typesOf(base, m), siteLegends().length)
    return `${what} ${blurb}`
  }
  const what = isStarter(page.id) ? m.dexPage.starter(base.name, typesOf(base, m), base.region.name, STARTER_IDS.length) : m.dexPage.egg(base.name, typesOf(base, m))
  return `${what} ${blurb}`
}

const megaSection = (id: PlayableId, m: SiteMessages) => {
  const megas = megasOf(id)
  return (
    megas.length > 0 &&
    html`<section class="box doc-section"><h2>${m.dexPage.mega}</h2><ul class="list">${megas.map(
      (mega) => html`<li><b>${MEGAS[mega].name}</b>: ${m.dexPage.megaLine(MEGAS[mega].stone, MEGAS[mega].ability)}</li>`,
    )}</ul></section>`
  )
}

/** Links to every other Pokémon page, by group, so each page leads to the rest. */
const others = (current: DexPage, locale: Locale, m: SiteMessages) => {
  const group = (p: DexPage) => (p.kind === 'legend' ? 'legendary' : isStarter(p.id) ? 'starter' : 'egg')
  const groups = (['starter', 'egg', 'legendary'] as const).map((g) => ({ g, pages: dexPages().filter((p) => group(p) === g) }))
  return html`<nav class="box doc-section dex-others" aria-label="${m.dexPage.others}">
    <h2>${m.dexPage.others}</h2>
    ${groups.map(
      ({ g, pages }) => html`<h3>${m.dexPage.groups[g]}</h3><p>${pages.map(
        (p, i) => html`${i > 0 && ' · '}<a href="${dexPaths(p.slug)[locale]}"${p === current ? html` aria-current="page"` : ''}>${p.entries[0]!.name}</a>`,
      )}</p>`,
    )}
    <p><a class="btn-link" href="${ROUTES.pokedex[locale]}">★ ${m.dexPage.back}</a></p>
  </nav>`
}

/** `/pokedex/<slug>/`: one Pokémon's page, its cards from the Pokédex and the answers people search for, generated from `data/*`. */
export const dexPage = (page: DexPage, locale: Locale) => {
  const m = SITE_MESSAGES[locale]
  const base = page.entries[0]!
  const names = page.kind === 'legend' ? [base.name] : namesOf(page, m)
  const css = createSpriteCss()
  const faq = page.kind === 'legend' ? legendFaq(page.id, base, m, locale) : familyFaq(page.id, base, m, locale)
  const play = page.kind === 'legend' ? m.playCta : m.dexPage.play(base.name)
  const main: Html = html`<div class="page-head">
    <h1>${m.dexPage.h1(names)}</h1>
    <p class="lead">${intro(page, m, locale)}</p>
  </div>
  <p class="cta"><a class="btn-play" href="${ROUTES.play[locale]}">▶ ${play}</a></p>
  ${page.kind === 'family' && tierLine(page.id, m, locale)}
  <div class="dex-grid">${page.entries.map((e) => card(e, locale, css))}</div>
  <div class="doc-body narrow dex-page">
    ${page.kind === 'family' && megaSection(page.id, m)}
    <section class="box doc-section"><h2>${m.dexPage.faq}</h2>${faq.map(({ q, a }) => html`<h3>${q}</h3><p>${a}</p>`)}</section>
    ${others(page, locale, m)}
  </div>`
  return layout(
    {
      id: 'pokedex',
      locale,
      title: page.kind === 'legend' ? m.dexPage.legendTitle(base.name) : m.dexPage.title(names),
      description: page.kind === 'legend' ? m.dexPage.legendDescription(base.name) : m.dexPage.description(base.name, MOVES[PLAYABLE[page.id].signature].name),
      css: css.css(),
      sub: { name: names.join(', '), paths: dexPaths(page.slug) },
      schema: [
        {
          '@type': 'FAQPage',
          mainEntity: faq.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
        },
      ],
    },
    main,
  )
}
