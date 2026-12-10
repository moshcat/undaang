import {
  DOKU,
  actAs,
  api,
  expect,
  expectNoHorizontalScroll,
  loginAdmin,
  newAccount,
  newInvitation,
  test,
} from './helpers'

test.describe('Halaman publik dan NFR', () => {
  test('tautan undangan memuat Open Graph tanpa dihitung sebagai kunjungan', async ({
    request,
  }) => {
    const { token } = await newAccount(request)
    const invitation = await newInvitation(request, token, { published: true })
    await api(request, 'put', `/invitations/${invitation.id}`, token, {
      gallery: [{ url: 'https://media.test.local/sampul.jpg', order: 0 }],
    })
    const html = await (await request.get(`/u/${invitation.slug}?to=TIDAKADA`)).text()
    expect(html).toContain('property="og:title" content="The Wedding of Raka &amp; Sinta"')
    expect(html).toContain('property="og:image" content="https://media.test.local/sampul.jpg"')
    const after = await api(request, 'get', `/invitations/${invitation.id}`, token)
    expect(after.view_count).toBe(0)

    expect(await (await request.get('/u/tidak-ada')).text()).not.toContain('og:title')
  })

  test('undangan yang tidak ada dan yang sudah berakhir', async ({ page, request }) => {
    await page.goto('/u/tidak-ada')
    await expect(page.getByText('Undangan tidak ditemukan')).toBeVisible()

    const { token } = await newAccount(request)
    const invitation = await newInvitation(request, token, { published: true })
    await request.post(`${DOKU}/expire/${invitation.slug}`)
    await page.goto(`/u/${invitation.slug}`)
    await expect(page.getByText('Undangan ini sudah tidak aktif')).toBeVisible()

    await page.goto('/halaman-ngawur')
    await expect(page).toHaveTitle(/Halaman tidak ditemukan/)
  })

  test('tidak ada halaman yang melebar melebihi layar', async ({ page, request }) => {
    const { token } = await newAccount(request)
    const invitation = await newInvitation(request, token, { plan: 'premium', published: true })
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await expectNoHorizontalScroll(page)
    for (const path of ['/login', '/register', `/u/${invitation.slug}`]) {
      await page.goto(path)
      await page.waitForLoadState('networkidle')
      await expectNoHorizontalScroll(page)
    }
    await page.getByRole('button', { name: 'Buka Undangan' }).click()
    await expect(page.getByText('Buku Ucapan')).toBeVisible()
    await expectNoHorizontalScroll(page)

    await actAs(page, token)
    const base = `/app/invitations/${invitation.id}`
    for (const path of [
      '/app/invitations',
      ...['edit', 'guests', 'rsvps', 'stats', 'upgrade'].map((name) => `${base}/${name}`),
      '/app/orders',
      '/app/profile',
    ]) {
      await page.goto(path)
      await page.waitForLoadState('networkidle')
      await expectNoHorizontalScroll(page)
    }
  })

  test('halaman admin tidak melebar melebihi layar', async ({ page, request }) => {
    await actAs(page, await loginAdmin(request))
    for (const name of ['stats', 'themes', 'orders', 'invitations']) {
      await page.goto(`/admin/${name}`)
      await page.waitForLoadState('networkidle')
      await expectNoHorizontalScroll(page)
    }
  })
})
