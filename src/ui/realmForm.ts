import { formName } from '../game/realmForms'
import type { Input } from '../engine/input'
import { playSfx } from '../engine/audio'
import { portraitUrl } from '../render/sprites'
import { t } from '../i18n'
import { h } from './dom'
import { menu, type Screen } from './screens'
import './realmForm.css'

/**
 * "Andar como" (WAV-13): the sheet over the Poké Realm where the trainer
 * picks which form of its partner's line it walks as, among the ones the
 * relay listed at its welcome (`forms`, the API's from the Pokédex; the first
 * form first). Arrows, a pad's D-pad and A, a tap or a click pick; Escape or
 * a pad's B close it. Looks only: the walk, the bounds and every reward stay
 * the same in any form.
 */
export type FormSheet = {
  partner: string
  shiny: boolean
  /** The forms to pick from (dex numbers), the first form first. */
  forms: readonly number[]
  /** The one worn now. */
  current: number
  pick: (form: number) => void
  close: () => void
}

export const openFormSheet = (root: HTMLElement, input: Input, o: FormSheet): Screen => {
  const m = t().realm.form
  const buttons = o.forms.map((dex) =>
    h(
      'button',
      { class: dex === o.current ? 'realm-form-pick box current' : 'realm-form-pick box', type: 'button', 'aria-pressed': String(dex === o.current) },
      h('img', { src: portraitUrl(dex, o.shiny), alt: '', width: 40, height: 40 }),
      h('b', {}, formName(o.partner, dex)),
      dex === o.current ? h('small', {}, m.current) : null,
    ),
  )
  const panel = h(
    'div',
    { class: 'realm-picker realm-forms box', role: 'dialog', 'aria-label': m.title },
    h('p', { class: 'realm-picker-title' }, m.title),
    h('small', { class: 'realm-picker-hint' }, m.hint),
    h('div', { class: 'realm-form-list' }, ...buttons),
    h('button', { class: 'realm-back box', type: 'button', onclick: () => (playSfx('select'), o.close()) }, `← ${t().realm.cities.back}`),
  )
  const sheet = h('div', { class: 'screen realm-sheet-screen' }, panel)
  // A tap on the dim around the panel closes it, as Escape does.
  sheet.addEventListener('click', (e) => e.target === sheet && o.close())
  root.append(sheet)
  const nav = menu(
    input,
    buttons,
    (i) => {
      playSfx('select')
      const dex = o.forms[i]
      if (dex !== undefined && dex !== o.current) o.pick(dex)
      o.close()
    },
    { horizontal: true, initial: Math.max(0, o.forms.indexOf(o.current)) },
  )
  // Up and down move too, the list wrapping into rows on a phone.
  const off = input.onKey((key) => {
    if (key === 'Escape' || key === 'Backspace') o.close()
    else if (key === 'ArrowUp' || key === 'KeyW') nav.focus(nav.index - 1)
    else if (key === 'ArrowDown' || key === 'KeyS') nav.focus(nav.index + 1)
  })
  return { el: sheet, dispose: () => (nav.off(), off(), sheet.remove()) }
}
