import { readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import {
  ADMIN,
  actAs,
  api,
  choose,
  expect,
  expectNoHorizontalScroll,
  loginAdmin,
  newAccount,
  newInvitation,
  test,
  unique,
} from './helpers'

test.describe('FR-010 admin', () => {
  test('setelah masuk, admin dibawa ke panel admin', async ({ page, request, isMobile }) => {
    await page.goto('/app/invitations')
    await page.getByLabel('Email').fill(ADMIN.email)
    await page.getByLabel('Password').fill(ADMIN.password)
    await page.getByRole('button', { name: 'Masuk' }).click()
    await expect(page).toHaveURL(/\/admin\/stats/)

    await page.goto('/app/invitations')
    if (isMobile) await page.getByRole('button', { name: 'Toggle Sidebar' }).first().click()
    await page.getByRole('link', { name: 'Panel Admin' }).click()
    await expect(page).toHaveURL(/\/admin\/stats/)

    // Anyone else gets neither the link nor the page.
    const { token } = await newAccount(request)
    await actAs(page, token)
    await page.goto('/admin/stats')
    await expect(page).toHaveURL(/\/app\/invitations/)
    if (isMobile) await page.getByRole('button', { name: 'Toggle Sidebar' }).first().click()
    await expect(page.getByRole('link', { name: 'Riwayat Transaksi' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Panel Admin' })).toBeHidden()
  })

  test('statistik dan daftar transaksi', async ({ page, request }) => {
    const { token } = await newAccount(request)
    await newInvitation(request, token, { plan: 'premium' })
    await actAs(page, await loginAdmin(request))
    await page.goto('/admin/stats')
    await expect(page.getByText('Pendapatan Total')).toBeVisible()
    await page.goto('/admin/orders')
    await expect(page.getByRole('row', { name: /Premium.*Lunas/ }).first()).toBeVisible()
  })

  test('daftar transaksi tetap terbuka setelah undangannya dihapus', async ({ page, request }) => {
    const { token, email } = await newAccount(request)
    const invitation = await newInvitation(request, token, { plan: 'basic' })
    await api(request, 'delete', `/invitations/${invitation.id}`, token)
    await actAs(page, await loginAdmin(request))
    await page.goto('/admin/orders')
    await expect(page.getByRole('row', { name: new RegExp(email) })).toBeVisible()
  })

  test('menambah tema', async ({ page, request }) => {
    const code = unique('tema')
    const adminToken = await loginAdmin(request)
    await actAs(page, adminToken)
    await page.goto('/admin/themes')
    await page.getByRole('button', { name: 'Tambah Tema' }).click()
    await page.getByLabel('Kode Tema').fill(code)
    await page.getByLabel('Nama Tema').fill('Tema Uji')
    await page.getByRole('dialog').getByRole('button', { name: 'Tambah Tema' }).click()
    await expect(page.getByText('Tema baru berhasil ditambahkan.')).toBeVisible()
    await expect(page.getByRole('cell', { name: code })).toBeVisible()
  })

  test('memasang tema dari file CSS', async ({ page, request }) => {
    test.slow()
    const folder = fileURLToPath(new URL('../../themes/biru-samudra/', import.meta.url))
    const files = readdirSync(folder).map((name) => folder + name)
    const code = unique('biru')
    const adminToken = await loginAdmin(request)
    await actAs(page, adminToken)
    await page.goto('/admin/themes')
    await page.getByRole('button', { name: 'Tambah Tema' }).click()
    await page.getByLabel('Kode Tema').fill(code)
    await page.getByLabel('Nama Tema').fill('Biru Uji')
    await choose(page, 'Paket', 'Premium')
    await page.getByLabel('Warna Utama Default').fill('#1f4fa3')

    const input = page.locator('#theme-css')
    await input.setInputFiles(files.filter((file) => !file.endsWith('bunga.svg')))
    await expect(page.getByText('Ikut pilih file ini: bunga.svg.')).toBeVisible()
    await input.setInputFiles(files)
    await expect(page.getByText(/CSS baru siap disimpan/)).toBeVisible()
    const preview = page.getByRole('region', { name: 'Pratinjau tema' })
    const title = preview.getByRole('heading', { name: 'Jadwal & Lokasi' })
    await expect(title).toHaveCSS('font-family', /Great Vibes/)
    // The stylesheet stays inside the preview.
    await expect(page.locator('body')).not.toHaveCSS('font-family', /Quicksand/)
    await page.getByRole('dialog').getByRole('button', { name: 'Tambah Tema' }).click()
    await expect(page.getByText('Tema baru berhasil ditambahkan.')).toBeVisible()

    const themes = await api(request, 'get', '/themes')
    const theme = themes.find((item: { code: string }) => item.code === code)
    const { token } = await newAccount(request)
    const invitation = await newInvitation(request, token, { plan: 'premium', published: true })
    await api(request, 'put', `/invitations/${invitation.id}`, token, { theme_id: theme.id })
    await page.goto(`/u/${invitation.slug}`)
    await page.getByRole('button', { name: 'Buka Undangan' }).click()
    await expect(page.getByRole('heading', { name: 'Jadwal & Lokasi' })).toHaveCSS(
      'font-family',
      /Great Vibes/,
    )
    await page.evaluate(() => document.fonts.ready)
    expect(
      await page.evaluate(() =>
        document.fonts.check('16px "Great Vibes"'),
      ),
    ).toBe(true)
    await expectNoHorizontalScroll(page)
    await page.getByLabel('Nama', { exact: true }).fill('Tamu Uji')
    await page.getByRole('radio', { name: 'Hadir', exact: true }).click()
    await page.getByRole('button', { name: 'Kirim RSVP' }).click()
    await expect(page.getByText('Terima kasih, Tamu Uji')).toBeVisible()
  })

  test('menangguhkan lalu memulihkan undangan', async ({ page, request }) => {
    const { token } = await newAccount(request)
    const invitation = await newInvitation(request, token, { published: true })
    await actAs(page, await loginAdmin(request))
    await page.goto('/admin/invitations')
    await page.getByLabel('Cari slug undangan').fill(invitation.slug)
    const row = page.getByRole('row', { name: new RegExp(invitation.slug) })
    await row.getByRole('button', { name: 'Tangguhkan' }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Tangguhkan' }).click()
    await expect(page.getByText('Undangan berhasil ditangguhkan.')).toBeVisible()
    await expect(row.getByText('Ditangguhkan')).toBeVisible()

    await page.goto(`/u/${invitation.slug}`)
    await expect(page.getByText('Undangan tidak ditemukan')).toBeVisible()

    await page.goto(`/admin/invitations?q=${invitation.slug}`)
    await row.getByRole('button', { name: 'Pulihkan' }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Pulihkan ke draft' }).click()
    await expect(row.getByText('Draft')).toBeVisible()
  })

  test('pemilik undangan yang ditangguhkan tidak bisa mengubahnya', async ({ page, request }) => {
    const { token } = await newAccount(request)
    const invitation = await newInvitation(request, token)
    const adminToken = await loginAdmin(request)
    await api(request, 'patch', `/admin/invitations/${invitation.id}/status`, adminToken, {
      suspended: true,
    })
    await actAs(page, token)
    await page.goto(`/app/invitations/${invitation.id}/edit`)
    await expect(page.getByText('Ditangguhkan admin')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Simpan Pengaturan' })).toBeDisabled()
  })
})
