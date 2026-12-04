import { accountState, spendFromSave } from '../account'
import { STALL_FURNITURE, XMAS_ECONOMY } from '../data/christmasEconomy'
import { isFurnitureId } from '../data/furniture'
import { BAG_ITEMS, INCUBATOR } from '../data/shop'
import type { StallGoodId } from '../data/visitors'
import { CHRISTMAS } from '../data/christmas'
import { playSfx } from '../engine/audio'
import { bagCount } from '../game/bag'
import { buyStocking, christmasCardsOn, giftTaken, stockingBlock, stockingItem, takeChristmasGift } from '../game/christmasShop'
import { presentsLeft, spendPresents } from '../game/christmasSave'
import { dayNumber, type DayKey } from '../game/day'
import { quickCount } from '../game/incubator'
import type { Save } from '../game/meta'
import { buyFromStall, stallBlock, stallGood, stallStockLeft } from '../game/stalls'
import { formatDay, formatNumber, formatPokeDollars, t } from '../i18n'
import { economyWords } from '../i18n/natal/economy'
import { natalIconUrl, presentIconUrl } from '../natalIcons'
import { assetUrl } from '../assets'
import { stockingIcon } from '../render/natalEconomyArt'
import { incubatorIcon } from '../render/art'
import type { DialogueLine } from './dialogue'
import { h, setText } from './dom'
import { presentsBalance } from './natalEconomy'
import { shopKit, type ShopCard } from './shop'
import { shopIcon } from './shopIcons'
import { stallDay } from './visitors'

/**
 * Natal 2026 at the Kecleon Shop (`data/christmasEconomy.ts`): what Delibird's
 * stall sells for presents besides its egg (Quick Incubators, a few Bag items
 * a day, the Realm's Christmas furniture), its words, and the Vitrine's two
 * Christmas cards. The shop lays them on its shelves (`ui/shop.ts`).
 */

/** A count of presents under the present's icon, for a card's price (the icon says the currency, as ₽ does: a narrow card has no room for the word). */
const presentPrice = (n: number) => h('span', { class: 'shop-presents', 'aria-label': economyWords().presents(formatNumber(n)) }, h('img', { src: presentIconUrl(), alt: '' }), formatNumber(n))

/** Sets a card's price to a count of presents (its icon beside it), or to a blocked card's words. */
export const setPresentPrice = (price: HTMLElement, cost: number, blocked: string | null) => (blocked === null ? price.replaceChildren(presentPrice(cost)) : setText(price, blocked))

/** The line under every card paid in presents: what's left to spend, and that the earned count keeps them all. */
export const presentFunds = (save: Save) => economyWords().stall.funds(formatNumber(presentsLeft(save.christmas)), formatNumber(save.christmas.presents))

/** The stall's line over its shelf: whose it is and until when, then the balance, both sides spelled out. */
export const natalStallIntro = () => {
  const w = economyWords()
  const { left, earned } = presentsBalance()
  return [w.stall.intro(formatDay(CHRISTMAS.grace)), w.balance.left(formatNumber(left)), w.balance.earned(formatNumber(earned))].join(' · ').replaceAll('*', '')
}

/** Delibird's hello on its shelf: one of its lines, by the day (the same all day long). */
export const natalStallHello = (): DialogueLine => {
  const lines = economyWords().stall.hello
  return { text: lines[dayNumber(stallDay()) % lines.length]!, emotion: 'Happy' }
}

/** Delibird's thanks after a purchase, a different one each time. */
export const natalStallThanks = (n: number): DialogueLine => {
  const lines = economyWords().stall.thanks
  return { text: lines[n % lines.length]!, emotion: n % 2 ? 'Joyous' : 'Happy' }
}

/** What a blocked card paid in presents says instead of its price; null while it sells (a poor save sees the price, dimmed). */
const blockedText = (block: ReturnType<typeof stallBlock>) => (block === null || block === 'poor' ? null : block === 'soldOut' ? economyWords().stall.blocks.soldOut : t().shop.stall.blocks[block])

/** One of the stall's goods that isn't an egg: a Quick Incubator (no stock) or a Bag item (a few a day), for presents. */
export const natalGoodCard = (good: StallGoodId): ShopCard => {
  const w = economyWords().stall
  const g = stallGood(good)
  const day = stallDay()
  const bag = 'bag' in g ? g.bag : null
  const name = bag ? BAG_ITEMS[bag].name : t().shop.incubator.quick
  const picture = () => (bag ? shopIcon(bag) : shopKit.img(incubatorIcon(true), 'shop-egg'))
  const { el, badges, sub, price } = shopKit.shell(picture(), name)
  const owned = (save: Save) => (bag ? bagCount(save.bag, bag) : quickCount(save.incubator))
  return {
    el,
    refresh: (save) => {
      const block = stallBlock(save, good, day)
      const left = stallStockLeft(save, good, day)
      shopKit.setBadges(badges, [])
      setText(sub, left === null ? w.quickSub : w.today(left, 'bag' in g ? g.stock : 0))
      setPresentPrice(price, g.price, blockedText(block))
      el.classList.toggle('sold', block === 'soldOut')
      el.classList.toggle('poor', block === 'poor')
    },
    describe: (save) => {
      const block = stallBlock(save, good, day)
      return {
        icon: picture(),
        title: `${name} ×${owned(save)}`,
        text: [bag ? t().bag.descriptions[bag] : t().shop.incubator.quickText(INCUBATOR.quick.speed), bag ? w.have(owned(save)) : w.quickNote(owned(save)), presentFunds(save)].join(' '),
        action: block === 'poor' ? w.blocks.poor : (blockedText(block) ?? t().mart.buy(economyWords().presents(formatNumber(g.price)))),
        disabled: block !== null,
      }
    },
    act: (save) => buyFromStall(save, good, day),
  }
}

