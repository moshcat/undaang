const VIDEO_ID_RE = /^[\w-]{11}$/
const API_SRC = 'https://www.youtube.com/iframe_api'
const PLAYING = 1
const BUFFERING = 3

/** The video id of a YouTube link, or null when the link is something else. */
export function youtubeId(link: string): string | null {
  let url: URL
  try {
    url = new URL(link.trim())
  } catch {
    return null
  }
  const host = url.hostname.replace(/^(www|m|music)\./, '')
  let id: string | null | undefined
  if (host === 'youtu.be') {
    id = url.pathname.split('/')[1]
  } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    id = url.searchParams.get('v') ?? /^\/(?:embed|shorts|live)\/([^/]+)/.exec(url.pathname)?.[1]
  }
  return id && VIDEO_ID_RE.test(id) ? id : null
}

/** One spelling per video, so a share link with tracking parameters is not saved as is. */
export function youtubeUrl(id: string): string {
  return `https://www.youtube.com/watch?v=${id}`
}

export type YouTubeLookup = { ok: true; title: string } | { ok: false; message: string }

/** Asks YouTube whether the video exists and may be played on other sites. */
export async function lookupYouTube(id: string): Promise<YouTubeLookup> {
  try {
    const query = new URLSearchParams({ url: youtubeUrl(id), format: 'json' })
    const res = await fetch(`https://www.youtube.com/oembed?${query}`)
    if (!res.ok) {
      return { ok: false, message: 'Video ini tidak ada atau tidak boleh diputar di luar YouTube.' }
    }
    const body = (await res.json()) as { title?: string }
    return { ok: true, title: body.title ?? 'Video YouTube' }
  } catch {
    return { ok: false, message: 'YouTube tidak bisa dihubungi. Periksa koneksi, lalu coba lagi.' }
  }
}

type Player = {
  playVideo(): void
  pauseVideo(): void
  mute(): void
  unMute(): void
  getPlayerState(): number
  destroy(): void
}
export type YouTubeMusic = { play(): void; pause(): void; destroy(): void }
type PlayerOptions = {
  videoId: string
  width: number
  height: number
  playerVars: Record<string, string | number>
  events: {
    onReady(): void
    onStateChange(event: { data: number }): void
    onError(): void
  }
}
type YouTubeApi = { Player: new (element: HTMLElement, options: PlayerOptions) => Player }

declare global {
  interface Window {
    YT?: Partial<YouTubeApi>
    onYouTubeIframeAPIReady?: () => void
  }
}

let apiPromise: Promise<YouTubeApi> | null = null

function loadApi(): Promise<YouTubeApi> {
  apiPromise ??= new Promise<YouTubeApi>((resolve, reject) => {
    window.onYouTubeIframeAPIReady = () => resolve(window.YT as YouTubeApi)
    const script = document.createElement('script')
    script.src = API_SRC
    script.onerror = () => {
      script.remove()
      // Lets the next click try again.
      apiPromise = null
      reject(new Error('YouTube could not be loaded'))
    }
    document.head.append(script)
  })
  return apiPromise
}

/**
 * Prepares a video that plays on repeat inside `host` and reports whether it is playing.
 * It starts muted and pauses as soon as it has loaded, so `play` answers a click at once.
 */
export async function createYouTubeMusic(
  host: HTMLElement,
  videoId: string,
  onPlaying: (playing: boolean) => void,
): Promise<YouTubeMusic> {
  const { Player } = await loadApi()
  // The API replaces this element with its iframe, so it must not be one that Vue owns.
  const target = document.createElement('div')
  host.append(target)
  let wanted = false

  return new Promise((resolve, reject) => {
    const player = new Player(target, {
      videoId,
      width: 200,
      height: 200,
      playerVars: { controls: 0, playsinline: 1, loop: 1, playlist: videoId },
      events: {
        onReady: () => {
          player.mute()
          player.playVideo()
          resolve({
            play() {
              wanted = true
              player.unMute()
              player.playVideo()
              // Still playing from the muted start, so no state change will follow.
              if (player.getPlayerState() === PLAYING) onPlaying(true)
            },
            pause: () => player.pauseVideo(),
            destroy: () => player.destroy(),
          })
        },
        onStateChange: ({ data }) => {
          if (!wanted) {
            if (data === PLAYING) player.pauseVideo()
            return
          }
          if (data !== BUFFERING) onPlaying(data === PLAYING)
        },
        onError: () => {
          onPlaying(false)
          reject(new Error('YouTube could not play this video'))
        },
      },
    })
  })
}
