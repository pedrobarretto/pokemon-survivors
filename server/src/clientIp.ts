import { BlockList, isIP } from 'node:net'

/**
 * Cloudflare's published ranges, the only peers whose `CF-Connecting-IP` we
 * believe. Copied on 2026-11-30 from https://www.cloudflare.com/ips-v4 and
 * https://www.cloudflare.com/ips-v6 (also https://www.cloudflare.com/ips/).
 * Never fetched at runtime: `node server/scripts/cloudflare-ips.mjs` rewrites
 * the block between the markers from those URLs (`--check` only compares).
 */
// cloudflare-ips:start
export const CLOUDFLARE_IPV4 = [
  '173.245.48.0/20',
  '103.21.244.0/22',
  '103.22.200.0/22',
  '103.31.4.0/22',
  '141.101.64.0/18',
  '108.162.192.0/18',
  '190.93.240.0/20',
  '188.114.96.0/20',
  '197.234.240.0/22',
  '198.41.128.0/17',
  '162.158.0.0/15',
  '104.16.0.0/13',
  '104.24.0.0/14',
  '172.64.0.0/13',
  '131.0.72.0/22',
] as const

export const CLOUDFLARE_IPV6 = [
  '2400:cb00::/32',
  '2606:4700::/32',
  '2803:f800::/32',
  '2405:b500::/32',
  '2405:8100::/32',
  '2a06:98c0::/29',
  '2c0f:f248::/32',
] as const
// cloudflare-ips:end

const cloudflare = new BlockList()
for (const [ranges, family] of [[CLOUDFLARE_IPV4, 'ipv4'], [CLOUDFLARE_IPV6, 'ipv6']] as const) {
  for (const range of ranges) {
    const [net = '', bits] = range.split('/')
    cloudflare.addSubnet(net, Number(bits), family)
  }
}

/** Whether an address is one of Cloudflare's (an IPv4-mapped IPv6 one counts as its IPv4). */
export const isCloudflare = (ip: string) => {
  const family = isIP(ip)
  return family !== 0 && cloudflare.check(ip, family === 4 ? 'ipv4' : 'ipv6')
}

/** The address that reached the proxy (`clientIp`). */
const arrivedFrom = (realIp: string | undefined, forwarded: string | undefined) => realIp?.trim() || forwarded?.split(',').at(-1)?.trim() || 'unknown'

/**
 * Who's asking, for a rate limit (friend search, donation checkouts, bug
 * reports).
 *
 * First the address that reached the proxy (Traefik, Dokploy's, the only way
 * in): the API's own socket is Traefik's, so it's the hop before it. Traefik
 * (no `forwardedHeaders.trustedIPs` on Dokploy's entry points) drops any
 * `X-Real-IP` and `X-Forwarded-*` a client sends, sets `X-Real-IP` to the
 * peer of its TCP connection and appends that peer to `X-Forwarded-For`, so
 * a client can't pick its own by sending either; `X-Real-IP` first, the last
 * of `X-Forwarded-For` if it's missing.
 *
 * Then, only when that address is Cloudflare's (the `api` record proxied),
 * the player's own, which Cloudflare puts in `CF-Connecting-IP` (overwriting
 * any the client sent). From any other peer that header is the client's word
 * and is ignored, so a forged one changes nothing: the arrival address stays.
 */
export const clientIp = (realIp: string | undefined, forwarded: string | undefined, cfConnectingIp?: string) => {
  const arrived = arrivedFrom(realIp, forwarded)
  const player = cfConnectingIp?.trim()
  return player && isIP(player) !== 0 && isCloudflare(arrived) ? player : arrived
}

/**
 * The country a request comes from, two letters (`BR`), by Cloudflare's
 * `CF-IPCountry`, believed only from Cloudflare itself as `clientIp` does
 * with the address; null when it doesn't say (its `XX` for unknown and `T1`
 * for Tor too), or the request didn't come through it.
 */
export const requestCountry = (header: (name: string) => string | undefined) => {
  if (!isCloudflare(arrivedFrom(header('X-Real-IP'), header('X-Forwarded-For')))) return null
  const country = header('CF-IPCountry')?.trim().toUpperCase() ?? ''
  return /^[A-Z]{2}$/.test(country) && country !== 'XX' ? country : null
}

/** `clientIp` from a request's headers. */
export const requestIp = (header: (name: string) => string | undefined) =>
  clientIp(header('X-Real-IP'), header('X-Forwarded-For'), header('CF-Connecting-IP'))
