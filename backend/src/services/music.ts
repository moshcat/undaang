import { badGateway, serviceUnavailable } from '../lib/errors'

const RESULT_COUNT = 8
const TIMEOUT_MS = 20_000
const CACHE_TTL_MS = 60 * 60 * 1000
const CACHE_SIZE = 200
const VIDEO_ID_RE = /^[\w-]{11}$/

export type Song = { id: string; title: string; channel: string; duration: number | null }

type YtDlpEntry = {
  id?: string
  title?: string
  channel?: string | null
  uploader?: string | null
  duration?: number | null
  live_status?: string | null
}

const cache = new Map<string, { songs: Song[]; expiresAt: number }>()

export function clearSongCache() {
  cache.clear()
}

// Reads YouTube's result list only; yt-dlp never downloads the audio.
async function runYtDlp(query: string): Promise<YtDlpEntry[]> {
  let proc
  try {
    proc = Bun.spawn(
      [
        'yt-dlp',
        '--ignore-config',
        '--no-warnings',
        '--flat-playlist',
        '--dump-single-json',
        // The prefix also keeps a query that starts with a dash from being read as an option.
        `ytsearch${RESULT_COUNT}:${query}`,
      ],
      {
        stdin: 'ignore',
        stdout: 'pipe',
        stderr: 'ignore',
        timeout: TIMEOUT_MS,
        // The app's secrets are none of yt-dlp's business.
        env: { PATH: process.env.PATH, HOME: process.env.HOME, PYTHONIOENCODING: 'utf-8' },
      },
    )
  } catch (err) {
    console.error('yt-dlp could not be started', err)
    throw serviceUnavailable('Song search is not installed on the server')
  }
  const [output, exitCode] = await Promise.all([new Response(proc.stdout).text(), proc.exited])
  if (exitCode !== 0) {
    console.error('yt-dlp exited with', exitCode)
    throw badGateway('Song search failed')
  }
  try {
    return (JSON.parse(output) as { entries?: YtDlpEntry[] }).entries ?? []
  } catch {
    throw badGateway('Song search returned an unreadable answer')
  }
}

export async function searchSongs(query: string): Promise<Song[]> {
  const key = query.toLowerCase()
  const cached = cache.get(key)
  if (cached && cached.expiresAt > Date.now()) return cached.songs

  const songs: Song[] = []
  for (const entry of await runYtDlp(query)) {
    if (!entry.id || !VIDEO_ID_RE.test(entry.id) || !entry.title) continue
    if (entry.live_status === 'is_live' || entry.live_status === 'is_upcoming') continue
    songs.push({
      id: entry.id,
      title: entry.title,
      channel: entry.channel ?? entry.uploader ?? '',
      duration: entry.duration ?? null,
    })
  }

  cache.delete(key)
  if (cache.size >= CACHE_SIZE) cache.delete(cache.keys().next().value as string)
  cache.set(key, { songs, expiresAt: Date.now() + CACHE_TTL_MS })
  return songs
}
