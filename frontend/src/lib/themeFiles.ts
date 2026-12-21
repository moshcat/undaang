import { unknownTemplateNames } from '@/components/invitation/template'

const MAX_LENGTH = 1_000_000

/** What an admin uploads as the look of a theme. */
export type ThemeDesign = { css: string | null; html: string | null }

const ASSET_TYPES: Record<string, string> = {
  svg: 'image/svg+xml',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  woff2: 'font/woff2',
}

export const THEME_FILE_ACCEPT = ['.css', '.html', ...Object.keys(ASSET_TYPES).map((ext) => `.${ext}`)].join(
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

class Assets {
  private files = new Map<string, File>()
  private uris = new Map<string, string>()
  private missing = new Set<string>()

  add(file: File) {
    this.files.set(file.name.toLowerCase(), file)
  }

  /** The file an address names, as a data URI. Remembers the ones that were not uploaded. */
  async load(address: string): Promise<string | undefined> {
    const known = this.uris.get(address)
    if (known) return known
    const file = this.files.get(address.split('/').pop()?.toLowerCase() ?? '')
    if (!file) {
      this.missing.add(address)
      return undefined
    }
    const uri = await dataUri(file)
    this.uris.set(address, uri)
    return uri
  }

  get(address: string) {
    return this.uris.get(address)
  }

  assertComplete() {
    if (this.missing.size === 0) return
    throw new ThemeFileError(`Ikut pilih file ini: ${[...this.missing].join(', ')}.`)
  }
}

async function bundleCss(source: string, assets: Assets): Promise<string> {
  const css = source.replace(/\/\*[\s\S]*?\*\//g, '').trim()
  if (/@import/i.test(css)) {
    throw new ThemeFileError('CSS tidak boleh memakai @import. Unggah font sebagai file WOFF2.')
  }
  for (const [, , target = ''] of css.matchAll(URL_RE)) {
    if (!/^(data:|#)/i.test(target)) await assets.load(target)
  }
  const bundled = css.replace(URL_RE, (match, _quote: string, target: string) => {
    const uri = assets.get(target)
    return uri ? `url("${uri}")` : match
  })
  const parsed = new CSSStyleSheet()
  parsed.replaceSync(bundled)
  if (parsed.cssRules.length === 0) throw new ThemeFileError('File CSS ini tidak berisi aturan.')
  return bundled
}

const FORBIDDEN_TAGS = 'script, iframe, object, embed, link, meta, base, form, style'

async function bundleHtml(source: string, assets: Assets): Promise<string> {
  const { head, body } = new DOMParser().parseFromString(source, 'text/html')
  if ([...head.querySelectorAll('style'), ...body.querySelectorAll('style')].length > 0) {
    throw new ThemeFileError('Pindahkan isi <style> di HTML ke file CSS.')
  }
  for (const element of body.querySelectorAll(FORBIDDEN_TAGS)) element.remove()
  for (const element of body.querySelectorAll('*')) {
    for (const { name, value } of [...element.attributes]) {
      if (/^on/i.test(name) || /javascript:/i.test(value)) element.removeAttribute(name)
    }
  }
  const comments = body.ownerDocument.createNodeIterator(body, NodeFilter.SHOW_COMMENT)
  for (let node = comments.nextNode(); node; node = comments.nextNode()) {
    ;(node as Comment).remove()
  }
  for (const image of body.querySelectorAll('img[src]')) {
    const src = image.getAttribute('src') ?? ''
    if (src.includes('{{') || src.startsWith('data:')) continue
    const uri = await assets.load(src)
    if (uri) image.setAttribute('src', uri)
  }

  const html = body.innerHTML.trim()
  if (body.children.length < 2) {
    throw new ThemeFileError('HTML butuh minimal dua bagian: sampul, lalu isi undangan.')
  }
  if (!body.querySelector('[data-fitur="rsvp"]')) {
    throw new ThemeFileError('HTML belum punya formulir RSVP. Tambahkan <div data-fitur="rsvp"></div>.')
  }
  const unknown = unknownTemplateNames(html)
  if (unknown.length > 0) throw new ThemeFileError(`Nama ini tidak dikenal: ${unknown.join(', ')}.`)
  return html
}

/** Turns the uploaded files into one stylesheet and one layout that need nothing else. */
export async function bundleThemeFiles(files: File[]): Promise<ThemeDesign> {
  const sheets = files.filter((file) => extension(file.name) === 'css')
  const layouts = files.filter((file) => /^html?$/.test(extension(file.name)))
  const [sheet] = sheets
  const [layout] = layouts
  if (!sheet && !layout) throw new ThemeFileError('Pilih file CSS atau HTML temanya.')
  if (sheets.length > 1 || layouts.length > 1) {
    throw new ThemeFileError('Pilih paling banyak satu file CSS dan satu file HTML.')
  }

  const assets = new Assets()
  for (const file of files) {
    if (file === sheet || file === layout) continue
    if (!ASSET_TYPES[extension(file.name)]) {
      throw new ThemeFileError(`${file.name} tidak didukung. Pakai gambar atau font WOFF2.`)
    }
    assets.add(file)
  }

  const css = sheet ? await bundleCss(await sheet.text(), assets) : null
  const html = layout ? await bundleHtml(await layout.text(), assets) : null
  assets.assertComplete()
  if ((css?.length ?? 0) > MAX_LENGTH || (html?.length ?? 0) > MAX_LENGTH) {
    throw new ThemeFileError('CSS atau HTML beserta gambarnya maksimal 1 MB. Perkecil gambarnya.')
  }
  return { css, html }
}
