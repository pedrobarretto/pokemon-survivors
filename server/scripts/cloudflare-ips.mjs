// Refreshes Cloudflare's ranges in server/src/clientIp.ts (`npm run cloudflare-ips --prefix server`).
//
// Fetches https://www.cloudflare.com/ips-v4 and /ips-v6 and rewrites the block between the
// `// cloudflare-ips:start` and `// cloudflare-ips:end` markers, and the copy date above it.
// `--check` only compares and exits 1 when the lists changed. The API never fetches them itself.
import { readFileSync, writeFileSync } from 'node:fs'
import { isIP } from 'node:net'
import { fileURLToPath } from 'node:url'

const file = fileURLToPath(new URL('../src/clientIp.ts', import.meta.url))
const check = process.argv.includes('--check')

const fetchList = async (family) => {
  const url = `https://www.cloudflare.com/ips-v${family}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${url}: ${res.status}`)
  const ranges = (await res.text()).split(/\s+/).filter(Boolean)
  for (const range of ranges) {
    const [net, bits] = range.split('/')
    if (isIP(net) !== family || !/^\d{1,3}$/.test(bits ?? '')) throw new Error(`${url}: not a v${family} range: ${range}`)
  }
  if (ranges.length === 0) throw new Error(`${url}: empty`)
  return ranges
}

const [v4, v6] = await Promise.all([fetchList(4), fetchList(6)])
const list = (name, ranges) => `export const ${name} = [\n${ranges.map((r) => `  '${r}',`).join('\n')}\n] as const`
const block = `// cloudflare-ips:start\n${list('CLOUDFLARE_IPV4', v4)}\n\n${list('CLOUDFLARE_IPV6', v6)}\n// cloudflare-ips:end`

const source = readFileSync(file, 'utf8')
const markers = /\/\/ cloudflare-ips:start[\s\S]*?\/\/ cloudflare-ips:end/
if (!markers.test(source)) throw new Error(`${file}: markers not found`)
const changed = source.match(markers)[0] !== block

if (check) {
  console.log(changed ? 'Cloudflare ranges changed: run without --check to update.' : 'Cloudflare ranges up to date.')
  process.exit(changed ? 1 : 0)
}
if (!changed) {
  console.log('Cloudflare ranges up to date.')
} else {
  const today = new Date().toISOString().slice(0, 10)
  writeFileSync(file, source.replace(markers, block).replace(/Copied on \d{4}-\d{2}-\d{2}/, `Copied on ${today}`))
  console.log(`Updated ${file}: ${v4.length} IPv4 and ${v6.length} IPv6 ranges.`)
}
