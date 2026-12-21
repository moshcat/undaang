import type { Invitation, PublicInvitation, Theme } from '@/api/types'

/** Map the owner-facing invitation into the shape the public renderer expects. */
export function toPreview(invitation: Invitation, theme: Theme | undefined): PublicInvitation {
  const gallery = invitation.gallery.slice(0, invitation.limits.gallery_limit)
  const groom = invitation.couple.groom
  const bride = invitation.couple.bride
  const coupleTitle = [groom.nickname || groom.name, bride.nickname || bride.name]
    .filter(Boolean)
    .join(' & ')

  return {
    slug: invitation.slug,
    theme: theme
      ? {
          code: theme.code,
          name: theme.name,
          defaults: theme.defaults,
          css_url: theme.css_url,
          html_url: theme.html_url,
        }
      : null,
    couple: invitation.couple,
    events: invitation.events,
    gallery,
    stories: invitation.stories,
    gift_accounts: invitation.limits.gift_accounts ? invitation.gift_accounts : [],
    gift_qris_url: invitation.limits.gift_accounts ? invitation.gift_qris_url : null,
    settings: invitation.settings,
    watermark: invitation.limits.watermark,
    guest: { name: 'Nama Tamu', group: null, pax_quota: 2 },
    wishes: [],
    og: {
      title: coupleTitle ? `The Wedding of ${coupleTitle}` : 'Undangan Pernikahan',
      image: gallery[0]?.url ?? groom.photo_url ?? bride.photo_url ?? null,
    },
  }
}
