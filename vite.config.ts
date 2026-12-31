import { execSync } from 'node:child_process'
import { readFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig, runnerImport, type Plugin } from 'vite'
import { SIM_ROOTS, simBuildId } from './src/coop/simBuild'

type Site = typeof import('./src/site/index.ts')

const SITE_ENTRY = '/src/site/index.ts'
const ASSET_ENTRY = 'site-assets.html'

/**
 * Static site pages (Pokédex, guide, changelog, legal) rendered from `src/site`.
 * Only the shared CSS/JS tags need bundling. All other URLs on these pages point
 * at public files. Keep the 404 and the Chinese game as separate entries. In dev
 * the same render runs per request (fresh after every edit). Also serves and
 * emits `sitemap.xml` from the route table.
 */
const sitePages = (): Plugin => {
  let site: Site | null = null
  let root = process.cwd()
  /** The Simplified Chinese game page (made from `zh-tw/index.html`) and the 404. */
  const specialPages = (of: Site) => [of.hansPlayPage(() => readFileSync(resolve(root, 'zh-tw/index.html'), 'utf8')), of.NOT_FOUND_PAGE]
  /** The build's documents by absolute file, looked up on every module Vite resolves. */
  let pages = new Map<string, { render: () => string }>()
  const pageFor = (id: string) => pages.get(id)
  return {
    name: 'site-pages',
    enforce: 'pre',
    async config(config, { command }) {
      if (command !== 'build') return
      root = resolve(config.root ?? process.cwd())
      // The pages render with the game's build constants.
      site = (await runnerImport<Site>(SITE_ENTRY, { configFile: false, root, define: config.define })).module
      const assets = site.SITE_ASSETS.__html
      const entries = [...specialPages(site), { file: ASSET_ENTRY, render: () => `<head>\n    ${assets}\n  </head>` }]
      pages = new Map(entries.map((p) => [resolve(root, p.file), p]))
      // Entry names from the output file: `zh-cn/index.html` → `zh-cn`, `404.html` → `404`.
      const name = (file: string) => file.replace(/(\/?index)?\.html$/, '').replace(/\//g, '-')
      return { build: { rolldownOptions: { input: Object.fromEntries(entries.map((p) => [name(p.file), p.file])) } } }
    },
    resolveId(id) {
      const file = resolve(root, id.replace(/^\//, ''))
      return pageFor(file) ? file : null
    },
    load(id) {
      return pageFor(id)?.render() ?? null
    },
    generateBundle: {
      // Wait for Vite's HTML plugin so we get its hashed URLs, preloads and script ordering.
      order: 'post',
      handler(_, bundle) {
        if (!site) return
        const entry = bundle[ASSET_ENTRY]
        const tags = entry?.type === 'asset' && /<head>([\s\S]*?)<\/head>/.exec(String(entry.source))?.[1]?.trim()
        if (!tags || !tags.includes('<script') || !tags.includes('<link')) throw new Error('Missing built site asset tags')
        delete bundle[ASSET_ENTRY]
        for (const page of site.SITE_PAGES) {
          const source = page.render().replace(site.SITE_ASSETS.__html, () => tags)
          if (/["']\/src\//.test(source)) throw new Error(`Unbundled asset in ${page.file}`)
          this.emitFile({ type: 'asset', fileName: page.file, source })
        }
        this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: site.sitemap() })
      },
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = (req.url ?? '/').split(/[?#]/)[0] ?? '/'
        // Scripts, styles and sprites need neither the site module nor a scan of all its routes.
        if (path !== '/sitemap.xml' && path !== '/404.html' && /\.[a-z0-9]+$/i.test(path)) return next()
        const dev = (await server.ssrLoadModule(SITE_ENTRY)) as Site
        if (path === '/sitemap.xml') {
          res.setHeader('Content-Type', 'application/xml')
          return res.end(dev.sitemap())
        }
        // Like the site's Worker (`worker/siteRules.ts`): /guia → /guia/
        const page = [...dev.SITE_PAGES, ...specialPages(dev)].find((p) => p.path === path || p.path === `${path}/`)
        if (!page) {
          if (!missing(path, req.headers.accept)) return next()
          // Like the site's Worker: a page that doesn't exist gets the 404 page, with its status.
          res.statusCode = 404
          res.setHeader('Content-Type', 'text/html')
          return res.end(await server.transformIndexHtml(path, dev.NOT_FOUND_PAGE.render(), req.originalUrl))
        }
        if (page.path !== path) {
          res.statusCode = 308
          res.setHeader('Location', page.path)
          return res.end()
        }
        res.setHeader('Content-Type', 'text/html')
        res.end(await server.transformIndexHtml(path, page.render(), req.originalUrl))
      })
    },
  }
}

/**
 * Whether a dev request is a page navigation the site's Worker would answer with the 404:
 * HTML, not Vite's own paths or a file (an extension), and no game page on disk.
 */
const missing = (path: string, accept: string | undefined) =>
  (accept ?? '').includes('text/html') &&
  !/^\/(@|src\/|node_modules\/|ingest|__)/.test(path) &&
  !/\.[a-z0-9]+$/i.test(path) &&
  !statSafe(resolve(import.meta.dirname, `.${path.endsWith('/') ? path : `${path}/`}index.html`))

const statSafe = (file: string) => {
  try {
    return statSync(file).isFile()
  } catch {
    return false
  }
}

/** The commit being built (GitHub Actions says which; locally, git), for `__GAME_VERSION__`. */
const gameVersion = () => {
  const sha = process.env.GITHUB_SHA
  if (sha) return sha.slice(0, 7)
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() || 'dev'
  } catch {
    return 'dev'
  }
}

/**
 * When the commit being built was made, in Unix seconds, for `__GAME_BUILT__`:
 * the build's place in line, which a commit id can't give. Main's commits come
 * in merge order, so a later deploy has a larger number. The build's own clock
 * without git.
 */
const gameBuilt = () => {
  try {
    const at = Number(execSync(`git log -1 --format=%ct ${process.env.GITHUB_SHA ?? 'HEAD'}`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim())
    if (Number.isSafeInteger(at) && at > 0) return at
  } catch {
    // No git: the build's clock below.
  }
  return Math.floor(Date.now() / 1000)
}

/** A repo file's text, or null when it isn't a file. */
const readRepoFile = (path: string) => {
  try {
    const file = resolve(import.meta.dirname, path)
    return statSync(file).isFile() ? readFileSync(file, 'utf8') : null
  } catch {
    return null
  }
}

/** A constant `export const NAME = <integer>` read from a source file (no module loading, the config stays light). */
const constantIn = (path: string, name: string) => Number(new RegExp(`export const ${name} = (\\d+)`).exec(readRepoFile(path) ?? '')?.[1] ?? NaN)

/**
 * The co-op build id (`__SIM_BUILD__`): a hash of the simulation's modules only
 * (`src/coop/simBuild.ts`), so the relay pins rooms to the simulation, not to
 * the app, and a deploy that doesn't touch the simulation never splits a room.
 */
export const simBuild = () =>
  simBuildId(SIM_ROOTS, readRepoFile, { rules: constantIn('src/game/replay.ts', 'RULES_VERSION'), protocol: constantIn('src/net/protocol.ts', 'PROTOCOL') }).id

const SIM_BUILD = simBuild()

/**
 * `/sim-build.json`: the co-op build id the site serves now (`{ build }`), so a
 * page refused by a room on another build can tell an older room from its own
 * page being behind (`coop/lobby.ts`, `buildAdvice`). Emitted by the build, served in dev.
 */
const simBuildFile = (): Plugin => {
  const body = JSON.stringify({ build: SIM_BUILD })
  return {
    name: 'sim-build-file',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'sim-build.json', source: body })
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if ((req.url ?? '').split('?')[0] !== '/sim-build.json') return next()
        res.setHeader('Content-Type', 'application/json')
        res.setHeader('Cache-Control', 'no-store')
        res.end(body)
      })
    },
  }
}

