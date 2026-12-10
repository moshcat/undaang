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

    const input = page.locator('#theme-design')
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

  test('memasang tema dengan susunan sendiri dari file HTML', async ({ page, request }) => {
    test.slow()
    const folder = fileURLToPath(new URL('../../themes/kabar-bahagia/', import.meta.url))
    const files = readdirSync(folder).map((name) => folder + name)
    const code = unique('koran')
    await actAs(page, await loginAdmin(request))
    await page.goto('/admin/themes')
    await page.getByRole('button', { name: 'Tambah Tema' }).click()
    await page.getByLabel('Kode Tema').fill(code)
    await page.getByLabel('Nama Tema').fill('Koran Uji')
    await choose(page, 'Paket', 'Premium')
    await page.getByLabel('Warna Utama Default').fill('#9b1c1c')

    const input = page.locator('#theme-design')
    const html = (body: string) => ({
      name: 'tema.html',
      mimeType: 'text/html',
      buffer: Buffer.from(body),
    })
    const rsvp = '<div data-fitur="rsvp"></div>'
    await input.setInputFiles(html('<header>Sampul</header><p>Isi</p>'))
    await expect(page.getByText('HTML belum punya formulir RSVP.')).toBeVisible()
    await input.setInputFiles(html(`<header>{{prai}}</header>${rsvp}`))
    await expect(page.getByText('Nama ini tidak dikenal: {{prai}}.')).toBeVisible()

    // Whatever could run code is gone before it is drawn.
    const preview = page.getByRole('region', { name: 'Pratinjau tema' })
    await input.setInputFiles(
      html(`<header><h1>{{pria}} dan {{wanita}}</h1>
        <script>window.diretas = true</script>
        <img src="data:image/png;base64,AAAA" onerror="window.diretas = true">
        <a href="javascript:window.diretas = true">Klik</a></header>${rsvp}`),
    )
    await expect(preview.getByRole('heading', { name: 'Raka dan Sinta' })).toBeVisible()
    await expect(preview.getByText('Klik')).not.toHaveAttribute('href')
    await expect(preview.locator('script, [onerror]')).toHaveCount(0)
    expect(await page.evaluate(() => 'diretas' in window)).toBe(false)

    await input.setInputFiles(files)
    await expect(page.getByText(/HTML \+ CSS baru siap disimpan/)).toBeVisible()
    await page.getByRole('dialog').getByRole('button', { name: 'Tambah Tema' }).click()
    await expect(page.getByText('Tema baru berhasil ditambahkan.')).toBeVisible()

    const themes = await api(request, 'get', '/themes')
    const theme = themes.find((item: { code: string }) => item.code === code)
    const { token } = await newAccount(request)
    const invitation = await newInvitation(request, token, { plan: 'premium', published: true })
    await api(request, 'put', `/invitations/${invitation.id}`, token, {
      theme_id: theme.id,
      // Couple data is shown as typed, never read as a template or as HTML.
      stories: [{ title: 'Bertemu {{wanita}}', date: '2022-03-01', body: 'Satu & dua' }],
    })
    const guest = await api(request, 'post', `/invitations/${invitation.id}/guests`, token, {
      name: 'Keluarga Made',
    })
    await page.goto(`/u/${invitation.slug}?to=${guest.code}`)
    await expect(page.getByRole('heading', { name: 'Raka & Sinta Akan Menikah' })).toBeVisible()
    await expect(page.getByText('Keluarga Made')).toBeVisible()
    await expect(page.getByText('Laporan Utama')).toBeHidden()
    await page.getByRole('button', { name: 'Buka Undangan' }).click()
    await expect(page.getByRole('heading', { name: 'Dua Hati, Satu Halaman Baru' })).toHaveCSS(
      'font-family',
      /Playfair/,
    )
    await expect(page.getByRole('heading', { name: 'Bertemu {{wanita}}' })).toBeVisible()
    await expect(page.getByText('Gedung Sasana Budaya').last()).toBeVisible()
    // Nothing to show, so the whole part is left out.
    await expect(page.getByText('Iklan Baris')).toBeHidden()
    await expectNoHorizontalScroll(page)
    await page.getByRole('radio', { name: 'Hadir', exact: true }).click()
    await page.getByRole('button', { name: 'Kirim RSVP' }).click()
    await expect(page.getByText('Terima kasih, Keluarga Made')).toBeVisible()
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
