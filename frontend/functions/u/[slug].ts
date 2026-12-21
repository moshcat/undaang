import { withOpenGraph } from '../../open-graph.ts'

type Context = {
  request: Request
  env: { API_ORIGIN: string; ASSETS: { fetch(input: URL): Promise<Response> } }
}

/** Serves the app with the invitation's Open Graph tags, which WhatsApp reads without JavaScript. */
export async function onRequestGet({ request, env }: Context) {
  const { pathname } = new URL(request.url)
  const page = await env.ASSETS.fetch(new URL('/', request.url))
  const html = await withOpenGraph(await page.text(), pathname, env.API_ORIGIN)
  return new Response(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' },
  })
}
