import { computed, shallowRef, useId, watch } from 'vue'
import type { Theme } from '@/api/types'
import { apiUrl } from '@/lib/media'
import type { ThemeDesign } from '@/lib/themeFiles'

const cache = new Map<string, Promise<string>>()

function load(path: string): Promise<string> {
  let request = cache.get(path)
  if (!request) {
    request = fetch(apiUrl(path)).then((res) => {
      if (!res.ok) throw new Error(`Theme file answered ${res.status}`)
      return res.text()
    })
    // A failed load must not stick: the next page tries again.
    request.catch(() => cache.delete(path))
    cache.set(path, request)
  }
  return request
}

type ThemeFiles = Pick<Theme, 'css_url' | 'html_url'>

/**
 * The stylesheet and layout of a theme. The stylesheet is limited to the element that carries
 * `data-theme-scope`, so a preview never restyles the dashboard around it.
 */
export function useThemeDesign(
  theme: () => ThemeFiles | null | undefined,
  /** A design that has not been saved yet, shown instead of the theme's own. */
  unsaved: () => ThemeDesign | null | undefined = () => null,
) {
  const scopeId = useId()
  const design = shallowRef<ThemeDesign>({ css: null, html: null })
  const loading = shallowRef(false)
  let latest = 0

  watch(
    [() => theme()?.css_url ?? null, () => theme()?.html_url ?? null, unsaved] as const,
    async ([cssUrl, htmlUrl, override]) => {
      // A newer theme may be picked while this one is loading.
      const turn = (latest += 1)
      if (override || (!cssUrl && !htmlUrl)) {
        design.value = override ?? { css: null, html: null }
        loading.value = false
        return
      }
      loading.value = true
      let loaded: ThemeDesign = { css: null, html: null }
      try {
        const [css, html] = await Promise.all([
          cssUrl ? load(cssUrl) : null,
          htmlUrl ? load(htmlUrl) : null,
        ])
        loaded = { css, html }
      } catch {
        // The invitation stays readable in the built-in look.
      }
      if (turn !== latest) return
      design.value = loaded
      loading.value = false
    },
    { immediate: true },
  )

  const styleSheet = computed(() =>
    design.value.css
      ? `@scope ([data-theme-scope="${scopeId}"]) {\n${design.value.css}\n}`
      : '',
  )
  const layout = computed(() => design.value.html)
  return { scopeId, styleSheet, layout, loading }
}
