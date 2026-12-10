const API_BASE = import.meta.env.VITE_API_BASE_URL ?? ''

/**
 * Where to load an uploaded file from. Some Indonesian networks block r2.dev, so those files
 * are read through the backend. Display only: what gets saved stays the original URL.
 */
export function mediaSrc(url: string): string {
  try {
    const { hostname, pathname } = new URL(url)
    return hostname.endsWith('.r2.dev') ? `${API_BASE}/api/v1/media${pathname}` : url
  } catch {
    return url
  }
}
