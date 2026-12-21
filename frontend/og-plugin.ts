import { readFile } from 'node:fs/promises'
import path from 'node:path'
import type { Plugin } from 'vite'
import { INVITATION_PATH, withOpenGraph } from './open-graph.ts'

/**
 * WhatsApp does not run JavaScript, so the Open Graph tags of /u/:slug have to be in the HTML.
 * Covers both `vite dev` and `vite preview`.
 */
export function openGraphPlugin(api: string): Plugin {
  let outDir = 'dist'
  return {
    name: 'undaang-open-graph',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
    },
    transformIndexHtml(html, ctx) {
      return ctx.server ? withOpenGraph(html, ctx.originalUrl, api) : html
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        const pathname = (req.url ?? '').split('?')[0] ?? ''
        if (req.method !== 'GET' || !INVITATION_PATH.test(pathname)) return next()
        readFile(path.join(outDir, 'index.html'), 'utf8')
          .then((html) => withOpenGraph(html, req.url, api))
          .then((html) => {
            res.setHeader('Content-Type', 'text/html; charset=utf-8')
            res.end(html)
          })
          .catch(next)
      })
    },
  }
}
