import { describe, expect, it } from 'vitest'
import { clientIp, isCloudflare, requestCountry, requestIp } from './clientIp'

const headers = (h: Record<string, string>) => (name: string) =>
  Object.entries(h).find(([k]) => k.toLowerCase() === name.toLowerCase())?.[1]

describe('isCloudflare', () => {
  it('knows Cloudflare ranges, IPv4, IPv6 and IPv4-mapped, and nothing else', () => {
    expect(isCloudflare('162.158.1.2')).toBe(true)
    expect(isCloudflare('173.245.63.255')).toBe(true)
    expect(isCloudflare('173.245.64.0')).toBe(false)
    expect(isCloudflare('2606:4700:10::6814:1')).toBe(true)
    expect(isCloudflare('2a06:98c7:ffff::1')).toBe(true)
    expect(isCloudflare('2a06:98c8::1')).toBe(false)
    expect(isCloudflare('::ffff:104.16.0.1')).toBe(true)
    expect(isCloudflare('203.0.113.9')).toBe(false)
    expect(isCloudflare('unknown')).toBe(false)
  })
})

describe('clientIp', () => {
  it('without the proxy: the address Traefik saw, X-Real-IP first, else the last X-Forwarded-For', () => {
    expect(clientIp('203.0.113.9', '198.51.100.1, 203.0.113.9')).toBe('203.0.113.9')
    expect(clientIp(undefined, '198.51.100.1, 203.0.113.9 ')).toBe('203.0.113.9')
    expect(clientIp(undefined, undefined)).toBe('unknown')
  })

  it('through Cloudflare: the player in CF-Connecting-IP, IPv4 and IPv6', () => {
    expect(clientIp('162.158.1.2', '162.158.1.2', '203.0.113.9')).toBe('203.0.113.9')
    expect(clientIp('2606:4700:10::1', undefined, '2001:db8::42')).toBe('2001:db8::42')
    expect(clientIp(undefined, '203.0.113.7, 172.64.0.9', ' 2001:db8::43 ')).toBe('2001:db8::43')
    // Two players behind the same Cloudflare server keep their own limits.
    expect(clientIp('162.158.1.2', undefined, '198.51.100.1')).not.toBe(clientIp('162.158.1.2', undefined, '198.51.100.2'))
  })

  it('ignores a forged CF-Connecting-IP from anyone but Cloudflare, IPv4 and IPv6', () => {
    expect(clientIp('203.0.113.9', undefined, '198.51.100.1')).toBe('203.0.113.9')
    expect(clientIp('2001:db8::1', undefined, '2001:db8::99')).toBe('2001:db8::1')
    expect(clientIp(undefined, '162.158.1.2, 203.0.113.9', '198.51.100.1')).toBe('203.0.113.9')
    expect(clientIp(undefined, undefined, '198.51.100.1')).toBe('unknown')
  })

  it('keeps the arrival address when Cloudflare sends no usable CF-Connecting-IP', () => {
    expect(clientIp('162.158.1.2', undefined, undefined)).toBe('162.158.1.2')
    expect(clientIp('162.158.1.2', undefined, '')).toBe('162.158.1.2')
    expect(clientIp('162.158.1.2', undefined, 'not an ip')).toBe('162.158.1.2')
  })
})

describe('requestIp', () => {
  it('reads the three headers', () => {
    expect(requestIp(headers({ 'x-real-ip': '104.16.0.1', 'cf-connecting-ip': '2001:db8::7' }))).toBe('2001:db8::7')
    expect(requestIp(headers({ 'x-real-ip': '198.51.100.3', 'cf-connecting-ip': '2001:db8::7' }))).toBe('198.51.100.3')
  })
})

describe('requestCountry', () => {
  it("believes Cloudflare's country, and only Cloudflare's", () => {
    expect(requestCountry(headers({ 'x-real-ip': '104.16.0.1', 'cf-ipcountry': 'BR' }))).toBe('BR')
    expect(requestCountry(headers({ 'x-forwarded-for': '203.0.113.7, 172.64.0.9', 'cf-ipcountry': 'pt' }))).toBe('PT')
    expect(requestCountry(headers({ 'x-real-ip': '198.51.100.3', 'cf-ipcountry': 'PT' }))).toBeNull()
  })

  it("doesn't know where an unknown address, Tor or a request without it comes from", () => {
    for (const country of ['XX', 'T1', '', 'Brazil']) expect(requestCountry(headers({ 'x-real-ip': '104.16.0.1', 'cf-ipcountry': country }))).toBeNull()
    expect(requestCountry(headers({ 'x-real-ip': '104.16.0.1' }))).toBeNull()
  })
})
