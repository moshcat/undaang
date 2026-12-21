import { expect, newAccount, test, unique } from './helpers'

test.describe('FR-001 akun', () => {
  test('daftar, keluar, lalu masuk lagi', async ({ page }) => {
    const email = `${unique('baru')}@mail.test`
    await page.goto('/register')
    await page.getByLabel('Nama lengkap').fill('Ayu Lestari')
    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Password', { exact: true }).fill('password123')
    await page.getByLabel('Ulangi password').fill('password123')
    await page.getByRole('button', { name: 'Daftar' }).click()
    await expect(page).toHaveURL(/\/app\/invitations/)
    await expect(page.getByText('Belum ada undangan')).toBeVisible()

    await page.goto('/app/profile')
    await expect(page.getByRole('main').getByText(email)).toBeVisible()
    await page.getByRole('main').getByRole('button', { name: 'Keluar' }).click()
    await expect(page).toHaveURL(/\/login/)

    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Password').fill('password123')
    await page.getByRole('button', { name: 'Masuk' }).click()
    await expect(page).toHaveURL(/\/app\/invitations/)
  })

  test('menolak password salah dan isian tidak valid', async ({ page, request }) => {
    const { email } = await newAccount(request)
    await page.goto('/login')
    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Password').fill('bukan-password')
    await page.getByRole('button', { name: 'Masuk' }).click()
    await expect(page.getByText(/salah/i).first()).toBeVisible()
    await expect(page).toHaveURL(/\/login/)

    await page.goto('/register')
    await page.getByRole('button', { name: 'Daftar' }).click()
    await expect(page.getByRole('alert').first()).toBeVisible()
  })

  test('halaman dashboard meminta login, halaman admin meminta admin', async ({
    page,
    request,
  }) => {
    await page.goto('/app/orders')
    await expect(page).toHaveURL(/\/login\?redirect=/)

    const { email, password } = await newAccount(request)
    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Password').fill(password)
    await page.getByRole('button', { name: 'Masuk' }).click()
    await expect(page).toHaveURL('/app/orders')

    await page.goto('/admin/stats')
    await expect(page).toHaveURL(/\/app\/invitations/)
  })
})
