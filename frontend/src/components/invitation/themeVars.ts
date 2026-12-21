import type { PublicInvitation } from '@/api/types'
import { mediaSrc } from '@/lib/media'

export const THEME_PHOTO_COUNT = 4

function cssString(value: string) {
  return `"${value.replace(/["\\\n\r]/g, (char) => encodeURIComponent(char))}"`
}

function initial(person: PublicInvitation['couple']['groom']) {
  const first = [...(person.nickname || person.name).trim()][0] ?? ''
  return /\p{L}/u.test(first) ? first.toUpperCase() : ''
}

/** Photos and initials as CSS variables, for theme stylesheets to use. See themes/README.md. */
export function themeVars(invitation: PublicInvitation): Record<string, string> {
  const vars: Record<string, string> = {}

  const gallery = [...invitation.gallery].sort((a, b) => a.order - b.order).map((item) => item.url)
  const couple = [invitation.couple.groom.photo_url, invitation.couple.bride.photo_url]
  const photos = gallery.length > 0 ? gallery : couple.filter((url) => url !== null)
  if (photos.length > 0) {
    for (let index = 0; index < THEME_PHOTO_COUNT; index += 1) {
      const url = photos[index % photos.length] as string
      vars[`--photo-${index + 1}`] = `url(${cssString(mediaSrc(url))})`
    }
  }

  const groom = initial(invitation.couple.groom)
  const bride = initial(invitation.couple.bride)
  if (groom) vars['--initial-groom'] = cssString(groom)
  if (bride) vars['--initial-bride'] = cssString(bride)
  if (groom && bride) vars['--monogram'] = cssString(`${groom}&${bride}`)
  return vars
}
