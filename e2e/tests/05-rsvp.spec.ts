import { actAs, api, choose, expect, newAccount, newInvitation, test } from './helpers'

test.describe('FR-006, FR-009 RSVP dan ucapan', () => {
  test('tamu umum mengisi RSVP dan ucapannya tampil', async ({ page, request }) => {
    const { token } = await newAccount(request)
    const invitation = await newInvitation(request, token, { published: true })
    await page.goto(`/u/${invitation.slug}`)
    await page.getByRole('button', { name: 'Buka Undangan' }).click()
    await page.getByRole('button', { name: 'Kirim RSVP' }).click()
    await expect(page.getByRole('alert').first()).toBeVisible()

    await page.getByLabel('Nama', { exact: true }).fill('Komang')
    await page.getByRole('radio', { name: 'Tidak Hadir' }).click()
    await page.getByLabel('Ucapan & doa').fill('<b>Bahagia</b> selalu')
    await page.getByRole('button', { name: 'Kirim RSVP' }).click()
    await expect(page.getByText('Terima kasih, Komang')).toBeVisible()
    await expect(page.getByRole('article').getByText('Bahagia selalu')).toBeVisible()
  })

  test('pemilik mengurutkan, menyaring, dan menyembunyikan ucapan', async ({ page, request }) => {
    const { token } = await newAccount(request)
    const invitation = await newInvitation(request, token, { plan: 'premium', published: true })
    for (const [name, attendance] of [
      ['Citra', 'hadir'],
      ['Agus', 'ragu'],
      ['Bayu', 'hadir'],
    ]) {
      await api(request, 'post', `/public/invitations/${invitation.slug}/rsvps`, undefined, {
        name,
        attendance,
        pax: 1,
        message: `Salam dari ${name}`,
      })
    }
    await actAs(page, token)
    await page.goto(`/app/invitations/${invitation.id}/rsvps`)
    const messages = page.getByText(/^Salam dari/)
    await expect(messages).toHaveText(['Salam dari Bayu', 'Salam dari Agus', 'Salam dari Citra'])
    await page.getByRole('combobox', { name: 'Urutkan RSVP' }).click()
    await page.getByRole('option', { name: /A.*Z/ }).click()
    await expect(messages).toHaveText(['Salam dari Agus', 'Salam dari Bayu', 'Salam dari Citra'])

    await page.getByRole('tab', { name: 'Ragu' }).click()
    await expect(messages).toHaveText(['Salam dari Agus'])
    await page.getByRole('switch', { name: 'Tampilkan' }).click()
    await expect(page.getByRole('switch', { name: 'Tampilkan' })).not.toBeChecked()
    await choose(page, 'Filter tampilan ucapan', 'Disembunyikan')
    await expect(messages).toHaveText(['Salam dari Agus'])

    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Ekspor CSV' }).click()
    expect((await download).suggestedFilename()).toMatch(/\.csv$/)

    await page.goto(`/u/${invitation.slug}`)
    await page.getByRole('button', { name: 'Buka Undangan' }).click()
    await expect(page.getByText('Salam dari Bayu')).toBeVisible()
    await expect(page.getByText('Salam dari Agus')).toBeHidden()
  })

  test('tamu dengan tautan personal tidak dapat melebihi kuota', async ({ page, request }) => {
    const { token } = await newAccount(request)
    const invitation = await newInvitation(request, token, { published: true })
    const guest = await api(request, 'post', `/invitations/${invitation.id}/guests`, token, {
      name: 'Bu Ketut',
      pax_quota: 2,
    })
    await page.goto(`/u/${invitation.slug}?to=${guest.code}`)
    await page.getByRole('button', { name: 'Buka Undangan' }).click()
    await page.getByRole('radio', { name: 'Hadir', exact: true }).click()
    await page.getByRole('combobox', { name: 'Jumlah orang' }).click()
    await expect(page.getByRole('option')).toHaveCount(2)
  })
})
