import { WAV, actAs, api, expect, newAccount, newInvitation, test } from './helpers'

test.describe('FR-003 tema', () => {
  test('tema berbayar bisa dipratinjau tetapi tidak bisa disimpan', async ({
    page,
    request,
    isMobile,
  }) => {
    const { token } = await newAccount(request)
    const invitation = await newInvitation(request, token)
    await actAs(page, token)
    await page.goto(`/app/invitations/${invitation.id}/edit`)
    await page.getByRole('radio', { name: /Royal Navy/ }).click()

    await expect(page.getByText('Hanya pratinjau')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Simpan Pengaturan' })).toBeDisabled()
    await expect(page.getByLabel('Warna utama', { exact: true })).toHaveValue('#1f3a5f')
    if (isMobile) await page.getByRole('button', { name: 'Pratinjau' }).click()
    await expect(page.getByText('Belum disimpan').last()).toBeVisible()
    // Royal Navy's colour, only present when the preview uses the unsaved theme.
    await expect(page.locator('[style*="--primary: #1f3a5f"]').last()).toBeVisible()
    if (isMobile) await page.keyboard.press('Escape')

    const saved = await api(request, 'get', `/invitations/${invitation.id}`, token)
    expect(saved.theme_id).toBe(invitation.theme_id)

    await page.getByRole('link', { name: 'Upgrade paket' }).first().click()
    await page.getByRole('button', { name: 'Tinggalkan' }).click()
    await expect(page).toHaveURL(/\/upgrade/)
  })

  test('warna tersimpan dan muncul di halaman publik', async ({ page, request }) => {
    const { token } = await newAccount(request)
    const invitation = await newInvitation(request, token, { published: true })
    await actAs(page, token)
    await page.goto(`/app/invitations/${invitation.id}/edit`)
    await page.getByLabel('Warna utama', { exact: true }).fill('#aa3355')
    await page.getByRole('button', { name: 'Simpan Pengaturan' }).click()
    await expect(page.getByText('Pengaturan tema tersimpan.')).toBeVisible()
    await page.goto(`/u/${invitation.slug}`)
    await expect(page.locator('[style*="--primary: #aa3355"]')).toBeVisible()
  })

  test('paket Basic dapat memakai tema Basic dan musik yang berputar saat dibuka', async ({
    page,
    request,
  }) => {
    const { token } = await newAccount(request)
    const invitation = await newInvitation(request, token, { plan: 'basic', published: true })
    await actAs(page, token)
    await page.goto(`/app/invitations/${invitation.id}/edit`)
    await page.getByRole('radio', { name: /Classic Ivory/ }).click()
    await page
      .locator('#music-upload')
      .setInputFiles({ name: 'lagu.mp3', mimeType: 'audio/mpeg', buffer: WAV })
    await expect(page.getByText(/Musik latar diunggah/)).toBeVisible()
    await page.getByRole('button', { name: 'Simpan Pengaturan' }).click()
    await expect(page.getByText('Pengaturan tema tersimpan.')).toBeVisible()

    await page.goto(`/u/${invitation.slug}`)
    await expect(page.getByRole('button', { name: /musik/ })).toBeHidden()
    await page.getByRole('button', { name: 'Buka Undangan' }).click()
    await expect(page.getByRole('button', { name: 'Jeda musik' })).toBeVisible()
    await page.getByRole('button', { name: 'Jeda musik' }).click()
    await expect(page.getByRole('button', { name: 'Putar musik' })).toBeVisible()
  })
})
