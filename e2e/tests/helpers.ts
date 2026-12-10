import { test as base, expect, type APIRequestContext, type Page } from '@playwright/test'

export { expect }

export const API = 'http://localhost:3100/api/v1'
export const DOKU = 'http://localhost:3101'
export const ADMIN = { email: 'admin@mail.test', password: 'password123' }

const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
)

/** Two seconds of silence, so "play" has something real to play. */
function silentWav() {
  const data = Buffer.alloc(16_000, 128)
  const header = Buffer.alloc(44)
  header.write('RIFF', 0)
  header.writeUInt32LE(36 + data.length, 4)
  header.write('WAVEfmt ', 8)
  header.writeUInt32LE(16, 16)
  header.writeUInt16LE(1, 20)
  header.writeUInt16LE(1, 22)
  header.writeUInt32LE(8000, 24)
  header.writeUInt32LE(8000, 28)
  header.writeUInt16LE(1, 32)
  header.writeUInt16LE(8, 34)
  header.write('data', 36)
  header.writeUInt32LE(data.length, 40)
  return Buffer.concat([header, data])
}

export const WAV = silentWav()
export const PNG = PIXEL

export type Upload = { contentType: string; size: number }

const octet = () => Math.floor(Math.random() * 250) + 1

export const test = base.extend<{ uploads: Upload[]; pageErrors: string[] }>({
  // The API limits logins and RSVPs per address; every test gets its own.
  extraHTTPHeaders: async ({}, use) => {
    await use({ 'x-forwarded-for': `10.${octet()}.${octet()}.${octet()}` })
  },

  // Stands in for R2: accepts every PUT and serves a pixel or a silent song back.
  uploads: [
    async ({ context }, use) => {
      const uploads: Upload[] = []
      await context.route(/\.r2\.cloudflarestorage\.com\//, async (route) => {
        const request = route.request()
        uploads.push({
          contentType: request.headers()['content-type'] ?? '',
          size: request.postDataBuffer()?.length ?? 0,
        })
        await route.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*' } })
      })
      await context.route(/^https:\/\/media\.test\.local\//, async (route) => {
        const song = /\.(mp3|m4a|ogg)$/.test(new URL(route.request().url()).pathname)
        await route.fulfill({ body: song ? WAV : PIXEL, contentType: song ? 'audio/wav' : 'image/png' })
      })
      await use(uploads)
    },
    { auto: true },
  ],

  // An exception in the page fails the test even when the page still looks right.
  pageErrors: [
    async ({ context }, use) => {
      const errors: string[] = []
      context.on('weberror', (error) => errors.push(error.error().message))
      context.on('console', (message) => {
        if (message.text().startsWith('[Vue warn]')) errors.push(message.text())
      })
      await use(errors)
      expect(errors, 'errors in the page').toEqual([])
    },
    { auto: true },
  ],
})

export function unique(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`
}

export type Account = { token: string; email: string; password: string; name: string }

async function call(
  request: APIRequestContext,
  method: 'get' | 'post' | 'put' | 'patch' | 'delete',
  path: string,
  token?: string,
  data?: unknown,
) {
  const res = await request[method](`${API}${path}`, {
    data,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  expect(res.ok(), `${method} ${path}: ${res.status()} ${await res.text()}`).toBe(true)
  return (await res.json()).data
}

export const api = call

export async function newAccount(request: APIRequestContext): Promise<Account> {
  const account = { name: 'Pemilik Uji', email: `${unique('u')}@mail.test`, password: 'password123' }
  const session = await call(request, 'post', '/auth/register', undefined, account)
  return { ...account, token: session.token }
}

export async function loginAdmin(request: APIRequestContext): Promise<string> {
  return (await call(request, 'post', '/auth/login', undefined, ADMIN)).token
}

/** Opens the app as this account without going through the login form. */
export async function actAs(page: Page, token: string) {
  await page.addInitScript((value) => {
    localStorage.setItem('undaang.token', value)
    localStorage.setItem('undaang.token_expires_at', String(Date.now() + 3_600_000))
  }, token)
}

export async function pay(
  request: APIRequestContext,
  token: string,
  invitationId: string,
  plan: 'basic' | 'premium',
) {
  const order = await call(request, 'post', '/orders', token, { invitation_id: invitationId, plan })
  const res = await request.post(order.payment_url, { form: { mode: 'notify' }, maxRedirects: 0 })
  expect(res.status()).toBe(303)
  return order
}

export async function newInvitation(
  request: APIRequestContext,
  token: string,
  options: { plan?: 'basic' | 'premium'; published?: boolean } = {},
) {
  const themes = await call(request, 'get', '/themes')
  const free = themes.find((theme: { tier: string }) => theme.tier === 'free')
  const created = await call(request, 'post', '/invitations', token, {
    slug: unique('uji'),
    theme_id: free.id,
    couple: {
      groom: { name: 'Raka Pratama', nickname: 'Raka' },
      bride: { name: 'Sinta Dewi', nickname: 'Sinta' },
    },
  })
  await call(request, 'put', `/invitations/${created.id}`, token, {
    events: [
      { type: 'resepsi', start_at: '2027-06-12T10:00:00+08:00', venue: 'Gedung Sasana Budaya' },
    ],
  })
  if (options.plan) await pay(request, token, created.id, options.plan)
  if (options.published) {
    await call(request, 'patch', `/invitations/${created.id}/publish`, token, { published: true })
  }
  return call(request, 'get', `/invitations/${created.id}`, token)
}

export async function addGuest(
  request: APIRequestContext,
  token: string,
  invitationId: string,
  guest: { name: string; phone?: string; group?: string; pax_quota?: number },
) {
  return call(request, 'post', `/invitations/${invitationId}/guests`, token, guest)
}

export async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow, `page wider than the screen at ${page.url()}`).toBeLessThanOrEqual(0)
}

/** Picks an option from a shadcn Select. */
export async function choose(page: Page, label: string, option: string) {
  await page.getByRole('combobox', { name: label }).click()
  await page.getByRole('option', { name: option, exact: true }).click()
}

export async function openTab(page: Page, name: string) {
  await page.getByRole('tab', { name }).click()
}
