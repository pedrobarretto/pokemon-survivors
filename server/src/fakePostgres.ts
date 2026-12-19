import { createServer, type Server, type Socket } from 'node:net'

/**
 * A stand-in for Postgres that speaks just enough of its wire protocol for a
 * test to log in and run `select 1`, with no database behind it: `answer`
 * answers every query with one row, `mute` logs in and never answers, and
 * `stop` stops listening (and drops whoever was connected), as a database
 * that went down. For tests that need a database misbehaving in ways a real
 * one won't on cue (`sidePing.test.ts`).
 */
export type FakePostgres = {
  port: number
  /** How the queries are met from now on. */
  set: (mode: 'answer' | 'mute') => void
  /** Connections open now, and every one ever opened (cancel requests included). */
  open: () => number
  opened: () => number
  stop: () => Promise<void>
  /** Listens again on the same port. */
  start: () => Promise<void>
}

const message = (type: string, body: Buffer) => {
  const head = Buffer.alloc(5)
  head.write(type, 0, 'latin1')
  head.writeInt32BE(body.length + 4, 1)
  return Buffer.concat([head, body])
}
const int16 = (n: number) => { const b = Buffer.alloc(2); b.writeInt16BE(n); return b }
const int32 = (n: number) => { const b = Buffer.alloc(4); b.writeInt32BE(n); return b }
const cstr = (s: string) => Buffer.from(`${s}\0`, 'utf8')

const ROW_DESCRIPTION = message('T', Buffer.concat([int16(1), cstr('?column?'), int32(0), int16(0), int32(23), int16(4), int32(-1), int16(0)]))
const DATA_ROW = message('D', Buffer.concat([int16(1), int32(1), Buffer.from('1')]))
const READY = message('Z', Buffer.from('I'))

export const fakePostgres = async (port = 0): Promise<FakePostgres> => {
  let mode: 'answer' | 'mute' = 'answer'
  const sockets = new Set<Socket>()
  let opened = 0
  let pid = 1000

  const serve = (socket: Socket) => {
    sockets.add(socket)
    opened++
    socket.on('close', () => sockets.delete(socket))
    socket.on('error', () => {})
    let buffer = Buffer.alloc(0)
    let started = false
    socket.on('data', (data) => {
      buffer = Buffer.concat([buffer, data])
      for (;;) {
        if (!started) {
          if (buffer.length < 8) return
          const length = buffer.readInt32BE(0)
          if (buffer.length < length) return
          const code = buffer.readInt32BE(4)
          buffer = buffer.subarray(length)
          if (code === 80877103) { socket.write('N'); continue } // SSLRequest: no
          if (code === 80877102) { socket.end(); return } // CancelRequest
          started = true
          socket.write(Buffer.concat([
            message('R', int32(0)),
            message('S', Buffer.concat([cstr('server_version'), cstr('17.0')])),
            message('S', Buffer.concat([cstr('client_encoding'), cstr('UTF8')])),
            message('K', Buffer.concat([int32(pid++), int32(42)])),
            READY,
          ]))
          continue
        }
        if (buffer.length < 5) return
        const type = String.fromCharCode(buffer[0]!)
        const length = buffer.readInt32BE(1)
        if (buffer.length < length + 1) return
        const body = buffer.subarray(5, length + 1)
        buffer = buffer.subarray(length + 1)
        if (type === 'X') { socket.end(); return }
        if (mode === 'mute') continue
        if (type === 'P') socket.write(message('1', Buffer.alloc(0)))
        else if (type === 'B') socket.write(message('2', Buffer.alloc(0)))
        else if (type === 'D') socket.write(body[0] === 0x53 ? Buffer.concat([message('t', int16(0)), ROW_DESCRIPTION]) : ROW_DESCRIPTION)
        else if (type === 'E') socket.write(Buffer.concat([DATA_ROW, message('C', cstr('SELECT 1'))]))
        else if (type === 'C') socket.write(message('3', Buffer.alloc(0)))
        else if (type === 'S') socket.write(READY)
        else if (type === 'Q') socket.write(Buffer.concat([ROW_DESCRIPTION, DATA_ROW, message('C', cstr('SELECT 1')), READY]))
      }
    })
  }

  let server: Server
  const listen = (on: number) =>
    new Promise<number>((resolve, reject) => {
      server = createServer(serve)
      server.once('error', reject)
      server.listen(on, '127.0.0.1', () => {
        const address = server.address()
        resolve(typeof address === 'object' && address ? address.port : on)
      })
    })

  const bound = await listen(port)
  return {
    port: bound,
    set: (next) => { mode = next },
    open: () => sockets.size,
    opened: () => opened,
    stop: () =>
      new Promise<void>((resolve) => {
        for (const socket of sockets) socket.destroy()
        server.close(() => resolve())
      }),
    start: async () => { await listen(bound) },
  }
}
