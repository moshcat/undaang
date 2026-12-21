export const INVITATION_PATH = /^\/u\/([a-z0-9-]+)\/?$/i
const DESCRIPTION = 'Buka undangan pernikahan kami dan konfirmasi kehadiran Anda.'

const ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (char) => ESCAPES[char] ?? char)
}

type OpenGraph = { title: string; image: string | null }

async function fetchOpenGraph(api: string, slug: string): Promise<OpenGraph | null> {
  try {
    const res = await fetch(`${api}/api/v1/public/invitations/${encodeURIComponent(slug)}/og`, {
      signal: AbortSignal.timeout(3000),
    })
    if (!res.ok) return null
    const body = (await res.json()) as { data: OpenGraph }
    return body.data
  } catch {
    return null
  }
}

/** Adds the Open Graph tags when the URL is an invitation, otherwise returns the HTML unchanged. */
export async function withOpenGraph(html: string, url: string | undefined, api: string) {
  const slug = INVITATION_PATH.exec((url ?? '').split('?')[0] ?? '')?.[1]
  if (!slug) return html
  const og = await fetchOpenGraph(api, slug)
  if (!og) return html

  const tags: [string, string][] = [
    ['og:type', 'website'],
    ['og:site_name', 'undaang'],
    ['og:title', og.title],
    ['og:description', DESCRIPTION],
  ]
  if (og.image) tags.push(['og:image', og.image])
  const meta = tags
    .map(
      ([property, content]) => `<meta property="${property}" content="${escapeHtml(content)}" />`,
    )
    .join('\n    ')
  // A function keeps `$` in a title from being read as a replacement pattern.
  return html.replace('</head>', () => `  ${meta}\n  </head>`)
}
