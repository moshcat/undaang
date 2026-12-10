import { computed, shallowRef, useId, watch } from 'vue'
import { apiUrl } from '@/lib/media'

const cache = new Map<string, Promise<string>>()

function load(path: string): Promise<string> {
  let request = cache.get(path)
  if (!request) {
    request = fetch(apiUrl(path)).then((res) => {
      if (!res.ok) throw new Error(`Theme stylesheet answered ${res.status}`)
      return res.text()
    })
    // A failed load must not stick: the next page tries again.
    request.catch(() => cache.delete(path))
    cache.set(path, request)
  }
  return request
}

/**
 * The stylesheet of a theme, limited to the element that carries `data-theme-scope`, so a
 * preview never restyles the dashboard around it.
 */
export function useThemeCss(
  cssUrl: () => string | null | undefined,
  override: () => string | null | undefined = () => null,
) {
  const scopeId = useId()
  const css = shallowRef('')
  const loading = shallowRef(false)

  watch(
    [cssUrl, override],
    async ([path, text]) => {
      if (text || !path) {
        css.value = text ?? ''
        loading.value = false
        return
      }
      loading.value = true
      let loaded = ''
      try {
        loaded = await load(path)
      } catch {
        // The invitation stays readable in the built-in look.
      }
      // A newer theme may have been picked while this one was loading.
      if (path !== cssUrl() || override()) return
      css.value = loaded
      loading.value = false
    },
    { immediate: true },
  )

  const styleSheet = computed(() =>
    css.value ? `@scope ([data-theme-scope="${scopeId}"]) {\n${css.value}\n}` : '',
  )
  return { scopeId, styleSheet, loading }
}
