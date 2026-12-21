import { actAs, expect, newAccount, newInvitation, test } from './helpers'

test.describe('FR-008 pembayaran', () => {
  for (const button of ['Bayar', 'Bayar tanpa notifikasi']) {
    test(`upgrade ke Premium, ${button.toLowerCase()}`, async ({ page, request }) => {
      const { token } = await newAccount(request)
      const invitation = await newInvitation(request, token)
      await actAs(page, token)
      await page.goto(`/app/invitations/${invitation.id}/upgrade`)
      await page.getByRole('radio', { name: /Premium/ }).click()
      await page.getByRole('button', { name: 'Lanjut ke Pembayaran' }).click()
      await expect(page.getByRole('heading', { name: 'DOKU tiruan' })).toBeVisible()
      await expect(page.getByText('Total 99000')).toBeVisible()
      await page.getByRole('button', { name: button, exact: true }).click()

      await expect(page).toHaveURL(/\/orders\//)
      await expect(page.getByText('Paket Premium aktif')).toBeVisible({ timeout: 25_000 })
      await page.getByRole('link', { name: 'Kembali ke Editor' }).click()
      await expect(page.getByText('Premium', { exact: true }).first()).toBeVisible()

      await page.goto('/app/orders')
      await expect(page.getByRole('row', { name: /Premium.*99\.000.*Lunas/ })).toBeVisible()
    })
  }

  test('kembali tanpa membayar tidak mengaktifkan paket', async ({ page, request }) => {
    const { token } = await newAccount(request)
    const invitation = await newInvitation(request, token)
    await actAs(page, token)
    await page.goto(`/app/invitations/${invitation.id}/upgrade`)
    await page.getByRole('button', { name: 'Lanjut ke Pembayaran' }).click()
    await page.getByRole('link', { name: 'Kembali tanpa membayar' }).click()
    await expect(page.getByText('Menunggu pembayaran')).toBeVisible()
    await page.goto(`/app/invitations/${invitation.id}/edit`)
    await expect(page.getByText('Gratis', { exact: true }).first()).toBeVisible()
  })
})
