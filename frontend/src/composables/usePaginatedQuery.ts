import type { PageMeta } from '@/api/types'
import { computed, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { toUserMessage } from '@/api/errors'

/** One page of a list endpoint: the same shape every `GET /…` list returns. */
export type PaginatedResult<T> = { data: T[]; meta: PageMeta }

export type UsePaginatedQueryOptions<T> = {
  fetcher: (page: number, limit: number) => Promise<PaginatedResult<T>>
  limit?: number
  /**
   * Extra reactive input the list depends on, such as a filter read from the route.
   * When it changes, the list is fetched again.
   */
  deps?: () => unknown
}

/**
 * List state kept in the URL: the current page lives in `?page=`, so refresh, back/forward and
 * shared links land on the same page. Callers get the same four states every list page needs.
 */
export function usePaginatedQuery<T>(options: UsePaginatedQueryOptions<T>) {
  const route = useRoute()
  const router = useRouter()
  const limit = options.limit ?? 12

  const data = ref<T[]>([])
  const meta = shallowRef<PageMeta | null>(null)
  const loading = shallowRef(false)
  const error = shallowRef<string | null>(null)

  const page = computed(() => {
    const raw = Number(route.query.page)
    return Number.isInteger(raw) && raw > 0 ? raw : 1
  })

  // Responses can arrive out of order when the user pages quickly; only the latest one wins.
  let latest = 0

  function goToPage(next: number) {
    const target = Math.max(1, Math.floor(next))
    if (target === page.value) return
    const query = { ...route.query }
    if (target === 1) delete query.page
    else query.page = String(target)
    void router.push({ query })
  }

  async function load() {
    const ticket = ++latest
    loading.value = true
    error.value = null

    try {
      const result = await options.fetcher(page.value, limit)
      if (ticket !== latest) return

      // Deleting the last row of the last page (or opening a stale ?page=99) leaves the
      // current page empty. Move to a page that exists instead of showing "no data".
      if (result.meta.total_pages > 0 && page.value > result.meta.total_pages) {
        data.value = []
        meta.value = result.meta
        goToPage(result.meta.total_pages)
        return
      }
      if (result.meta.total_pages === 0 && page.value > 1) {
        data.value = []
        meta.value = result.meta
        goToPage(1)
        return
      }

      data.value = result.data
      meta.value = result.meta
    } catch (err) {
      if (ticket !== latest) return
      data.value = []
      meta.value = null
      error.value = toUserMessage(err)
    } finally {
      if (ticket === latest) loading.value = false
    }
  }

  watch([page, () => options.deps?.()], load, { immediate: true })

  return { page, limit, data, meta, loading, error, reload: load, goToPage }
}
