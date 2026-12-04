import { assetUrl } from './assets'
import { NATAL_ICONS, PRESENT_ICON, type NatalIconId } from './data/natalIcons'

/** The URL of one of Natal 2026's item icons (`NATAL_ICONS`), for an `<img>` or a canvas. */
export const natalIconUrl = (id: NatalIconId) => assetUrl(NATAL_ICONS[id].file)

/** The event's currency, the present: the icon the HUD, the stall, the lobby's card and the chalet show. */
export const presentIconUrl = () => natalIconUrl(PRESENT_ICON)
