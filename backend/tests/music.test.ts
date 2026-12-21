import { afterEach, beforeEach, describe, expect, it, spyOn } from 'bun:test'
import { createApp } from '../src/app'
import { clearSongCache } from '../src/services/music'
import { client, createUser, resetDb } from './helpers'

const api = client(createApp())
const url = '/api/v1/music/search'

let spawnSpy: ReturnType<typeof spyOn> | undefined

function ytDlp(output: string, exitCode = 0) {
  spawnSpy = spyOn(Bun, 'spawn').mockImplementation((() => ({
    stdout: new Response(output).body,
    exited: Promise.resolve(exitCode),
  })) as any)
}

beforeEach(async () => {
  await resetDb()
  clearSongCache()
})
afterEach(() => spawnSpy?.mockRestore())

describe('GET /music/search', () => {
  it('lists songs, skips live streams and remembers the answer', async () => {
    const { token } = await createUser()
    ytDlp(
      JSON.stringify({
        entries: [
          { id: 'abcdefghijk', title: 'Lagu', channel: 'Kanal', duration: 264 },
          { id: 'lmnopqrstuv', title: 'Siaran', live_status: 'is_live' },
          { id: 'bukan-id', title: 'Playlist' },
        ],
      }),
    )
    const res = await api.get(`${url}?q=--exec%20rm`, { token })
    expect(res.status).toBe(200)
    expect(res.json.data).toEqual([
      { id: 'abcdefghijk', title: 'Lagu', channel: 'Kanal', duration: 264 },
    ])
    // One argument, behind the search prefix: never an option and never a shell command.
    expect(spawnSpy!.mock.calls[0]![0].at(-1)).toBe('ytsearch8:--exec rm')
    expect(spawnSpy!.mock.calls[0]![1].env.JWT_SECRET).toBeUndefined()

    await api.get(`${url}?q=--EXEC%20rm`, { token })
    expect(spawnSpy).toHaveBeenCalledTimes(1)
  })

  it('needs a login and a query', async () => {
    const { token } = await createUser()
    expect((await api.get(`${url}?q=lagu`)).status).toBe(401)
    expect((await api.get(`${url}?q=a`, { token })).status).toBe(400)
  })

  it('answers 502 when yt-dlp fails and 503 when it is missing', async () => {
    const { token } = await createUser()
    ytDlp('', 1)
    expect((await api.get(`${url}?q=lagu`, { token })).status).toBe(502)
    spawnSpy!.mockRestore()
    spawnSpy = spyOn(Bun, 'spawn').mockImplementation((() => {
      throw new Error('ENOENT')
    }) as any)
    expect((await api.get(`${url}?q=lagu`, { token })).status).toBe(503)
  })
})
