import { type HydratedDocument, type InferSchemaType, Schema, model } from 'mongoose'

export const TIERS = ['free', 'basic', 'premium'] as const
export type Tier = (typeof TIERS)[number]

const themeSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    tier: { type: String, enum: TIERS, required: true },
    preview_url: { type: String, default: null },
    defaults: {
      primary_color: { type: String, default: '#000000' },
      font: { type: String, default: null },
    },
    // Can be large, so it is only read by the route that serves it.
    css: { type: String, default: null, select: false },
    css_updated_at: { type: Date, default: null },
    // A layout of the theme's own, in place of the app's sections.
    html: { type: String, default: null, select: false },
    html_updated_at: { type: Date, default: null },
    is_active: { type: Boolean, default: true },
  },
  { timestamps: true },
)

/** Where the theme's stylesheet is served. The version changes with it, so browsers may cache it. */
export function themeCssUrl(theme: { id?: string; css_updated_at?: Date | null }) {
  if (!theme.css_updated_at) return null
  return `/api/v1/themes/${theme.id}/css?v=${theme.css_updated_at.getTime()}`
}

/** Where the theme's layout is served, null when it uses the app's sections. */
export function themeHtmlUrl(theme: { id?: string; html_updated_at?: Date | null }) {
  if (!theme.html_updated_at) return null
  return `/api/v1/themes/${theme.id}/html?v=${theme.html_updated_at.getTime()}`
}

export type Theme = InferSchemaType<typeof themeSchema>
export type ThemeDoc = HydratedDocument<Theme>
export const ThemeModel = model('Theme', themeSchema)
