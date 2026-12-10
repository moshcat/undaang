import { beforeEach, describe, expect, it } from 'bun:test'
import { createApp } from '../src/app'
import { ThemeModel } from '../src/models'
import { client, createUser, resetDb } from './helpers'

const api = client(createApp())

beforeEach(resetDb)

describe('GET /api/v1/themes', () => {
  beforeEach(async () => {
    await ThemeModel.create([
      { code: 'rustic-sage', name: 'Rustic Sage', tier: 'free' },
      { code: 'royal-gold', name: 'Royal Gold', tier: 'premium' },
      { code: 'old-paper', name: 'Old Paper', tier: 'basic', is_active: false },
    ])
  })

  it('lists only active themes without login', async () => {
    const res = await api.get('/api/v1/themes')
    expect(res.status).toBe(200)
    expect(res.json.data.map((t: { code: string }) => t.code).sort()).toEqual([
      'royal-gold',
      'rustic-sage',
    ])
  })

  it('filters by tier', async () => {
    const res = await api.get('/api/v1/themes?tier=premium')
    expect(res.json.data).toHaveLength(1)
    expect(res.json.data[0].code).toBe('royal-gold')
  })

  it('rejects an unknown tier', async () => {
    expect((await api.get('/api/v1/themes?tier=gold')).status).toBe(400)
  })
})

describe('admin theme management', () => {
  const body = { code: 'Rustic-Sage', name: 'Rustic Sage', tier: 'free' }

  it('lets an admin create and update a theme', async () => {
    const { token } = await createUser({ role: 'admin' })
    const created = await api.post('/api/v1/admin/themes', { token, body })
    expect(created.status).toBe(201)
    expect(created.json.data.code).toBe('rustic-sage')

    const updated = await api.put(`/api/v1/admin/themes/${created.json.data.id}`, {
      token,
      body: { tier: 'basic', defaults: { primary_color: '#8a9a5b' } },
    })
    expect(updated.status).toBe(200)
    expect(updated.json.data.tier).toBe('basic')
    expect(updated.json.data.defaults.primary_color).toBe('#8a9a5b')
  })

  it('serves the stylesheet of a theme and keeps it out of the lists', async () => {
    const { token } = await createUser({ role: 'admin' })
    const css = ".inv-cover { background: url('data:image/png;base64,AAAA') }"
    const created = await api.post('/api/v1/admin/themes', { token, body: { ...body, css } })
    expect(created.status).toBe(201)
    expect(created.json.data.css).toBeUndefined()
    const { id, css_url } = created.json.data
    expect(css_url).toStartWith(`/api/v1/themes/${id}/css?v=`)

    const served = await createApp().request(css_url)
    expect(served.headers.get('content-type')).toContain('text/css')
    expect(await served.text()).toBe(css)
    expect((await api.get('/api/v1/themes')).json.data[0].css).toBeUndefined()

    // Other changes leave the stylesheet alone; null removes it.
    const path = `/api/v1/admin/themes/${id}`
    const renamed = await api.put(path, { token, body: { name: 'Lain' } })
    expect(renamed.json.data.css_url).toBe(css_url)
    const removed = await api.put(path, { token, body: { css: null } })
    expect(removed.json.data.css_url).toBeNull()
    expect((await createApp().request(css_url)).status).toBe(404)
  })

  it('serves the layout of a theme as plain text', async () => {
    const { token } = await createUser({ role: 'admin' })
    const html = '<header><h1>{{pria}}</h1></header><div data-fitur="rsvp"></div>'
    const created = await api.post('/api/v1/admin/themes', { token, body: { ...body, html } })
    expect(created.status).toBe(201)
    expect(created.json.data.html).toBeUndefined()
    expect(created.json.data.css_url).toBeNull()
    const served = await createApp().request(created.json.data.html_url)
    expect(served.headers.get('content-type')).toStartWith('text/plain')
    expect(served.headers.get('x-content-type-options')).toBe('nosniff')
    expect(await served.text()).toBe(html)

    const path = `/api/v1/admin/themes/${created.json.data.id}`
    const removed = await api.put(path, { token, body: { html: null } })
    expect(removed.json.data.html_url).toBeNull()
  })

  it.each([
    '<script>alert(1)</script>',
    '<img src="x" onerror="alert(1)">',
    '<a href="javascript:alert(1)">x</a>',
    '<iframe src="https://contoh.com"></iframe>',
  ])('rejects a layout that can run code: %s', async (html) => {
    const { token } = await createUser({ role: 'admin' })
    const res = await api.post('/api/v1/admin/themes', { token, body: { ...body, html } })
    expect(res.status).toBe(400)
  })

  it.each([
    "@import 'https://contoh.com/a.css';",
    '.a { background: url(https://contoh.com/a.png) }',
    '.a { background: url("bunga.svg") }',
    '</style><script>alert(1)</script>',
  ])('rejects a stylesheet that reaches outside itself: %s', async (css) => {
    const { token } = await createUser({ role: 'admin' })
    const res = await api.post('/api/v1/admin/themes', { token, body: { ...body, css } })
    expect(res.status).toBe(400)
  })

  it('rejects a duplicate code with 409', async () => {
    const { token } = await createUser({ role: 'admin' })
    await api.post('/api/v1/admin/themes', { token, body })
    expect((await api.post('/api/v1/admin/themes', { token, body })).status).toBe(409)
  })

  it('answers 404 for an unknown theme', async () => {
    const { token } = await createUser({ role: 'admin' })
    const res = await api.put('/api/v1/admin/themes/6500a1b2c3d4e5f678902345', {
      token,
      body: { name: 'X' },
    })
    expect(res.status).toBe(404)
  })

  it('forbids regular users with 403', async () => {
    const { token } = await createUser()
    expect((await api.post('/api/v1/admin/themes', { token, body })).status).toBe(403)
  })
})
