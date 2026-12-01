import type { BadgeVariants } from '@/components/ui/badge'
import type { Attendance, InvitationStatus, OrderStatus, Plan } from '@/api/types'

/**
 * Indonesian labels and Badge variants for backend enums. Display only:
 * what a plan allows comes from `invitation.limits` and is enforced by the backend.
 */
type Label = { label: string; variant: BadgeVariants['variant']; class?: string }

const TONE = {
  success: 'border-success/20 bg-success/10 text-success',
  warning: 'border-warning/20 bg-warning/10 text-warning',
  danger: 'border-destructive/20 bg-destructive/10 text-destructive',
} as const

export const PLAN_LABELS: Record<Plan, Label> = {
  free: { label: 'Gratis', variant: 'secondary' },
  basic: { label: 'Basic', variant: 'outline' },
  premium: { label: 'Premium', variant: 'default' },
}

export const INVITATION_STATUS_LABELS: Record<InvitationStatus, Label> = {
  draft: { label: 'Draft', variant: 'secondary' },
  published: { label: 'Terbit', variant: 'default' },
  suspended: { label: 'Ditangguhkan', variant: 'destructive' },
}

export const ATTENDANCE_LABELS: Record<Attendance, Label> = {
  hadir: { label: 'Hadir', variant: 'outline', class: TONE.success },
  tidak_hadir: { label: 'Tidak Hadir', variant: 'outline', class: TONE.danger },
  ragu: { label: 'Ragu', variant: 'outline', class: TONE.warning },
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, Label> = {
  pending: { label: 'Menunggu', variant: 'outline', class: TONE.warning },
  paid: { label: 'Lunas', variant: 'outline', class: TONE.success },
  expired: { label: 'Kedaluwarsa', variant: 'outline', class: TONE.danger },
  failed: { label: 'Gagal', variant: 'outline', class: TONE.danger },
}

export const EVENT_TYPE_LABELS = {
  akad: 'Akad Nikah',
  pemberkatan: 'Pemberkatan',
  resepsi: 'Resepsi',
} as const

/** Prices shown on the landing page. The real amount is always computed by the backend. */
export const PLAN_PRICES: Record<Plan, number> = { free: 0, basic: 49_000, premium: 99_000 }

export type PlanFeature = { label: string; included: boolean }

/**
 * Display copy for the landing pricing table, taken from the plan table in `docs/API.md`.
 * What a plan actually allows still comes from `invitation.limits`, enforced by the backend.
 */
export const PLAN_FEATURES: Record<Plan, readonly PlanFeature[]> = {
  free: [
    { label: 'Tema gratis', included: true },
    { label: 'Kuota 50 tamu', included: true },
    { label: '6 foto galeri', included: true },
    { label: 'Tanpa watermark', included: false },
    { label: 'Musik dan amplop digital', included: false },
    { label: 'Impor CSV dan ekspor RSVP', included: false },
    { label: 'Aktif 30 hari', included: true },
  ],
  basic: [
    { label: 'Tema gratis dan basic', included: true },
    { label: 'Kuota 300 tamu', included: true },
    { label: '20 foto galeri', included: true },
    { label: 'Tanpa watermark', included: true },
    { label: 'Musik dan amplop digital', included: true },
    { label: 'Impor CSV dan ekspor RSVP', included: false },
    { label: 'Aktif 180 hari', included: true },
  ],
  premium: [
    { label: 'Semua tema', included: true },
    { label: 'Kuota 1.000 tamu', included: true },
    { label: '50 foto galeri', included: true },
    { label: 'Tanpa watermark', included: true },
    { label: 'Musik dan amplop digital', included: true },
    { label: 'Impor CSV dan ekspor RSVP', included: true },
    { label: 'Aktif 365 hari', included: true },
  ],
}
