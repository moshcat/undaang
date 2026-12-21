import { beforeEach, describe, expect, it } from 'bun:test'
import { seedDatabase } from '../scripts/seed'
import { seedDemo } from '../scripts/seed-demo'
import { GuestModel, InvitationModel, RsvpModel, ThemeModel, UserModel } from '../src/models'
import { createInvitation, createUser, resetDb } from './helpers'

beforeEach(resetDb)

describe('seedDatabase', () => {
  it('creates one theme per tier and the admin, and is safe to run twice', async () => {
    const admin = { email: 'Admin@Undaang.test', password: 'rahasia-admin' }
    const first = await seedDatabase(admin)
    expect(first).toContain('admin admin@undaang.test: created')
    expect((await ThemeModel.find().sort({ tier: 1 })).map((t) => t.tier).sort()).toEqual([
      'basic',
      'free',
      'premium',
    ])

    await ThemeModel.updateOne({ code: 'rustic-sage' }, { name: 'Renamed by admin' })
    const second = await seedDatabase(admin)
    expect(second).toContain('admin admin@undaang.test: already there')
    expect(await ThemeModel.countDocuments()).toBe(3)
    expect((await ThemeModel.findOne({ code: 'rustic-sage' }))!.name).toBe('Renamed by admin')

    const stored = await UserModel.findOne({ email: 'admin@undaang.test' }).select('+password')
    expect(stored!.role).toBe('admin')
    expect(await Bun.password.verify('rahasia-admin', stored!.password)).toBe(true)
  })

  it('promotes an existing account and skips the admin when no credentials are given', async () => {
    await UserModel.create({ name: 'Abi', email: 'abi@mail.test', password: 'hash' })
    expect(await seedDatabase({ email: 'abi@mail.test', password: 'whatever1' })).toContain(
      'admin abi@mail.test: promoted existing account',
    )
    expect((await UserModel.findOne({ email: 'abi@mail.test' }))!.role).toBe('admin')
    const report = await seedDatabase()
    expect(report.at(-1)).toStartWith('admin: skipped')
  })
})

describe('seedDemo', () => {
  const account = { email: 'demo@mail.test', password: 'rahasia-demo' }

  it('fills one published premium invitation and is safe to run twice', async () => {
    await seedDatabase()
    await seedDemo(account)
    await InvitationModel.updateOne({ slug: 'raka-dan-sinta' }, { view_count: 7 })
    await seedDemo(account)
    const invitation = (await InvitationModel.findOne({ slug: 'raka-dan-sinta' }))!
    expect(invitation).toMatchObject({ status: 'published', plan: 'premium', view_count: 7 })
    expect(await GuestModel.countDocuments()).toBe(10)
    expect(await RsvpModel.countDocuments()).toBe(5)
  })

  it('leaves an invitation of another account alone', async () => {
    await seedDatabase()
    const { user } = await createUser()
    const taken = await createInvitation(user.id)
    await InvitationModel.updateOne({ _id: taken._id }, { slug: 'raka-dan-sinta' })
    await expect(seedDemo(account)).rejects.toThrow('belongs to another account')
    expect(await GuestModel.countDocuments()).toBe(0)
  })
})
