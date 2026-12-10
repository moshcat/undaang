import { actAs, api, expect, newAccount, newInvitation, openTab, test, unique } from './helpers'

test.describe('FR-002, FR-004 undangan', () => {
  test('membuat, mengisi, menerbitkan, lalu menarik undangan', async ({ page, request }) => {
    const { token } = await newAccount(request)
    const slug = unique('raka-sinta')
    await actAs(page, token)
    await page.goto('/app/invitations')
    await page.getByRole('button', { name: 'Buat undangan' }).click()
    await page.getByLabel('Alamat undangan').pressSequentially(slug)
    await expect(page.getByLabel('Alamat undangan')).toHaveValue(slug)
    await page.getByRole('button', { name: /Ganti tema/ }).click()
    const catalog = page.getByRole('dialog', { name: 'Pilih Tema' })
    // The admin tests add themes of their own while this one runs.
    const cards = catalog
      .getByRole('listitem')
      .filter({ hasText: /Rustic Sage|Classic Ivory|Royal Navy/ })
    await expect(cards).toHaveText([/Rustic Sage/, /Classic Ivory/, /Royal Navy/])
    await expect(catalog.getByRole('button', { name: /Royal Navy/ })).toBeDisabled()
    await catalog.getByRole('combobox', { name: 'Urutkan tema' }).click()
    await page.getByRole('option', { name: 'Premium dulu' }).click()
    await expect(cards).toHaveText([/Royal Navy/, /Classic Ivory/, /Rustic Sage/])
    await catalog.getByRole('button', { name: /Rustic Sage/ }).click()
    await expect(catalog).toBeHidden()
    // The address typed before opening the catalogue is still there.
    await expect(page.getByLabel('Alamat undangan')).toHaveValue(slug)
    await page.getByLabel(/Nama mempelai pria/).fill('Raka Pratama')
    await page.getByRole('dialog').getByRole('button', { name: 'Buat undangan' }).click()
    await expect(page).toHaveURL(/\/edit/)

    await page.getByRole('button', { name: 'Terbitkan' }).click()
    await expect(page.getByText('Belum bisa diterbitkan')).toBeVisible()

    await openTab(page, 'Mempelai')
    await page.locator('#bride-name').fill('Sinta Dewi')
    await page.locator('#bride-nickname').fill('Sinta')
    await page.locator('#groom-nickname').fill('Raka')
    await page.getByRole('button', { name: 'Simpan Mempelai' }).click()
    await expect(page.getByText('Data mempelai tersimpan.')).toBeVisible()

    await openTab(page, 'Acara')
    await page.getByRole('button', { name: 'Tambah Acara' }).last().click()
    await page.getByLabel('Tanggal').fill('2027-06-12')
    await page.getByLabel('Jam mulai').fill('10:00')
    await page.getByLabel('Nama tempat').fill('Gedung Sasana Budaya')
    await page.getByRole('button', { name: 'Simpan Acara' }).click()
    await expect(page.getByText('Daftar acara tersimpan.')).toBeVisible()

    await openTab(page, 'Cerita')
    await page.getByRole('button', { name: 'Tambah Cerita Pertama' }).click()
    await page.getByLabel('Judul Momen').fill('Pertama bertemu')
    await page.getByRole('textbox', { name: 'Cerita' }).fill('Di perpustakaan kampus.')
    await page.getByRole('button', { name: 'Simpan Cerita' }).click()
    await expect(page.getByText('Daftar cerita tersimpan.')).toBeVisible()

    await page.getByRole('button', { name: 'Terbitkan' }).click()
    await expect(page.getByText('Undangan berhasil diterbitkan')).toBeVisible()

    await page.goto(`/u/${slug}`)
    await expect(page.getByRole('heading', { name: 'Raka & Sinta' })).toBeVisible()
    await page.getByRole('button', { name: 'Buka Undangan' }).click()
    await expect(page.getByText('Gedung Sasana Budaya')).toBeVisible()
    await expect(page.getByText('Pertama bertemu')).toBeVisible()

    await page.goto('/app/invitations')
    await page.getByRole('link', { name: 'Edit undangan' }).click()
    await page.getByRole('button', { name: 'Tarik ke Draft' }).click()
    await expect(page.getByText('Undangan ditarik ke draft')).toBeVisible()
    await page.goto(`/u/${slug}`)
    await expect(page.getByText('Undangan tidak ditemukan')).toBeVisible()
  })

  test('mengingatkan perubahan yang belum disimpan', async ({ page, request }) => {
    const { token } = await newAccount(request)
    const invitation = await newInvitation(request, token)
    await actAs(page, token)
    await page.goto(`/app/invitations/${invitation.id}/edit`)
    await openTab(page, 'Mempelai')
    await page.locator('#groom-name').fill('Nama Baru')
    await openTab(page, 'Acara')
    const dialog = page.getByRole('alertdialog')
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: 'Batal' }).click()
    await expect(page.locator('#groom-name')).toHaveValue('Nama Baru')
  })

  test('mengunggah galeri dan foto dikompresi lebih dulu', async ({ page, request, uploads }) => {
    const { token } = await newAccount(request)
    const invitation = await newInvitation(request, token)
    await actAs(page, token)
    await page.goto(`/app/invitations/${invitation.id}/edit`)

    // Noise at 2600px: large enough that compressing it has a clear effect.
    const base64 = await page.evaluate(() => {
      const canvas = document.createElement('canvas')
      canvas.width = 2600
      canvas.height = 1600
      const ctx = canvas.getContext('2d')!
      for (let i = 0; i < 20_000; i++) {
        ctx.fillStyle = `hsl(${Math.random() * 360} 70% 50%)`
        ctx.fillRect(Math.random() * 2600, Math.random() * 1600, 40, 40)
      }
      return canvas.toDataURL('image/jpeg', 0.98).split(',')[1]!
    })
    const photo = Buffer.from(base64, 'base64')

    await openTab(page, 'Galeri')
    await page
      .locator('input[type=file][multiple]')
      .setInputFiles({ name: 'foto.jpg', mimeType: 'image/jpeg', buffer: photo })
    await expect(page.getByText('1 foto berhasil diunggah dan disimpan.')).toBeVisible()
    expect(uploads).toHaveLength(1)
    expect(uploads[0]!.contentType).toBe('image/webp')
    expect(uploads[0]!.size).toBeLessThan(photo.length)

    const saved = await api(request, 'get', `/invitations/${invitation.id}`, token)
    expect(saved.gallery).toHaveLength(1)
  })

  test('menghapus undangan terakhir di halaman terakhir', async ({ page, request }) => {
    const { token } = await newAccount(request)
    for (let i = 0; i < 2; i++) await newInvitation(request, token)
    await actAs(page, token)
    await page.goto('/app/invitations')
    for (let left = 2; left > 0; left--) {
      await expect(page.getByRole('link', { name: 'Edit undangan' })).toHaveCount(left)
      await page.getByRole('button', { name: /^Menu Raka/ }).first().click()
      await page.getByRole('menuitem', { name: 'Hapus' }).click()
      await page.getByRole('alertdialog').getByRole('button', { name: 'Hapus undangan' }).click()
      await expect(page.getByRole('alertdialog')).toBeHidden()
    }
    await expect(page.getByText('Belum ada undangan')).toBeVisible()
  })
})