/**
 * The Ateliê's file access, in dev only (`/atelier/`, `src/atelier`): lists
 * and reads the skins' sources (`src/data/skins`), and on save writes one and
 * bakes its sheets (`scripts/skinBake.mjs`). The page itself is never built.
 */
const atelier = (): Plugin => ({
  name: 'atelier',
  apply: 'serve',
  configureServer(server) {
    const dir = resolve(import.meta.dirname, 'src/data/skins')
    const send = (res: import('node:http').ServerResponse, status: number, body: unknown) => {
      res.statusCode = status
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify(body))
    }
    server.middlewares.use('/__atelier', async (req, res) => {
      try {
        const path = (req.url ?? '/').split('?')[0] ?? '/'
        const { readdir, readFile, writeFile } = await import('node:fs/promises')
        if (req.method === 'GET' && path === '/skins') {
          const files = (await readdir(dir).catch(() => [])).filter((f) => f.endsWith('.json'))
          return send(res, 200, await Promise.all(files.map(async (f) => JSON.parse(await readFile(resolve(dir, f), 'utf8')) as unknown)))
        }
        const id = /^\/skin\/([A-Za-z0-9_-]+)$/.exec(path)?.[1]
        if (req.method === 'POST' && id) {
          const chunks: Buffer[] = []
          for await (const chunk of req) chunks.push(chunk as Buffer)
          const source = JSON.parse(Buffer.concat(chunks).toString('utf8')) as { id: string }
          if (source.id !== id) return send(res, 400, { error: 'id mismatch' })
          const bake = await import('./scripts/skinBake.mjs')
          await writeFile(resolve(dir, `${id}.json`), bake.formatSkin(source))
          const S = await server.ssrLoadModule('/src/skins/source.ts')
          return send(res, 200, { doubts: await bake.bakeSkin(S, source) })
        }
        send(res, 404, { error: 'not found' })
      } catch (error) {
        send(res, 500, { error: String(error) })
      }
    })
  },
})

// One page per language for the game (index.html, en/, es/, fr/ and zh-tw/index.html; zh-cn/ is made from zh-tw/ by `sitePages`, like the site pages).
export default defineConfig({
  plugins: [sitePages(), simBuildFile(), atelier()],
  // The co-op relay (`relay/`) is its own package with its own Workers test runner.
  test: { exclude: ['**/node_modules/**', '**/.git/**', 'relay/**'] },
  define: {
    __GAME_VERSION__: JSON.stringify(gameVersion()),
    __GAME_BUILT__: JSON.stringify(gameBuilt()),
    __SIM_BUILD__: JSON.stringify(SIM_BUILD),
  },
  // PostHog's proxy, as the site's Worker has it (`worker/worker.ts`), to try analytics locally (`ps:analytics` set to `on` in localStorage).
  server: { proxy: { '/ingest': { target: 'https://us.i.posthog.com', changeOrigin: true, rewrite: (path) => path.replace(/^\/ingest/, '') } } },
  build: {
    // Hidden source maps, for `scripts/sourcemaps.mjs` to upload to PostHog, only where it will.
    sourcemap: process.env.POSTHOG_CLI_API_KEY ? 'hidden' : false,
    rolldownOptions: {
      input: { main: 'index.html', en: 'en/index.html', es: 'es/index.html', fr: 'fr/index.html', zh: 'zh-tw/index.html' },
    },
  },
})
