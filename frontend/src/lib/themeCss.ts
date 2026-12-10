const MAX_CSS_LENGTH = 1_000_000

const ASSET_TYPES: Record<string, string> = {
  svg: 'image/svg+xml',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  woff2: 'font/woff2',
}

export const THEME_FILE_ACCEPT = ['.css', ...Object.keys(ASSET_TYPES).map((ext) => `.${ext}`)].join(
  ',',
)

const URL_RE = /url\(\s*(['"]?)([^'")]+)\1\s*\)/g

/** A problem with the uploaded files, worded for the admin. */
export class ThemeFileError extends Error {}

function extension(name: string) {
  return name.split('.').pop()?.toLowerCase() ?? ''
}

async function dataUri(file: File): Promise<string> {
  const type = ASSET_TYPES[extension(file.name)]
  const bytes = new Uint8Array(await file.arrayBuffer())
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return `data:${type};base64,${btoa(binary)}`
}

/** Joins one stylesheet and the images and fonts it names into a single stylesheet. */
export async function bundleThemeCss(files: File[]): Promise<string> {
  const sheets = files.filter((file) => extension(file.name) === 'css')
  const [sheet] = sheets
  if (!sheet || sheets.length > 1) throw new ThemeFileError('Pilih tepat satu file CSS.')

  const assets = new Map<string, File>()
  for (const file of files) {
    if (file === sheet) continue
    if (!ASSET_TYPES[extension(file.name)]) {
      throw new ThemeFileError(`${file.name} tidak didukung. Pakai gambar atau font WOFF2.`)
    }
    assets.set(file.name.toLowerCase(), file)
  }

  const css = (await sheet.text()).replace(/\/\*[\s\S]*?\*\//g, '').trim()
  if (/@import/i.test(css)) {
    throw new ThemeFileError('CSS tidak boleh memakai @import. Unggah font sebagai file WOFF2.')
  }

  const uris = new Map<string, string>()
  const missing = new Set<string>()
  for (const [, , target = ''] of css.matchAll(URL_RE)) {
    if (/^(data:|#)/i.test(target)) continue
    const file = assets.get(target.split('/').pop()?.toLowerCase() ?? '')
    if (file) uris.set(target, await dataUri(file))
    else missing.add(target)
  }
  if (missing.size > 0) {
    throw new ThemeFileError(`Ikut pilih file ini: ${[...missing].join(', ')}.`)
  }

  const bundled = css.replace(URL_RE, (match, _quote: string, target: string) => {
    const uri = uris.get(target)
    return uri ? `url("${uri}")` : match
  })
  if (bundled.length > MAX_CSS_LENGTH) {
    throw new ThemeFileError('CSS dan semua gambarnya maksimal 1 MB. Perkecil gambarnya.')
  }

  const parsed = new CSSStyleSheet()
  parsed.replaceSync(bundled)
  if (parsed.cssRules.length === 0) throw new ThemeFileError('File CSS ini tidak berisi aturan.')
  return bundled
}
