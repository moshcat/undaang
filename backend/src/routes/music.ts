import { createRoute, z } from '@hono/zod-openapi'
import { createRouter } from '../lib/router'
import { requireAuth } from '../middlewares/auth'
import { limitByIp } from '../middlewares/rateLimit'
import { dataOf, errors, json } from '../schemas/common'
import { searchSongs } from '../services/music'

const songSchema = z
  .object({
    id: z.string().openapi({ description: 'YouTube video id' }),
    title: z.string(),
    channel: z.string(),
    duration: z.number().nullable().openapi({ description: 'Seconds' }),
  })
  .openapi('Song')

const search = createRoute({
  method: 'get',
  path: '/search',
  tags: ['Music'],
  summary: 'Search songs on YouTube',
  description: 'Needs yt-dlp on the server. Returns the result list only; nothing is downloaded.',
  security: [{ bearerAuth: [] }],
  middleware: [requireAuth, limitByIp({ windowMs: 5 * 60 * 1000, limit: 30 })] as const,
  request: { query: z.object({ q: z.string().trim().min(2).max(100) }) },
  responses: {
    200: json(dataOf(z.array(songSchema)), 'Songs, best match first'),
    400: errors[400],
    401: errors[401],
    429: errors[429],
    502: { description: 'YouTube did not answer' },
    503: { description: 'yt-dlp is not installed' },
  },
})

export function musicRoutes() {
  return createRouter().openapi(search, async (c) => {
    const { q } = c.req.valid('query')
    return c.json({ data: await searchSongs(q) }, 200)
  })
}
