import { createRoute, z } from '@hono/zod-openapi'
import { conflict, notFound } from '../lib/errors'
import { createRouter } from '../lib/router'
import { requireAuth, requireRole } from '../middlewares/auth'
import { ThemeModel } from '../models'
import { type ThemeDoc, themeCssUrl, themeHtmlUrl } from '../models/theme'
import { dataOf, errors, json, objectId, tier } from '../schemas/common'
import { themeBody, themeSchema, themeUpdateBody } from '../schemas/theme'

function serializeTheme(theme: ThemeDoc) {
  const json = theme.toJSON() as Record<string, unknown>
  delete json.css
  delete json.css_updated_at
  delete json.html
  delete json.html_updated_at
  return {
    ...json,
    css_url: themeCssUrl(theme),
    html_url: themeHtmlUrl(theme),
  } as unknown as z.infer<typeof themeSchema>
}

/** Sets the version of the stylesheet and the layout whenever they are sent. */
function withVersions<T extends { css?: string | null; html?: string | null }>(body: T) {
  const now = new Date()
  return {
    ...body,
    ...(body.css !== undefined && { css_updated_at: body.css === null ? null : now }),
    ...(body.html !== undefined && { html_updated_at: body.html === null ? null : now }),
  }
}

const listThemes = createRoute({
  method: 'get',
  path: '/',
  tags: ['Themes'],
  summary: 'Active theme catalog',
  request: { query: z.object({ tier: tier.optional() }) },
  responses: { 200: json(dataOf(z.array(themeSchema)), 'Themes'), 400: errors[400] },
})

const themeCss = createRoute({
  method: 'get',
  path: '/{id}/css',
  tags: ['Themes'],
  summary: 'Stylesheet of a theme',
  request: { params: z.object({ id: objectId }), query: z.object({ v: z.string().optional() }) },
  responses: {
    200: { content: { 'text/css': { schema: z.string() } }, description: 'CSS' },
    404: errors[404],
  },
})

const themeHtml = createRoute({
  method: 'get',
  path: '/{id}/html',
  tags: ['Themes'],
  summary: 'Layout template of a theme',
  request: { params: z.object({ id: objectId }), query: z.object({ v: z.string().optional() }) },
  responses: {
    200: { content: { 'text/plain': { schema: z.string() } }, description: 'Template' },
    404: errors[404],
  },
})

export function themeRoutes() {
  return createRouter()
    .openapi(listThemes, async (c) => {
      const { tier } = c.req.valid('query')
      const themes = await ThemeModel.find({ is_active: true, ...(tier && { tier }) }).sort({
        tier: 1,
        name: 1,
      })
      return c.json({ data: themes.map(serializeTheme) }, 200)
    })
    .openapi(themeCss, async (c) => {
      const theme = await ThemeModel.findById(c.req.valid('param').id).select('+css')
      if (!theme?.css) throw notFound('This theme has no stylesheet')
      return c.body(theme.css, 200, {
        'Content-Type': 'text/css; charset=utf-8',
        // The URL carries a version, so a changed stylesheet has another address.
        'Cache-Control': 'public, max-age=31536000, immutable',
      })
    })
    .openapi(themeHtml, async (c) => {
      const theme = await ThemeModel.findById(c.req.valid('param').id).select('+html')
      if (!theme?.html) throw notFound('This theme has no layout')
      return c.body(theme.html, 200, {
        // Never as HTML: opened on its own it must not become a page of this site.
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'public, max-age=31536000, immutable',
      })
    })
}

const createTheme = createRoute({
  method: 'post',
  path: '/',
  tags: ['Admin'],
  summary: 'Add a theme to the catalog',
  security: [{ bearerAuth: [] }],
  middleware: [requireAuth, requireRole('admin')],
  request: { body: json(themeBody, 'Theme') },
  responses: {
    201: json(dataOf(themeSchema), 'Theme created'),
    400: errors[400],
    401: errors[401],
    403: errors[403],
    409: { description: 'Theme code already exists' },
  },
})

const updateTheme = createRoute({
  method: 'put',
  path: '/{id}',
  tags: ['Admin'],
  summary: 'Update a catalog theme',
  security: [{ bearerAuth: [] }],
  middleware: [requireAuth, requireRole('admin')],
  request: { params: z.object({ id: objectId }), body: json(themeUpdateBody, 'Fields to change') },
  responses: {
    200: json(dataOf(themeSchema), 'Theme updated'),
    400: errors[400],
    401: errors[401],
    403: errors[403],
    404: errors[404],
    409: { description: 'Theme code already exists' },
  },
})

export function adminThemeRoutes() {
  return createRouter()
    .openapi(createTheme, async (c) => {
      const body = c.req.valid('json')
      if (await ThemeModel.exists({ code: body.code })) throw conflict('Theme code already exists')
      const theme = await ThemeModel.create(withVersions(body))
      return c.json({ data: serializeTheme(theme) }, 201)
    })
    .openapi(updateTheme, async (c) => {
      const { id } = c.req.valid('param')
      const body = c.req.valid('json')
      if (body.code && (await ThemeModel.exists({ code: body.code, _id: { $ne: id } }))) {
        throw conflict('Theme code already exists')
      }
      const theme = await ThemeModel.findByIdAndUpdate(id, withVersions(body), {
        returnDocument: 'after',
        runValidators: true,
      })
      if (!theme) throw notFound('Theme not found')
      return c.json({ data: serializeTheme(theme) }, 200)
    })
}
