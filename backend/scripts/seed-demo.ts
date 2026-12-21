import { connectDb, disconnectDb } from '../src/config/db'
import { env } from '../src/config/env'
import { PLANS } from '../src/config/plans'
import { guestCode } from '../src/lib/code'
import { GuestModel, InvitationModel, RsvpModel, ThemeModel, UserModel } from '../src/models'

const SLUG = 'raka-dan-sinta'
const DAY_MS = 24 * 60 * 60 * 1000

const GUESTS = [
  { name: 'Budi Santoso', group: 'Keluarga Pria', pax_quota: 4 },
  { name: 'Siti Rahmawati', group: 'Keluarga Wanita', pax_quota: 3 },
  { name: 'Dr. Made Wirawan, Sp.A', group: 'Rekan Kerja', pax_quota: 2 },
  { name: 'Ni Luh Putu Ayu', group: 'Rekan Kerja', pax_quota: 2 },
  { name: 'Agus Setiawan', group: 'Teman Kuliah', pax_quota: 1 },
  { name: 'Dewi Lestari', group: 'Teman Kuliah', pax_quota: 2 },
  { name: 'Bapak Hendra & Keluarga', group: 'Tetangga', pax_quota: 5 },
  { name: 'Rina Wulandari', group: 'Teman Kuliah', pax_quota: 2 },
  { name: 'Komang Arya', group: 'Keluarga Pria', pax_quota: 2 },
  { name: 'Yohana Kristina', group: 'Rekan Kerja', pax_quota: 2 },
]

const RSVPS = [
  {
    guest: 0,
    attendance: 'hadir',
    pax: 4,
    message: 'Selamat Raka dan Sinta! Kami sekeluarga pasti datang.',
  },
  {
    guest: 1,
    attendance: 'hadir',
    pax: 2,
    message: 'Semoga menjadi keluarga yang bahagia selalu.',
  },
  {
    guest: 2,
    attendance: 'tidak_hadir',
    pax: 0,
    message: 'Mohon maaf sedang bertugas di luar kota. Selamat menempuh hidup baru!',
  },
  { guest: 4, attendance: 'hadir', pax: 1, message: 'Akhirnya! Sampai ketemu di resepsi.' },
  {
    guest: 5,
    attendance: 'ragu',
    pax: 1,
    message: 'Masih menyesuaikan jadwal, semoga bisa hadir.',
  },
] as const

/** Fills one couple's account for the demo. Safe to run again: it only adds what is missing. */
export async function seedDemo(account: { email: string; password: string }) {
  const email = account.email.toLowerCase()
  let user = await UserModel.findOne({ email })
  const report = [`account ${email}: ${user ? 'already there' : 'created'}`]
  user ??= await UserModel.create({
    name: 'Raka dan Sinta',
    email,
    password: await Bun.password.hash(account.password, { algorithm: 'bcrypt', cost: 10 }),
  })

  let invitation = await InvitationModel.findOne({ slug: SLUG })
  if (invitation && !invitation.owner_id.equals(user._id)) {
    throw new Error(`Invitation ${SLUG} belongs to another account, nothing was changed`)
  }
  report.push(`invitation ${SLUG}: ${invitation ? 'already there' : 'created'}`)
  if (!invitation) {
    const theme =
      (await ThemeModel.findOne({ code: 'taman-cahaya', is_active: true })) ??
      (await ThemeModel.findOne({ tier: 'premium', is_active: true }))
    if (!theme) throw new Error('No premium theme, run `bun run seed` first')
    invitation = await InvitationModel.create({
      owner_id: user._id,
      slug: SLUG,
      theme_id: theme._id,
      status: 'published',
      plan: 'premium',
      plan_expires_at: new Date(Date.now() + PLANS.premium.activeDays * DAY_MS),
      couple: {
        groom: {
          name: 'Raka Pratama',
          nickname: 'Raka',
          parents: 'Putra dari Bapak Wayan Pratama & Ibu Kadek Suarni',
        },
        bride: {
          name: 'Sinta Maharani',
          nickname: 'Sinta',
          parents: 'Putri dari Bapak Ketut Mahendra & Ibu Luh Sari',
        },
      },
      events: [
        {
          type: 'akad',
          start_at: new Date('2027-02-14T01:00:00Z'),
          end_at: new Date('2027-02-14T03:00:00Z'),
          venue: 'Taman Budaya Denpasar',
          address: 'Jl. Nusa Indah No. 1, Denpasar',
          maps_url: 'https://www.google.com/maps/search/?api=1&query=Taman+Budaya+Denpasar',
        },
        {
          type: 'resepsi',
          start_at: new Date('2027-02-14T10:00:00Z'),
          end_at: new Date('2027-02-14T13:00:00Z'),
          venue: 'Taman Budaya Denpasar',
          address: 'Jl. Nusa Indah No. 1, Denpasar',
          maps_url: 'https://www.google.com/maps/search/?api=1&query=Taman+Budaya+Denpasar',
        },
      ],
      stories: [
        {
          date: new Date('2021-08-20'),
          title: 'Pertama bertemu',
          body: 'Kami satu kelompok saat orientasi kampus.',
        },
        {
          date: new Date('2023-02-14'),
          title: 'Menjadi pasangan',
          body: 'Berawal dari teman belajar, lalu saling menjaga.',
        },
        {
          date: new Date('2026-06-07'),
          title: 'Lamaran',
          body: 'Kedua keluarga bertemu dan menetapkan hari bahagia.',
        },
      ],
      gift_accounts: [
        { bank: 'BCA', account_no: '0000000000', account_name: 'Raka Pratama (contoh)' },
      ],
    })
  }

  const invitation_id = invitation._id
  if (!(await GuestModel.exists({ invitation_id }))) {
    const guests = await GuestModel.create(
      GUESTS.map((guest, i) => ({
        ...guest,
        invitation_id,
        code: guestCode(),
        opened_at: i < 7 ? new Date(Date.now() - (i + 1) * 60 * 60 * 1000) : null,
      })),
    )
    await RsvpModel.create(
      RSVPS.map(({ guest, ...answer }) => ({
        ...answer,
        invitation_id,
        guest_id: guests[guest]!._id,
        name: guests[guest]!.name,
      })),
    )
    report.push(`guests: ${GUESTS.length} created, rsvps: ${RSVPS.length} created`)
  } else {
    report.push('guests: already there')
  }
  return report
}

if (import.meta.main) {
  const { DEMO_EMAIL, DEMO_PASSWORD } = process.env
  if (!DEMO_EMAIL || !DEMO_PASSWORD || DEMO_PASSWORD.length < 8) {
    throw new Error('Set DEMO_EMAIL and DEMO_PASSWORD (8 characters or more)')
  }
  await connectDb(env().MONGODB_URI)
  try {
    for (const line of await seedDemo({ email: DEMO_EMAIL, password: DEMO_PASSWORD }))
      console.log(line)
  } finally {
    await disconnectDb()
  }
}
