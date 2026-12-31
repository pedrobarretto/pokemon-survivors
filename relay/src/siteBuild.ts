import { isRecord, log } from './shell'

/**
 * The site's build (`SIM_BUILD_URL`) is trusted this long, or only `recheck`
 * long against a ticket on another build (a deploy may have just landed).
 */
const SITE_BUILD_MS = { trust: 60_000, recheck: 5_000 } as const

/**
 * The build the site serves now (`/sim-build.json` at `url`), for the queues
 * to refuse any other: `ask` reads it at most once a minute, or after 5 s when
 * `against` isn't it, and `known` is the last answer. Null without the var or
 * before a first answer, and then every build is taken; a failed read keeps
 * the last answer. Only the site knows which build is newest: the order builds
 * reach a queue says nothing (a tab left open since yesterday can be the first
 * to queue after a restart).
 */
export const siteBuildReader = (url: string | undefined) => {
  let site: { build: string | null; at: number } = { build: null, at: 0 }
  let asking: Promise<string | null> | null = null
  const ask = (against?: string): Promise<string | null> => {
    if (!url) return Promise.resolve(null)
    const age = Date.now() - site.at
    if (age < SITE_BUILD_MS.trust && (against === undefined || against === site.build || age < SITE_BUILD_MS.recheck)) return Promise.resolve(site.build)
    asking ??= fetch(url, { cache: 'no-store' })
      .then(async (res) => {
        const raw: unknown = res.ok ? await res.json() : null
        return isRecord(raw) && typeof raw.build === 'string' && raw.build !== '' ? raw.build : null
      })
      .catch(() => null)
      .then((build) => {
        if (build === null) log({ ev: 'queue.siteBuildFailed' })
        site = { build: build ?? site.build, at: Date.now() }
        asking = null
        return site.build
      })
    return asking
  }
  return { ask, known: () => site.build }
}