/* ---------------- The Realm's Christmas furniture ---------------- */

/** What the shelf needs from the shop's panel: `reload` shows the save again once a purchase the API made landed. */
type Panel = { reload: () => void }

/**
 * A piece of the Realm's Christmas furniture for presents (`STALL_FURNITURE`):
 * only the API sells it (`POST /christmas/stall/furniture`, out of the stored
 * save's presents, like furniture for ₽), so the purchase is asked for and
 * the panel reloads once it lands.
 */
const furnitureCard = (id: string, cost: number, panel: Panel): ShopCard => {
  const w = economyWords().stall
  const name = (t().furniture.names as Readonly<Record<string, string>>)[id] ?? id
  const picture = () => shopKit.img(isFurnitureId(id) ? assetUrl(`furniture/${id}.png`) : natalIconUrl('presentGreen'), 'shop-pixel')
  const { el, badges, sub, price } = shopKit.shell(picture(), name)
  let busy = false
  let failed = false
  const poor = (save: Save) => presentsLeft(save.christmas) < cost
  const guest = () => accountState().kind !== 'signedIn'
  return {
    el,
    refresh: (save) => {
      shopKit.setBadges(badges, [])
      setText(sub, w.furniture.sub)
      setPresentPrice(price, cost, null)
      el.classList.toggle('poor', poor(save))
    },
    describe: (save) => ({
      icon: picture(),
      title: name,
      text: [w.furniture.text, failed ? w.furniture.failed : presentFunds(save)].join(' '),
      // Furniture is the account's (the Realm's): a guest is told so instead of a purchase that can't go.
      action: guest() ? w.furniture.guest : poor(save) ? w.blocks.poor : t().mart.buy(economyWords().presents(formatNumber(cost))),
      disabled: guest() || poor(save) || busy,
    }),
    act: (save) => {
      if (busy || guest() || poor(save)) return null
      busy = true
      failed = false
      void spendFromSave('/christmas/stall/furniture', { id }, cost, spendPresents).then((done) => {
        busy = false
        failed = !done.ok
        playSfx(done.ok ? 'buy' : 'denied')
        panel.reload()
      })
      return save
    },
    said: () => null,
  }
}

/** The stall's furniture shelf, under its own heading; nothing while `STALL_FURNITURE` is empty. */
export const natalFurnitureStock = (panel: Panel): (ShopCard | string)[] =>
  STALL_FURNITURE.length === 0 ? [] : [economyWords().stall.furniture.group, ...STALL_FURNITURE.map((f) => furnitureCard(f.id, f.presents, panel))]

/* ---------------- The Vitrine's Christmas cards ---------------- */

/** Kecleon's present: free presents, once a Brasília day. */
const giftCard = (day: DayKey): ShopCard => {
  const w = economyWords().vitrine
  const n = XMAS_ECONOMY.vitrine.gift
  const picture = () => shopKit.img(natalIconUrl('presentGreen'), 'shop-pixel')
  const { el, badges, sub, price } = shopKit.shell(picture(), w.gift.name)
  el.classList.add('gift')
  return {
    el,
    refresh: (save) => {
      const taken = giftTaken(save, day)
      shopKit.setBadges(badges, [shopKit.badge('gift', w.badge)])
      setText(sub, economyWords().presents(formatNumber(n)))
      setText(price, taken ? w.gift.claimed : w.gift.free)
      el.classList.toggle('sold', taken)
    },
    describe: (save) => {
      const taken = giftTaken(save, day)
      return { icon: picture(), title: w.gift.name, text: w.gift.text(n), action: taken ? w.gift.claimed : w.gift.claim, disabled: taken }
    },
    act: (save) => takeChristmasGift(save, day),
  }
}

/** The Meia de Natal: presents and the day's Bag item for ₽, once a Brasília day. */
const stockingCard = (day: DayKey): ShopCard => {
  const w = economyWords().vitrine
  const { price: cost, presents } = XMAS_ECONOMY.vitrine.stocking
  const item = BAG_ITEMS[stockingItem(day)].name
  const picture = () => shopKit.img(stockingIcon(), 'shop-pixel')
  const { el, badges, sub, price } = shopKit.shell(picture(), w.stocking.name)
  const blocked = (save: Save) => {
    const block = stockingBlock(save, day)
    return block === 'soldOut' ? t().shop.blocks.soldOut : null
  }
  return {
    el,
    refresh: (save) => {
      const block = stockingBlock(save, day)
      shopKit.setBadges(badges, [shopKit.badge('exclusive', w.badge)])
      setText(sub, w.stocking.sub(presents, item))
      setText(price, blocked(save) ?? formatPokeDollars(cost))
      el.classList.toggle('sold', block === 'soldOut')
      el.classList.toggle('poor', block === 'poor')
    },
    describe: (save) => {
      const block = stockingBlock(save, day)
      return {
        icon: picture(),
        title: w.stocking.name,
        text: w.stocking.text(presents, item),
        action: block === 'poor' ? t().shop.blocks.poor : (blocked(save) ?? t().mart.buy(formatPokeDollars(cost))),
        disabled: block !== null,
      }
    },
    act: (save) => buyStocking(save, day),
  }
}

/** The Vitrine's Christmas cards on `day`: Kecleon's present and the Meia de Natal; none outside the event. */
export const natalVitrineCards = (day: DayKey): ShopCard[] => (christmasCardsOn(day) ? [giftCard(day), stockingCard(day)] : [])
