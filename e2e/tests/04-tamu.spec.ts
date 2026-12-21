import { actAs, addGuest, choose, expect, newAccount, newInvitation, test } from './helpers'

test.describe('FR-005 tamu', () => {
  test('menambah, mengubah, dan menghapus tamu', async ({ page, request }) => {
    const { token } = await newAccount(request)
    const invitation = await newInvitation(request, token)
    await actAs(page, token)
    await page.goto(`/app/invitations/${invitation.id}/guests`)
    await page.getByRole('button', { name: 'Tambah tamu' }).last().click()
    const sheet = page.getByRole('dialog')
    await sheet.getByLabel('Nama', { exact: true }).fill('Pak Budi')
    await sheet.getByLabel(/Nomor WhatsApp/).fill('0812-3456-7890')
    await sheet.getByRole('button', { name: 'Tambah tamu' }).click()
    await expect(page.getByText('Pak Budi ditambahkan')).toBeVisible()
    await expect(sheet).toBeHidden()

    await page.getByRole('button', { name: 'Menu Pak Budi' }).click()
    const share = page.getByRole('menuitem', { name: 'Bagikan ke WhatsApp' })
    await expect(share).toHaveAttribute('href', /^https:\/\/wa\.me\/6281234567890\?text=/)
    const text = decodeURIComponent((await share.getAttribute('href'))!.split('text=')[1]!)
    expect(text).toContain(`/u/${invitation.slug}?to=`)

    await page.getByRole('menuitem', { name: 'Edit' }).click()
    await sheet.getByLabel('Nama', { exact: true }).fill('Pak Budi Santoso')
    await sheet.getByRole('button', { name: 'Simpan perubahan' }).click()
    await expect(page.getByRole('cell', { name: /^Pak Budi Santoso/ })).toBeVisible()

    await page.getByRole('button', { name: 'Menu Pak Budi Santoso' }).click()
    await page.getByRole('menuitem', { name: 'Hapus' }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Hapus tamu' }).click()
    await expect(page.getByText('Belum ada tamu')).toBeVisible()
  })

  test('tautan personal menyapa tamu, menandai dibuka, lalu status RSVP berubah', async ({
    page,
    request,
  }) => {
    const { token } = await newAccount(request)
    const invitation = await newInvitation(request, token, { published: true })
    const guest = await addGuest(request, token, invitation.id, { name: 'Bu Wayan', pax_quota: 3 })
    await addGuest(request, token, invitation.id, { name: 'Pak Made' })
    await actAs(page, token)

    await page.goto(`/u/${invitation.slug}?to=${guest.code}`)
    await expect(page.getByText('Bu Wayan')).toBeVisible()
    await page.getByRole('button', { name: 'Buka Undangan' }).click()
    await page.getByRole('radio', { name: 'Hadir', exact: true }).click()
    await page.getByLabel('Ucapan & doa').fill('Selamat menempuh hidup baru')
    await page.getByRole('button', { name: 'Kirim RSVP' }).click()
    await expect(page.getByText('Terima kasih, Bu Wayan')).toBeVisible()

    await page.goto(`/app/invitations/${invitation.id}/guests`)
    const opened = page.getByRole('row', { name: /Bu Wayan/ })
    await expect(opened.getByText('Hadir')).toBeVisible()
    await expect(page.getByRole('row', { name: /Pak Made/ }).getByText('Belum')).toHaveCount(2)

    await choose(page, 'Filter status RSVP', 'Belum RSVP')
    await expect(page.getByRole('row', { name: /Pak Made/ })).toBeVisible()
    await expect(opened).toBeHidden()
    await choose(page, 'Filter status RSVP', 'Sudah RSVP')
    await expect(opened).toBeVisible()
  })

  test('impor CSV hanya Premium dan menolak seluruh berkas yang salah', async ({
    page,
    request,
  }) => {
    const { token } = await newAccount(request)
    const free = await newInvitation(request, token)
    const premium = await newInvitation(request, token, { plan: 'premium' })
    await actAs(page, token)
    await page.goto(`/app/invitations/${free.id}/guests`)
    await expect(page.getByRole('button', { name: /Impor CSV/ })).toBeDisabled()

    await page.goto(`/app/invitations/${premium.id}/guests`)
    await page.getByRole('button', { name: 'Impor CSV' }).click()
    const dialog = page.getByRole('dialog')
    const upload = (csv: string) =>
      dialog
        .locator('input[type=file]')
        .setInputFiles({ name: 'tamu.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) })
    await upload('name,phone,group,pax_quota\nAndi,0811,Teman,2\n,0812,Teman,2\n')
    await dialog.getByRole('button', { name: 'Impor tamu' }).click()
    await expect(dialog.getByText(/Seluruh file ditolak/)).toBeVisible()

    await upload('name,phone,group,pax_quota\nAndi,081234567890,Teman,2\nCitra,,Keluarga,1\n')
    await dialog.getByRole('button', { name: 'Impor tamu' }).click()
    await expect(page.getByText('2 tamu diimpor')).toBeVisible()
    await expect(page.getByRole('row', { name: /Citra/ })).toBeVisible()
  })

  test('menghapus satu-satunya tamu di halaman terakhir', async ({ page, request }) => {
    const { token } = await newAccount(request)
    const invitation = await newInvitation(request, token)
    for (let i = 1; i <= 11; i++) {
      await addGuest(request, token, invitation.id, { name: `Tamu ${String(i).padStart(2, '0')}` })
    }
    await actAs(page, token)
    await page.goto(`/app/invitations/${invitation.id}/guests?sort=name&limit=10&page=2`)
    await page.getByRole('button', { name: 'Menu Tamu 11' }).click()
    await page.getByRole('menuitem', { name: 'Hapus' }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Hapus tamu' }).click()
    await expect(page.getByRole('row', { name: /Tamu 01/ })).toBeVisible()
  })
})
