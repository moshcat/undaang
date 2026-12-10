import { z } from '@hono/zod-openapi'
import { hexColor, tier } from './common'

export const themeSchema = z
  .object({
    id: z.string(),
    code: z.string(),
    name: z.string(),
    tier,
    preview_url: z.string().nullable(),
    defaults: z.object({ primary_color: z.string(), font: z.string().nullable() }),
    css_url: z
      .string()
      .nullable()
      .openapi({ description: 'Path of the stylesheet, null for a built-in look' }),
    is_active: z.boolean(),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  })
  .openapi('Theme')

const MAX_CSS_LENGTH = 1_000_000

// Everything a theme needs travels inside its stylesheet, so a visit never calls another site.
const themeCss = z
  .string()
  .trim()
  .min(1)
  .max(MAX_CSS_LENGTH)
  .refine((css) => !/@import/i.test(css), 'Must not use @import')
  .refine((css) => !/<\/style/i.test(css), 'Must not contain HTML')
  .refine(
    (css) => !/url\(\s*['"]?(?!\s*['"]?(?:data:|#))/i.test(css),
    'Images and fonts must be embedded as data URIs',
  )

export const themeBody = z
  .object({
    code: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase words joined by dashes')
      .max(50),
    name: z.string().trim().min(1).max(100),
    tier,
    preview_url: z.url().nullable().optional(),
    defaults: z
      .object({ primary_color: hexColor, font: z.string().trim().max(100).nullable().optional() })
      .optional(),
    css: themeCss.nullable().optional().openapi({ description: 'Null removes the stylesheet' }),
    is_active: z.boolean().optional(),
  })
  .openapi('ThemeBody')

export const themeUpdateBody = themeBody.partial().openapi('ThemeUpdateBody')
