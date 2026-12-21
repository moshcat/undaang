import { afterEach, beforeEach, describe, expect, it } from 'bun:test'
import { Hono } from 'hono'
import { resetEnv } from '../src/config/env'
import { clientIp } from '../src/middlewares/rateLimit'

const SECRET = 'rahasia-proxy-untuk-tes-yang-cukup-panjang'
const app = new Hono().get('/', (c) => c.text(clientIp(c)))
const ip = async (headers: Record<string, string>) =>
  (
    await app.request('/', { headers: { 'X-Forwarded-For': '1.1.1.1, 9.9.9.9', ...headers } })
  ).text()

describe('client address behind the Pages proxy', () => {
  beforeEach(() => {
    process.env.PROXY_SECRET = SECRET
    resetEnv()
  })
  afterEach(() => {
    delete process.env.PROXY_SECRET
    resetEnv()
  })

  it('tells two visitors apart when the secret is right', async () => {
    expect(await ip({ 'X-Proxy-Secret': SECRET, 'X-Client-IP': '10.0.0.1' })).toBe('10.0.0.1')
    expect(await ip({ 'X-Proxy-Secret': SECRET, 'X-Client-IP': '10.0.0.2' })).toBe('10.0.0.2')
  })

  it('ignores the header without the right secret', async () => {
    expect(await ip({ 'X-Client-IP': '10.0.0.1' })).toBe('9.9.9.9')
    expect(await ip({ 'X-Proxy-Secret': 'salah', 'X-Client-IP': '10.0.0.1' })).toBe('9.9.9.9')
  })

  it('ignores the header when no secret is configured', async () => {
    delete process.env.PROXY_SECRET
    resetEnv()
    expect(await ip({ 'X-Proxy-Secret': '', 'X-Client-IP': '10.0.0.1' })).toBe('9.9.9.9')
  })
})
