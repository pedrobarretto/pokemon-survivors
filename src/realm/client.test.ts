import { afterEach, describe, expect, it, vi } from 'vitest'
import { createRealmClient, parseRealmMessage } from './client'
import { LOCAL_REALM_URL, startLocalRealm } from './localRealm'
import type { RealmServerMessage } from '../net/realm'

afterEach(() => vi.useRealTimers())

describe('parseRealmMessage', () => {
  it('drops anything malformed', () => {
    expect(parseRealmMessage('{"t":"said","id":1,"line":"<script>"}')).toBeNull()
    expect(parseRealmMessage('{"t":"moves","rows":[[1,2,3,9,1]]}')).toEqual({ t: 'moves', rows: [] })
    expect(parseRealmMessage('nope')).toBeNull()
  })

  it('reads who earned stamps and which errands finished, dropping what is not a string', () => {
    expect(parseRealmMessage('{"t":"stamped","id":3,"stamps":["wetFeet",7]}')).toEqual({ t: 'stamped', id: 3, stamps: ['wetFeet'] })
    expect(parseRealmMessage('{"t":"errands","done":["say:3"]}')).toEqual({ t: 'errands', done: ['say:3'] })
    expect(parseRealmMessage('{"t":"stamped","stamps":[]}')).toBeNull()
  })
})

describe('forms on the wire (WAV-13)', () => {
  const avatar = { id: 2, handle: 'ash', partner: 'charmander', shiny: false, look: {}, x: 1, y: 2, facing: 0, moving: false }

  it('reads a trainer’s form, and none from a relay before forms or a malformed one', () => {
    const welcome = (a: object, extra: object = {}) => parseRealmMessage(JSON.stringify({ t: 'welcome', you: 2, room: 'plaza', avatars: [a], ...extra }))
    expect(welcome({ ...avatar, form: 6 })).toMatchObject({ avatars: [{ form: 6 }] })
    expect(welcome(avatar)).toMatchObject({ avatars: [{ form: null }] })
    expect(welcome({ ...avatar, form: 'charizard' })).toMatchObject({ avatars: [{ form: null }] })
    expect(welcome({ ...avatar, form: 6.5 })).toMatchObject({ avatars: [{ form: null }] })
  })

  it('reads the forms a welcome lists, and none from a relay that can’t change them', () => {
    const welcome = (forms: unknown) => parseRealmMessage(JSON.stringify({ t: 'welcome', you: 2, room: 'plaza', avatars: [avatar], forms }))
    expect(welcome([4, 5, 6])).toMatchObject({ forms: [4, 5, 6] })
    expect(welcome(undefined)).not.toHaveProperty('forms')
    expect(welcome([4, 'x'])).not.toHaveProperty('forms')
  })

  it('reads a form change, and drops a malformed one', () => {
    expect(parseRealmMessage('{"t":"formed","id":3,"form":6}')).toEqual({ t: 'formed', id: 3, form: 6 })
    expect(parseRealmMessage('{"t":"formed","id":3,"form":null}')).toEqual({ t: 'formed', id: 3, form: null })
    expect(parseRealmMessage('{"t":"formed","id":3,"form":"6"}')).toBeNull()
    expect(parseRealmMessage('{"t":"formed","form":6}')).toBeNull()
  })
})

describe('createRealmClient', () => {
  it('is seated by the in-page realm and hears its room', async () => {
    vi.useFakeTimers()
    const realm = startLocalRealm({ city: 'pallet', bots: 2, random: () => 0.5 })
    const client = createRealmClient({ url: LOCAL_REALM_URL, socket: realm.socket, token: async () => 'me', now: () => Date.now() })
    const seen: string[] = []
    client.onMessage((m) => seen.push(m.t))
    client.join('pallet', 'plaza')
    await vi.advanceTimersByTimeAsync(500)
    expect(client.status().kind).toBe('open')
    expect(seen[0]).toBe('welcome')
    realm.dispose()
  })

  it('says hello in the save’s form and walks in it, once the identity lists it', async () => {
    vi.useFakeTimers()
    const realm = startLocalRealm({ city: 'pallet', bots: 0, random: () => 0.5, me: { handle: 'me', partner: 'charmander', forms: [4, 5, 6] } })
    const client = createRealmClient({ url: LOCAL_REALM_URL, socket: realm.socket, token: async () => 'me', now: () => Date.now(), form: () => 6 })
    const msgs: RealmServerMessage[] = []
    client.onMessage((m) => msgs.push(m))
    client.join('pallet', 'plaza')
    await vi.advanceTimersByTimeAsync(500)
    const welcome = msgs.find((m) => m.t === 'welcome')
    expect(welcome?.t === 'welcome' && welcome.forms).toEqual([4, 5, 6])
    expect(welcome?.t === 'welcome' && welcome.avatars.find((a) => a.id === welcome.you)?.form).toBe(6)
    client.send({ t: 'form', form: 5 })
    await vi.advanceTimersByTimeAsync(100)
    expect(msgs.filter((m) => m.t === 'formed').map((m) => m.t === 'formed' && m.form)).toEqual([5])
    realm.dispose()
  })
})
