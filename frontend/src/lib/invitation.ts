import type { Invitation } from '@/api/types'

/** "Groom & Bride" once names are filled, otherwise the slug the user created. */
export function invitationTitle(invitation: Pick<Invitation, 'slug' | 'couple'>): string {
  const groom = invitation.couple.groom.name.trim()
  const bride = invitation.couple.bride.name.trim()
  if (groom && bride) return `${groom} & ${bride}`
  return groom || bride || invitation.slug
}
