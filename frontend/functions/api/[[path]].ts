type Context = { request: Request; env: { API_ORIGIN: string; PROXY_SECRET: string } }

/** Forwards /api/* to the backend, so the browser stays on one origin. */
export function onRequest({ request, env }: Context) {
  const { pathname, search } = new URL(request.url)
  const headers = new Headers(request.headers)
  // The backend sees this function's address, so the visitor's own is passed along for rate limits.
  headers.set('X-Client-IP', request.headers.get('CF-Connecting-IP') ?? '')
  headers.set('X-Proxy-Secret', env.PROXY_SECRET)
  return fetch(
    new Request(
      new URL(pathname + search, env.API_ORIGIN),
      new Request(request, { headers, redirect: 'manual' }),
    ),
  )
}
