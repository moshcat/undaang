import { createRoute, z } from '@hono/zod-openapi'
import { badGateway, notFound } from '../lib/errors'
import { createRouter } from '../lib/router'
import { errors, objectId } from '../schemas/common'
import { presignGet } from '../services/r2'

const PASSED_HEADERS = ['content-type', 'content-length', 'content-range', 'etag']

const read = createRoute({
  method: 'get',
  path: '/invitations/{id}/{kind}/{file}',
  tags: ['Uploads'],
  summary: 'Uploaded photo or song',
  description:
    'Streams the file from R2. Some Indonesian networks block the public r2.dev domain, so guests read media through the API instead.',
  request: {
    params: z.object({
      id: objectId,
      kind: z.enum(['gallery', 'couple', 'qris', 'music']),
      file: z.string().regex(/^[0-9a-f-]{36}\.[a-z0-9]{2,4}$/),
    }),
  },
  responses: {
    200: { description: 'The file' },
    206: { description: 'The requested byte range' },
    304: { description: 'Not modified' },
    404: errors[404],
    416: { description: 'Byte range out of bounds' },
    502: errors[502],
    503: errors[503],
  },
})

export function mediaRoutes() {
  return createRouter().openapi(read, async (c) => {
    const { id, kind, file } = c.req.valid('param')
    const url = await presignGet(`invitations/${id}/${kind}/${file}`)

    const request = new Headers({ 'Accept-Encoding': 'identity' })
    // Audio players ask for byte ranges; without them Safari refuses to play.
    for (const name of ['range', 'if-none-match']) {
      const value = c.req.header(name)
      if (value) request.set(name, value)
    }

    let res: Response
    try {
      res = await fetch(url, { headers: request, signal: c.req.raw.signal })
    } catch (err) {
      console.error('R2 read failed', err)
      throw badGateway('Could not reach media storage')
    }
    if (res.status === 404) throw notFound('File not found')
    if (![200, 206, 304, 416].includes(res.status)) {
      console.error('R2 read rejected', res.status)
      throw badGateway('Media storage did not return the file')
    }

    const headers = new Headers({
      'Accept-Ranges': 'bytes',
      // Every upload gets a new name, so a file never changes.
      'Cache-Control': 'public, max-age=31536000, immutable',
    })
    for (const name of PASSED_HEADERS) {
      const value = res.headers.get(name)
      if (value) headers.set(name, value)
    }
    if (res.status === 416) headers.delete('Cache-Control')
    return new Response(res.status === 416 ? null : res.body, { status: res.status, headers })
  })
}
