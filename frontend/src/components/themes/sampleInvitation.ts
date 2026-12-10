import type { PublicInvitation, Theme } from '@/api/types'

/** A soft landscape that stands in for a couple's photo. */
function samplePhoto(hue: number, sun: number) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="hsl(${hue} 45% 62%)"/><stop offset="1" stop-color="hsl(${hue + 25} 55% 88%)"/></linearGradient></defs><path fill="url(#s)" d="M0 0h600v800H0z"/><circle cx="${sun}" cy="300" r="90" fill="hsl(45 90% 92%)"/><path fill="hsl(${hue} 28% 52%)" d="M0 560q150-130 300-40t300-60v340H0z"/><path fill="hsl(${hue} 32% 36%)" d="M0 660q170-90 320-20t280-30v190H0z"/></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

const PHOTOS = [
  samplePhoto(210, 420),
  samplePhoto(195, 180),
  samplePhoto(225, 300),
  samplePhoto(200, 480),
  samplePhoto(215, 140),
  samplePhoto(205, 360),
]

type SampleTheme = Pick<Theme, 'code' | 'name' | 'defaults' | 'css_url' | 'html_url'>

/** A complete made-up invitation, to show what a theme looks like. */
export function sampleInvitation(theme: SampleTheme): PublicInvitation {
  return {
    slug: 'contoh',
    theme,
    couple: {
      groom: {
        name: 'Raka Pratama',
        nickname: 'Raka',
        parents: 'Putra dari Bapak Wirawan dan Ibu Ratna',
        photo_url: PHOTOS[1] ?? null,
      },
      bride: {
        name: 'Sinta Dewi',
        nickname: 'Sinta',
        parents: 'Putri dari Bapak Hartono dan Ibu Lestari',
        photo_url: PHOTOS[3] ?? null,
      },
    },
    events: [
      {
        id: 'akad',
        type: 'akad',
        start_at: '2028-06-10T01:00:00.000Z',
        end_at: null,
        venue: 'Pura Desa',
        address: 'Jalan Melati 1, Denpasar',
        maps_url: null,
      },
      {
        id: 'resepsi',
        type: 'resepsi',
        start_at: '2028-06-10T10:00:00.000Z',
        end_at: null,
        venue: 'Gedung Sasana Budaya',
        address: 'Jalan Kenanga 12, Denpasar',
        maps_url: null,
      },
    ],
    gallery: PHOTOS.map((url, order) => ({ url, caption: '', order })),
    stories: [
      {
        title: 'Pertama bertemu',
        date: '2022-03-01T00:00:00.000Z',
        body: 'Kami bertemu di bangku kuliah dan sejak itu selalu bersama.',
      },
    ],
    gift_accounts: [{ bank: 'BCA', account_no: '1234567890', account_name: 'Raka Pratama' }],
    gift_qris_url: null,
    settings: {
      primary_color: theme.defaults.primary_color,
      music_url: null,
      show_wishes: true,
    },
    watermark: false,
    guest: { name: 'Nama Tamu', group: null, pax_quota: 2 },
    wishes: [],
    og: { title: 'The Wedding of Raka & Sinta', image: null },
  }
}
