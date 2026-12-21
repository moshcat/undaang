import { afterEach, describe, expect, it, spyOn } from 'bun:test'
import { createApp } from '../src/app'
import { client } from './helpers'

const api = client(createApp())
const key = `invitations/${'a'.repeat(24)}/music/${crypto.randomUUID()}.mp3`

let fetchSpy: ReturnType<typeof spyOn> | undefined
let sent: { url: string; headers: Headers } | undefined

function answer(body: BodyInit | null, init: ResponseInit) {
  fetchSpy = spyOn(globalThis, 'fetch').mockImplementation((async (
    url: string,
    options: RequestInit,
  ) => {
    sent = { url, headers: new Headers(options.headers) }
    return new Response(body, init)
  }) as typeof fetch)
}

afterEach(() => {
  fetchSpy?.mockRestore()
  sent = undefined
})

describe('GET /api/v1/media', () => {
  it('streams a byte range without login', async () => {
    answer('abc', {
      status: 206,
      headers: { 'content-type': 'audio/mpeg', 'content-range': 'bytes 0-2/10', 'x-amz-id': 'x' },
    })
    const res = await api.get(`/api/v1/media/${key}`, { headers: { range: 'bytes=0-2' } })
    expect(res.status).toBe(206)
    expect(res.text).toBe('abc')
    expect(res.headers.get('content-type')).toBe('audio/mpeg')
    expect(res.headers.get('content-range')).toBe('bytes 0-2/10')
    expect(res.headers.get('x-amz-id')).toBeNull()
    expect(sent!.url).toContain(key)
    expect(sent!.headers.get('range')).toBe('bytes=0-2')
  })

  it('answers 404 for a missing file and 502 when storage refuses', async () => {
    answer('', { status: 404 })
    expect((await api.get(`/api/v1/media/${key}`)).status).toBe(404)
    fetchSpy!.mockRestore()
    answer('', { status: 403 })
    expect((await api.get(`/api/v1/media/${key}`)).status).toBe(502)
  })

  it('only serves files of invitations', async () => {
    answer('rahasia', { status: 200 })
    for (const path of ['lain/berkas.txt', `invitations/${'a'.repeat(24)}/music/..%2f..%2fx.mp3`]) {
      const res = await api.get(`/api/v1/media/${path}`)
      expect([400, 404]).toContain(res.status)
    }
    expect(sent).toBeUndefined()
  })
})
