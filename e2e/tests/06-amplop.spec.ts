import { PNG, actAs, expect, newAccount, newInvitation, openTab, test } from './helpers'

test.describe('FR-007 amplop digital', () => {
  test('rekening dan QRIS tampil di halaman publik', async ({ page, request, uploads }) => {
    const { token } = await newAccount(request)
    const invitation = await newInvitation(request, token, { plan: 'basic', published: true })
    await actAs(page, token)
    await page.goto(`/app/invitations/${invitation.id}/edit`)
    await openTab(page, 'Amplop Digital')
    await page
      .getByLabel('Unggah gambar QRIS')
      .setInputFiles({ name: 'qris.png', mimeType: 'image/png', buffer: PNG })
    await expect(page.getByText(/QRIS diunggah/)).toBeVisible()
    // The code must stay readable, so it is uploaded untouched.
    expect(uploads[0]).toEqual({ contentType: 'image/png', size: PNG.length })

    await page.getByRole('button', { name: 'Tambah Rekening', exact: true }).click()
    await page.getByLabel('Bank / E-Wallet').fill('BCA')
    await page.getByLabel('Nomor Rekening').fill('1234567890')
    await page.getByLabel('Atas Nama').fill('Raka Pratama')
    await page.getByRole('button', { name: 'Simpan Amplop Digital' }).click()
    await expect(page.getByText('Amplop digital tersimpan.')).toBeVisible()

    await page.goto(`/u/${invitation.slug}`)
    await page.getByRole('button', { name: 'Buka Undangan' }).click()
    await expect(page.getByAltText('Kode QRIS untuk tanda kasih')).toBeVisible()
    await expect(page.getByText('1234567890')).toBeVisible()

    await page.goto(`/app/invitations/${invitation.id}/edit`)
    await openTab(page, 'Amplop Digital')
    await page.getByRole('button', { name: 'Hapus QRIS' }).click()
    await page.getByRole('button', { name: 'Simpan Amplop Digital' }).click()
    await expect(page.getByText('Amplop digital tersimpan.')).toBeVisible()
    await page.goto(`/u/${invitation.slug}`)
    await page.getByRole('button', { name: 'Buka Undangan' }).click()
    await expect(page.getByText('1234567890')).toBeVisible()
    await expect(page.getByAltText('Kode QRIS untuk tanda kasih')).toBeHidden()
  })

  test('terkunci di paket Gratis', async ({ page, request }) => {
    const { token } = await newAccount(request)
    const invitation = await newInvitation(request, token)
    await actAs(page, token)
    await page.goto(`/app/invitations/${invitation.id}/edit`)
    await openTab(page, 'Amplop Digital')
    await expect(page.getByText('Amplop Digital Tersedia di Paket Basic')).toBeVisible()
  })
})
