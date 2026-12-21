/**
 * Backend for the Playwright suite in `e2e/`: the real API on an in-memory MongoDB, next to a
 * stand-in for DOKU. Run from `backend/` with `bun tests/e2e/server.ts`.
 */
import { MongoMemoryReplSet } from 'mongodb-memory-server'

const API_PORT = 3100
const DOKU_PORT = 3101
const DOKU_URL = `http://localhost:${DOKU_PORT}`
const CLIENT_ID = 'BRN-E2E-0001'
const SECRET_KEY = 'SK-e2e-secret'

const replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } })
const mongoUri = replSet.getUri('undaang-e2e')

// Without this every run leaves its database behind, some 200 MB in /tmp.
for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.once(signal, async () => {
    await replSet.stop({ doCleanup: true, force: true })
    process.exit(0)
  })
}

// Bun loads backend/.env on its own, so every variable the app reads is overridden here.
Object.assign(process.env, {
  NODE_ENV: 'test',
  PORT: String(API_PORT),
  MONGODB_URI: mongoUri,
  JWT_SECRET: 'e2e-secret-that-is-at-least-32-characters-long',
  CORS_ORIGIN: 'http://localhost:5273',
  APP_BASE_URL: 'http://localhost:5273',
  R2_ACCOUNT_ID: 'e2e-account',
  R2_ACCESS_KEY_ID: 'e2e-key',
  R2_SECRET_ACCESS_KEY: 'e2e-secret',
  R2_BUCKET: 'undaang-e2e',
  R2_PUBLIC_URL: 'https://media.test.local',
  DOKU_CLIENT_ID: CLIENT_ID,
  DOKU_SECRET_KEY: SECRET_KEY,
  DOKU_BASE_URL: DOKU_URL,
  SEED_ADMIN_EMAIL: '',
  SEED_ADMIN_PASSWORD: '',
})

const { env } = await import('../../src/config/env')
if (new URL(env().MONGODB_URI.split(',')[0]!).hostname !== '127.0.0.1') {
  throw new Error('The E2E server only runs against the in-memory database')
}

const { connectDb } = await import('../../src/config/db')
await connectDb(env().MONGODB_URI)
const { createApp } = await import('../../src/app')
const { InvitationModel } = await import('../../src/models')
const { signature } = await import('../../src/services/doku')
const { seedDatabase } = await import('../../scripts/seed')
await seedDatabase({ email: 'admin@mail.test', password: 'password123' })

type Checkout = { amount: number; callbackUrl: string; paid: boolean }
const checkouts = new Map<string, Checkout>()

function result(invoice: string, checkout: Checkout) {
  return {
    order: { invoice_number: invoice, amount: checkout.amount },
    transaction: {
      status: checkout.paid ? 'SUCCESS' : 'PENDING',
      date: new Date().toISOString(),
    },
    channel: { id: 'VIRTUAL_ACCOUNT_BCA' },
  }
}

async function notify(invoice: string, checkout: Checkout) {
  const body = JSON.stringify(result(invoice, checkout))
  const target = '/api/v1/payments/doku/notify'
  const parts = {
    clientId: CLIENT_ID,
    requestId: crypto.randomUUID(),
    timestamp: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
  }
  return fetch(`http://localhost:${API_PORT}${target}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Client-Id': parts.clientId,
      'Request-Id': parts.requestId,
      'Request-Timestamp': parts.timestamp,
      Signature: signature({ ...parts, target, body }, SECRET_KEY),
    },
    body,
  })
}

async function doku(req: Request): Promise<Response> {
  const url = new URL(req.url)
  const [, section, id] = url.pathname.split('/')

  if (url.pathname === '/checkout/v1/payment' && req.method === 'POST') {
    const { order } = (await req.json()) as {
      order: { invoice_number: string; amount: number; callback_url: string }
    }
    checkouts.set(order.invoice_number, {
      amount: order.amount,
      callbackUrl: order.callback_url,
      paid: false,
    })
    return Response.json({
      response: { payment: { url: `${DOKU_URL}/pay/${order.invoice_number}` } },
    })
  }

  if (url.pathname.startsWith('/orders/v1/status/')) {
    const invoice = decodeURIComponent(url.pathname.slice('/orders/v1/status/'.length))
    const checkout = checkouts.get(invoice)
    if (!checkout) return new Response(null, { status: 404 })
    return Response.json(result(invoice, checkout))
  }

  if (section === 'pay' && id) {
    const checkout = checkouts.get(id)
    if (!checkout) return new Response(null, { status: 404 })
    if (req.method === 'POST') {
      const form = await req.formData()
      checkout.paid = true
      // "silent" stands for a notification that never reaches the app.
      if (form.get('mode') !== 'silent') {
        const res = await notify(id, checkout)
        if (!res.ok) return new Response(await res.text(), { status: 500 })
      }
      return Response.redirect(checkout.callbackUrl, 303)
    }
    return new Response(
      `<!doctype html><html lang="id"><title>DOKU tiruan</title><h1>DOKU tiruan</h1>
         <p>Total ${checkout.amount}</p>
         <form method="post"><button name="mode" value="notify">Bayar</button>
         <button name="mode" value="silent">Bayar tanpa notifikasi</button></form>
         <a href="${checkout.callbackUrl}">Kembali tanpa membayar</a></html>`,
      { headers: { 'Content-Type': 'text/html; charset=utf-8' } },
    )
  }

  // Ends the active period of an invitation, which otherwise takes 30 days.
  if (section === 'expire' && id && req.method === 'POST') {
    await InvitationModel.updateOne({ slug: id }, { plan_expires_at: new Date(Date.now() - 1000) })
    return Response.json({ ok: true })
  }

  return new Response('ok')
}

Bun.serve({ port: DOKU_PORT, fetch: doku })
Bun.serve({ port: API_PORT, fetch: createApp().fetch })
console.log(`e2e api on :${API_PORT}, doku stand-in on :${DOKU_PORT}`)
