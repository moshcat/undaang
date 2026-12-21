import { type FunctionalComponent, h, type Slots, type VNodeChild } from 'vue'
import type { PublicInvitation } from '@/api/types'
import { formatDate } from '@/lib/format'
import { EVENT_TYPE_LABELS } from '@/lib/labels'
import { mediaSrc } from '@/lib/media'

/**
 * Layouts uploaded with a theme. The HTML is never put on the page: it is read into a tree, and
 * only the elements and attributes listed here are drawn. See themes/README.md.
 */
export const TEMPLATE_FEATURES = [
  'buka',
  'mempelai',
  'hitung-mundur',
  'acara',
  'galeri',
  'cerita',
  'amplop',
  'rsvp',
  'ucapan',
] as const

const PHOTO_COUNT = 12

const HTML_TAGS =
  'div section article header footer main nav aside h1 h2 h3 h4 h5 h6 p span a img figure figcaption ul ol li dl dt dd table thead tbody tr th td strong em b i u s small sup sub br hr blockquote q cite time mark abbr address'
const SVG_TAGS =
  'svg g path circle ellipse rect line polyline polygon text tspan textPath defs linearGradient radialGradient stop clipPath mask pattern'
const TAGS = new Set(`${HTML_TAGS} ${SVG_TAGS}`.split(' '))

const ATTRIBUTES = new Set(
  'class id title alt src href style role lang width height loading colspan rowspan viewBox preserveAspectRatio d fill fill-opacity fill-rule stroke stroke-width stroke-linecap stroke-linejoin stroke-dasharray stroke-opacity cx cy r rx ry x y x1 y1 x2 y2 dx dy points transform opacity offset stop-color stop-opacity gradientUnits gradientTransform patternUnits text-anchor font-size font-family letter-spacing startOffset clip-path mask'.split(
    ' ',
  ),
)

const PLACEHOLDER_RE = /\{\{\s*([a-z0-9_]+)\s*\}\}/g

type TemplateElement = {
  tag: string
  attrs: Record<string, string>
  children: TemplateNode[]
  feature?: string
  repeat?: string
  when?: string
}
export type TemplateNode = string | TemplateElement
export type Template = { cover: TemplateNode[]; body: TemplateNode[] }

type Values = Record<string, string>
export type TemplateData = { values: Values; lists: Record<string, Values[]>; flags: Set<string> }

