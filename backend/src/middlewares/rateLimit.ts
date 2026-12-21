import { timingSafeEqual } from 'node:crypto'
import type { Context } from 'hono'
import { getConnInfo } from 'hono/bun'
import { rateLimiter } from 'hono-rate-limiter'
import { env } from '../config/env'
import type { AppEnv } from '../types'

function isFromProxy(c: Context) {
  const expected = Buffer.from(env().PROXY_SECRET ?? '')
  const given = Buffer.from(c.req.header('x-proxy-secret') ?? '')
  return expected.length > 0 && given.length === expected.length && timingSafeEqual(given, expected)
}

// The Pages proxy names the visitor in X-Client-IP, which counts only with the shared secret.
// Otherwise Cloudflare appends the real client address to X-Forwarded-For. Earlier entries come
// from the client and can be forged, so the last one is used.
export function clientIp(c: Context) {
  const visitor = isFromProxy(c) && c.req.header('x-client-ip')
  if (visitor) return visitor
  const forwarded = c.req.header('x-forwarded-for')?.split(',').at(-1)?.trim()
  if (forwarded) return forwarded
  try {
    return getConnInfo(c).remote.address ?? 'unknown'
  } catch {
    return 'unknown'
  }
}

export function limitByIp(options: { windowMs: number; limit: number }) {
  return rateLimiter<AppEnv>({
    windowMs: options.windowMs,
    limit: options.limit,
    standardHeaders: 'draft-6',
    keyGenerator: clientIp,
    message: {
      error: { code: 'TOO_MANY_REQUESTS', message: 'Too many requests, try again later' },
    },
  })
}