function readNode(node: Node): TemplateNode[] {
  if (node.nodeType === Node.TEXT_NODE) return [node.textContent ?? '']
  if (!(node instanceof Element)) return []
  // Scripts, styles, frames and form fields disappear together with their content.
  if (!TAGS.has(node.localName)) return []

  const attrs: Record<string, string> = {}
  for (const { name, value } of node.attributes) {
    if (ATTRIBUTES.has(name) || name.startsWith('aria-')) attrs[name] = value
  }
  // Addresses inside a style could call other sites.
  if (attrs.style && /url\(|@import|expression/i.test(attrs.style)) delete attrs.style

  return [
    {
      tag: node.localName,
      attrs,
      children: [...node.childNodes].flatMap(readNode),
      feature: node.getAttribute('data-fitur') ?? undefined,
      repeat: node.getAttribute('data-ulang') ?? undefined,
      when: node.getAttribute('data-jika') ?? undefined,
    },
  ]
}

function hasFeature(nodes: TemplateNode[], feature: string): boolean {
  return nodes.some(
    (node) =>
      typeof node !== 'string' && (node.feature === feature || hasFeature(node.children, feature)),
  )
}

/** The first element is the cover; everything after it shows once the invitation is opened. */
export function parseTemplate(html: string): Template {
  const { body } = new DOMParser().parseFromString(html, 'text/html')
  const elements = [...body.children]
  const coverElement = elements[0]
  const cover = coverElement ? readNode(coverElement) : []
  if (!hasFeature(cover, 'buka')) {
    const button: TemplateElement = { tag: 'div', attrs: {}, children: [], feature: 'buka' }
    const root = cover[0]
    if (root && typeof root !== 'string') root.children.push(button)
    else cover.push(button)
  }
  return { cover, body: elements.slice(1).flatMap(readNode) }
}

function eventDay(iso: string | undefined) {
  if (!iso) return { tanggal: '', hari: '', tgl: '', bulan: '', tahun: '', jam: '' }
  const date = new Date(iso)
  const part = (options: Intl.DateTimeFormatOptions) => date.toLocaleDateString('id-ID', options)
  return {
    tanggal: formatDate(iso),
    hari: part({ weekday: 'long' }),
    tgl: part({ day: 'numeric' }),
    bulan: part({ month: 'long' }),
    tahun: part({ year: 'numeric' }),
    jam: date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
  }
}

/** Everything a layout may show, by the names designers use. */
export function templateData(invitation: PublicInvitation): TemplateData {
  const { groom, bride } = invitation.couple
  const gallery = [...invitation.gallery].sort((a, b) => a.order - b.order)
  const couplePhotos = [groom.photo_url, bride.photo_url].filter((url) => url !== null)
  const photos = gallery.length > 0 ? gallery.map((item) => item.url) : couplePhotos
  const pria = groom.nickname || groom.name || 'Mempelai Pria'
  const wanita = bride.nickname || bride.name || 'Mempelai Wanita'
  const first = invitation.events[0]

  const values: Values = {
    pria,
    wanita,
    pria_lengkap: groom.name || pria,
    wanita_lengkap: bride.name || wanita,
    pria_ortu: groom.parents,
    wanita_ortu: bride.parents,
    pria_inisial: ([...pria][0] ?? '').toUpperCase(),
    wanita_inisial: ([...wanita][0] ?? '').toUpperCase(),
    pria_foto: groom.photo_url ? mediaSrc(groom.photo_url) : '',
    wanita_foto: bride.photo_url ? mediaSrc(bride.photo_url) : '',
    tamu: invitation.guest?.name ?? '',
    nama_tempat: first?.venue ?? '',
    ...eventDay(first?.start_at),
  }
  for (let index = 0; index < PHOTO_COUNT; index += 1) {
    const url = photos.length > 0 ? photos[index % photos.length] : undefined
    values[`foto${index + 1}`] = url ? mediaSrc(url) : ''
  }

  const lists = {
    acara: invitation.events.map((event) => ({
      nama: EVENT_TYPE_LABELS[event.type as keyof typeof EVENT_TYPE_LABELS] ?? event.type,
      tempat: event.venue,
      alamat: event.address,
      peta: event.maps_url ?? '',
      ...eventDay(event.start_at),
    })),
    cerita: invitation.stories.map((story) => ({
      judul: story.title,
      isi: story.body,
      tanggal: story.date ? formatDate(story.date) : '',
    })),
    galeri: gallery.map((item) => ({ foto: mediaSrc(item.url), keterangan: item.caption })),
    amplop: invitation.gift_accounts.map((account) => ({
      bank: account.bank,
      nomor: account.account_no,
      pemilik: account.account_name,
    })),
  }

  const flags = new Set<string>()
  for (const [name, list] of Object.entries(lists)) if (list.length > 0) flags.add(name)
  if (invitation.gift_qris_url) flags.add('amplop')
  if (invitation.settings.show_wishes) flags.add('ucapan')
  return { values, lists, flags }
}

const LIST_FIELDS: Record<string, string[]> = {
  acara: ['nama', 'tempat', 'alamat', 'peta'],
  cerita: ['judul', 'isi'],
  galeri: ['foto', 'keterangan'],
  amplop: ['bank', 'nomor', 'pemilik'],
}
const VALUE_NAMES = [
  ...['', '_lengkap', '_ortu', '_inisial', '_foto'].flatMap((end) => [`pria${end}`, `wanita${end}`]),
  ...['tamu', 'nama_tempat', 'tanggal', 'hari', 'tgl', 'bulan', 'tahun', 'jam'],
  ...Array.from({ length: PHOTO_COUNT }, (_, index) => `foto${index + 1}`),
]

/** Names in a layout that nothing will fill in, usually typing mistakes. */
export function unknownTemplateNames(html: string): string[] {
  const known = new Set([...VALUE_NAMES, ...Object.values(LIST_FIELDS).flat()])
  const { body } = new DOMParser().parseFromString(html, 'text/html')
  const unknown = new Set<string>()
  for (const [match, name = ''] of html.matchAll(PLACEHOLDER_RE)) {
    if (!known.has(name)) unknown.add(match)
  }
  const check = (attribute: string, allowed: readonly string[]) => {
    for (const element of body.querySelectorAll(`[${attribute}]`)) {
      const name = element.getAttribute(attribute) ?? ''
      if (!allowed.includes(name)) unknown.add(`${attribute}="${name}"`)
    }
  }
  const listNames = Object.keys(LIST_FIELDS)
  check('data-fitur', TEMPLATE_FEATURES)
  check('data-ulang', listNames)
  check('data-jika', [...known, ...listNames, 'ucapan'])
  return [...unknown]
}

function fill(text: string, values: Values) {
  return text.replace(PLACEHOLDER_RE, (_, name: string) => values[name] ?? '')
}

function safeAttrs(node: TemplateElement, values: Values): Record<string, string> {
  const attrs: Record<string, string> = {}
  for (const [name, raw] of Object.entries(node.attrs)) {
    // A style takes no couple data, which could otherwise add rules of its own.
    const value = name === 'style' ? raw : fill(raw, values).trim()
    if (name === 'src' && !/^(data:image\/|https?:\/\/|\/api\/v1\/media\/)/i.test(value)) continue
    if (name === 'href' && !/^(https?:\/\/|mailto:|tel:|#)/i.test(value)) continue
    attrs[name] = value
  }
  if (node.tag === 'a' && attrs.href?.startsWith('http')) {
    attrs.target = '_blank'
    attrs.rel = 'noopener noreferrer'
  }
  return attrs
}

function drawNode(node: TemplateNode, data: TemplateData, slots: Slots): VNodeChild[] {
  if (typeof node === 'string') return [fill(node, data.values)]
  if (node.when && !data.flags.has(node.when) && !data.values[node.when]) return []

  if (node.repeat) {
    const { repeat, ...item } = node
    return (data.lists[repeat] ?? []).flatMap((values) =>
      drawNode(item, { ...data, values: { ...data.values, ...values } }, slots),
    )
  }

  const attrs = safeAttrs(node, data.values)
  if (node.tag === 'img' && !attrs.src) return []
  if (node.feature) {
    const content = slots[node.feature]?.()
    return [h(node.tag, { ...attrs, 'data-fitur': node.feature }, content)]
  }
  return [h(node.tag, attrs, node.children.flatMap((child) => drawNode(child, data, slots)))]
}

/** Draws part of a layout. A slot named after a feature fills the element marked for it. */
export const TemplateNodes: FunctionalComponent<{ nodes: TemplateNode[]; data: TemplateData }> = (
  props,
  { slots },
) => props.nodes.flatMap((node) => drawNode(node, props.data, slots))
TemplateNodes.props = ['nodes', 'data']
