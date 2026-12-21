<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { refDebounced } from '@vueuse/core'
import { useRoute, useRouter } from 'vue-router'
import type { AcceptableValue } from 'reka-ui'
import { toast } from 'vue-sonner'
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  DownloadIcon,
  FilterXIcon,
  LockIcon,
  MessageSquareTextIcon,
  SearchIcon,
  TriangleAlertIcon,
  UsersIcon,
} from '@lucide/vue'
import type { Attendance, Invitation, InvitationStats, Rsvp } from '@/api/types'
import { api, unwrap } from '@/api/client'
import { downloadRsvpCsv } from '@/api/download'
import { toUserMessage } from '@/api/errors'
import { usePaginatedQuery } from '@/composables/usePaginatedQuery'
import { usePlanError } from '@/composables/usePlanError'
import { formatNumber, relativeTime } from '@/lib/format'
import { invitationTitle } from '@/lib/invitation'
import { ATTENDANCE_LABELS } from '@/lib/labels'
import PageHeader from '@/components/PageHeader.vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

const ATTENDANCE_VALUES = ['hadir', 'tidak_hadir', 'ragu'] as const
type AttendanceFilter = (typeof ATTENDANCE_VALUES)[number]
const SORT_OPTIONS = [
  { value: '-createdAt', label: 'Terbaru' },
  { value: 'createdAt', label: 'Terlama' },
  { value: 'name', label: 'Nama A–Z' },
  { value: '-name', label: 'Nama Z–A' },
] as const
type RsvpSort = (typeof SORT_OPTIONS)[number]['value']
const DEFAULT_SORT: RsvpSort = '-createdAt'
const SUMMARY_KEYS: Attendance[] = ['hadir', 'tidak_hadir', 'ragu']

function isAttendance(value: unknown): value is AttendanceFilter {
  return typeof value === 'string' && (ATTENDANCE_VALUES as readonly string[]).includes(value)
}

function isRsvpSort(value: unknown): value is RsvpSort {
  return SORT_OPTIONS.some((option) => option.value === value)
}

const route = useRoute()
const router = useRouter()

const id = computed(() => (typeof route.params.id === 'string' ? route.params.id : ''))
const attendance = computed<AttendanceFilter | undefined>(() =>
  isAttendance(route.query.attendance) ? route.query.attendance : undefined,
)
const hidden = computed<'true' | 'false' | undefined>(() => {
  if (route.query.hidden === 'true' || route.query.hidden === 'false') return route.query.hidden
  return undefined
})
const sort = computed<RsvpSort>(() =>
  isRsvpSort(route.query.sort) ? route.query.sort : DEFAULT_SORT,
)
const q = computed(() => (typeof route.query.q === 'string' ? route.query.q.trim() : ''))

const search = shallowRef(q.value)
const debouncedSearch = refDebounced(search, 300)

watch(q, (value) => {
  if (value !== search.value) search.value = value
})

watch(debouncedSearch, (value) => {
  const next = value.trim()
  if (next === q.value) return
  void setQuery({ q: next || undefined }, true)
})

async function setQuery(patch: Record<string, string | undefined>, resetPage = false) {
  const query: Record<string, string> = {}
  for (const [key, value] of Object.entries(route.query)) {
    if (typeof value === 'string') query[key] = value
  }

  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) delete query[key]
    else query[key] = value
  }

  if (resetPage) delete query.page
  await router.push({ query })
}

function setAttendance(value: string | number) {
  const next = String(value)
  if (next !== 'all' && !isAttendance(next)) return
  void setQuery({ attendance: next === 'all' ? undefined : next }, true)
}

function setHiddenFilter(value: AcceptableValue) {
  const next = String(value)
  if (next !== 'all' && next !== 'true' && next !== 'false') return
  void setQuery({ hidden: next === 'all' ? undefined : next }, true)
}

function setSort(value: AcceptableValue) {
  if (!isRsvpSort(value)) return
  void setQuery({ sort: value === DEFAULT_SORT ? undefined : value }, true)
}

const hasFilters = computed(() => Boolean(q.value || attendance.value || hidden.value))

function clearFilters() {
  search.value = ''
  void setQuery({ q: undefined, attendance: undefined, hidden: undefined, page: undefined }, true)
}

const invitation = shallowRef<Invitation | null>(null)
const invitationError = shallowRef<unknown>(null)
const invitationErrorMessage = computed(() =>
  invitationError.value ? toUserMessage(invitationError.value) : '',
)
const pageDescription = computed(() =>
  invitation.value
    ? `Konfirmasi kehadiran dan ucapan untuk ${invitationTitle(invitation.value)}.`
    : 'Konfirmasi kehadiran dan buku ucapan tamu.',
)

const stats = shallowRef<InvitationStats | null>(null)
const statsLoading = shallowRef(false)
const statsError = shallowRef<string | null>(null)

const summary = computed(() =>
  SUMMARY_KEYS.map((key) => {
    const tone = ATTENDANCE_LABELS[key]
    const group = stats.value?.rsvps.by_attendance[key]
    return {
      key,
      label: tone.label,
      variant: tone.variant,
      class: tone.class,
      count: group?.count ?? 0,
      pax: group?.pax ?? 0,
    }
  }),
)

async function loadInvitation() {
  if (!id.value) return
  invitationError.value = null
  try {
    const { data } = await unwrap(
      api.GET('/api/v1/invitations/{id}', { params: { path: { id: id.value } } }),
    )
    invitation.value = data
  } catch (err) {
    invitation.value = null
    invitationError.value = err
  }
}

async function loadStats() {
  if (!id.value) return
  statsLoading.value = true
  statsError.value = null
  try {
    const { data } = await unwrap(
      api.GET('/api/v1/invitations/{id}/stats', { params: { path: { id: id.value } } }),
    )
    stats.value = data
  } catch (err) {
    stats.value = null
    statsError.value = toUserMessage(err)
  } finally {
    statsLoading.value = false
  }
}

watch(
  id,
  (value) => {
    if (!value) return
    void loadInvitation()
    void loadStats()
  },
  { immediate: true },
)

const { page, data, meta, loading, error, reload, goToPage } = usePaginatedQuery<Rsvp>({
  deps: () => [id.value, attendance.value, q.value, hidden.value, sort.value],
  fetcher: async (page, limit) => {
    const result = await unwrap(
      api.GET('/api/v1/invitations/{id}/rsvps', {
        params: {
          path: { id: id.value },
          query: {
            page,
            limit,
            attendance: attendance.value,
            q: q.value || undefined,
            hidden: hidden.value,
            sort: sort.value,
          },
        },
      }),
    )
    return { data: result.data, meta: result.meta }
  },
})

const pendingIds = ref(new Set<string>())

async function setVisible(rsvp: Rsvp, visible: boolean) {
  const nextHidden = !visible
  if (rsvp.is_hidden === nextHidden || pendingIds.value.has(rsvp.id)) return

  const previous = rsvp.is_hidden
  rsvp.is_hidden = nextHidden
  pendingIds.value.add(rsvp.id)

  try {
    const { data: updated } = await unwrap(
      api.PATCH('/api/v1/invitations/{id}/rsvps/{rsvpId}', {
        params: { path: { id: id.value, rsvpId: rsvp.id } },
        body: { is_hidden: nextHidden },
      }),
    )
    rsvp.is_hidden = updated.is_hidden
    // The card no longer matches an active visibility filter, so fetch the list again.
    if (hidden.value !== undefined) await reload()
  } catch (err) {
    rsvp.is_hidden = previous
    toast.error(toUserMessage(err))
  } finally {
    pendingIds.value.delete(rsvp.id)
  }
}

const exporting = shallowRef(false)
const { handlePlanError } = usePlanError()

async function exportCsv() {
  const current = invitation.value
  if (!current || exporting.value) return

  exporting.value = true
  try {
    await downloadRsvpCsv(current.id, `rsvp-${current.slug}.csv`)
  } catch (err) {
    if (handlePlanError(err, current.id)) return
    toast.error(toUserMessage(err))
  } finally {
    exporting.value = false
  }
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  const first = parts[0]?.charAt(0) ?? ''
  const last = parts.length > 1 ? (parts[parts.length - 1]?.charAt(0) ?? '') : ''
  return `${first}${last}`.toUpperCase() || '?'
}
</script>

<template>
  <PageHeader title="RSVP & Ucapan" :description="pageDescription">
    <template #actions>
      <template v-if="invitation">
        <TooltipProvider v-if="!invitation.limits.rsvp_export">
          <Tooltip>
            <TooltipTrigger as-child>
              <span tabindex="0" class="inline-flex">
                <Button variant="outline" disabled>
                  <LockIcon data-icon="inline-start" />
                  Ekspor CSV
                  <Badge variant="secondary">Premium</Badge>
                </Button>
              </span>
            </TooltipTrigger>
            <TooltipContent>
              Ekspor CSV tersedia di paket Premium. Upgrade untuk membuka fitur ini.
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>

        <Button v-else variant="outline" :disabled="exporting" @click="exportCsv">
          <Spinner v-if="exporting" />
          <DownloadIcon v-else data-icon="inline-start" />
          Ekspor CSV
        </Button>
      </template>
    </template>
  </PageHeader>

  <div class="flex flex-col gap-6">
    <Alert v-if="invitationError" variant="destructive">
      <TriangleAlertIcon aria-hidden="true" />
      <AlertTitle>Gagal memuat detail undangan</AlertTitle>
      <AlertDescription class="flex flex-col items-start gap-3">
        <p>{{ invitationErrorMessage }}</p>
        <Button variant="outline" size="sm" @click="loadInvitation">Coba lagi</Button>
      </AlertDescription>
    </Alert>

    <section aria-labelledby="rsvp-summary-title" class="flex flex-col gap-3">
      <h2 id="rsvp-summary-title" class="text-sm font-medium">Ringkasan kehadiran</h2>

      <div v-if="statsLoading" class="grid gap-4 sm:grid-cols-3" aria-busy="true">
        <p class="sr-only" role="status">Memuat ringkasan RSVP</p>
        <Skeleton v-for="n in 3" :key="n" class="h-28 rounded-4xl" />
      </div>

      <Alert v-else-if="statsError" variant="destructive">
        <TriangleAlertIcon aria-hidden="true" />
        <AlertTitle>Gagal memuat ringkasan</AlertTitle>
        <AlertDescription class="flex flex-col items-start gap-3">
          <p>{{ statsError }}</p>
          <Button variant="outline" size="sm" @click="loadStats">Coba lagi</Button>
        </AlertDescription>
      </Alert>

      <div v-else class="grid gap-4 sm:grid-cols-3">
        <Card v-for="item in summary" :key="item.key">
          <CardHeader>
            <CardDescription>{{ item.label }}</CardDescription>
            <CardTitle class="text-2xl font-semibold tabular-nums">
              {{ formatNumber(item.count) }}
            </CardTitle>
            <CardAction>
              <Badge :variant="item.variant" :class="item.class">
                {{ formatNumber(item.pax) }} orang
              </Badge>
            </CardAction>
          </CardHeader>
        </Card>
      </div>
    </section>

    <section class="flex flex-col gap-4">
      <Tabs :model-value="attendance ?? 'all'" @update:model-value="setAttendance">
        <div class="max-w-full overflow-x-auto pb-1">
          <TabsList aria-label="Filter kehadiran">
            <TabsTrigger value="all">Semua</TabsTrigger>
            <TabsTrigger value="hadir">Hadir</TabsTrigger>
            <TabsTrigger value="tidak_hadir">Tidak Hadir</TabsTrigger>
            <TabsTrigger value="ragu">Ragu</TabsTrigger>
          </TabsList>
        </div>
      </Tabs>

      <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
        <InputGroup class="sm:max-w-xs">
          <InputGroupAddon>
            <SearchIcon aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupInput
            v-model="search"
            type="search"
            placeholder="Cari nama tamu"
            aria-label="Cari nama tamu"
          />
        </InputGroup>

        <Select :model-value="hidden ?? 'all'" @update:model-value="setHiddenFilter">
          <SelectTrigger class="w-full sm:w-48" aria-label="Filter tampilan ucapan">
            <SelectValue placeholder="Semua ucapan" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="all">Semua ucapan</SelectItem>
              <SelectItem value="false">Ditampilkan</SelectItem>
              <SelectItem value="true">Disembunyikan</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>

        <Select :model-value="sort" @update:model-value="setSort">
          <SelectTrigger class="w-full sm:w-40" aria-label="Urutkan RSVP">
            <SelectValue placeholder="Urutkan" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem v-for="option in SORT_OPTIONS" :key="option.value" :value="option.value">
                {{ option.label }}
              </SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      <div v-if="loading" class="grid gap-4 md:grid-cols-2" aria-busy="true">
        <p class="sr-only" role="status">Memuat ucapan</p>
        <Skeleton v-for="n in 4" :key="n" class="h-52 rounded-4xl" />
      </div>

      <Alert v-else-if="error" variant="destructive">
        <TriangleAlertIcon aria-hidden="true" />
        <AlertTitle>Gagal memuat ucapan</AlertTitle>
        <AlertDescription class="flex flex-col items-start gap-3">
          <p>{{ error }}</p>
          <Button variant="outline" size="sm" @click="reload">Coba lagi</Button>
        </AlertDescription>
      </Alert>

      <Empty v-else-if="!data.length" class="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <MessageSquareTextIcon aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>
            {{ hasFilters ? 'Tidak ada ucapan yang cocok' : 'Belum ada ucapan' }}
          </EmptyTitle>
          <EmptyDescription>
            {{
              hasFilters
                ? 'Coba ubah kata kunci atau hapus filter yang aktif.'
                : 'Ucapan dari tamu akan muncul di sini setelah mereka mengisi RSVP.'
            }}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent v-if="hasFilters">
          <Button variant="outline" @click="clearFilters">
            <FilterXIcon data-icon="inline-start" />
            Hapus filter
          </Button>
        </EmptyContent>
      </Empty>

      <div v-else class="grid gap-4 md:grid-cols-2">
        <Card v-for="rsvp in data" :key="rsvp.id" class="flex flex-col">
          <CardHeader>
            <div class="flex items-start gap-3">
              <Avatar size="lg">
                <AvatarFallback>{{ initials(rsvp.name) }}</AvatarFallback>
              </Avatar>
              <div class="min-w-0 flex-1">
                <CardTitle class="truncate">{{ rsvp.name }}</CardTitle>
                <CardDescription>{{ relativeTime(rsvp.createdAt) }}</CardDescription>
              </div>
              <Badge
                :variant="ATTENDANCE_LABELS[rsvp.attendance].variant"
                :class="ATTENDANCE_LABELS[rsvp.attendance].class"
                class="shrink-0"
              >
                {{ ATTENDANCE_LABELS[rsvp.attendance].label }}
              </Badge>
            </div>
          </CardHeader>

          <CardContent class="flex-1">
            <p v-if="rsvp.message" class="text-sm break-words whitespace-pre-line">
              {{ rsvp.message }}
            </p>
            <p v-else class="text-sm text-muted-foreground italic">Tanpa pesan.</p>
          </CardContent>

          <CardFooter class="justify-between gap-3 border-t">
            <span class="flex items-center gap-1.5 text-sm text-muted-foreground">
              <UsersIcon class="size-4" aria-hidden="true" />
              {{ formatNumber(rsvp.pax) }} orang
            </span>
            <div class="flex items-center gap-2">
              <label
                :for="`rsvp-visible-${rsvp.id}`"
                class="text-xs text-muted-foreground select-none"
              >
                Tampilkan
              </label>
              <Switch
                :id="`rsvp-visible-${rsvp.id}`"
                :model-value="!rsvp.is_hidden"
                :disabled="pendingIds.has(rsvp.id)"
                @update:model-value="setVisible(rsvp, $event)"
              />
            </div>
          </CardFooter>
        </Card>
      </div>

      <div v-if="meta" class="flex flex-col gap-3">
        <p class="text-sm text-muted-foreground">
          {{
            data.length
              ? `Menampilkan ${formatNumber(data.length)} dari ${formatNumber(meta.total)} ucapan`
              : `${formatNumber(meta.total)} ucapan`
          }}
        </p>

        <Pagination
          v-if="meta.total_pages > 1"
          :page="page"
          :total="meta.total"
          :items-per-page="meta.limit"
          :sibling-count="1"
          show-edges
          @update:page="goToPage"
        >
          <PaginationContent v-slot="{ items }">
            <PaginationPrevious>
              <ChevronLeftIcon data-icon="inline-start" />
              <span class="hidden sm:block">Sebelumnya</span>
            </PaginationPrevious>
            <template v-for="(item, index) in items" :key="index">
              <PaginationEllipsis v-if="item.type === 'ellipsis'" />
              <PaginationItem v-else :value="item.value" :is-active="item.value === page" />
            </template>
            <PaginationNext>
              <span class="hidden sm:block">Berikutnya</span>
              <ChevronRightIcon data-icon="inline-end" />
            </PaginationNext>
          </PaginationContent>
        </Pagination>

        <p v-if="meta.total_pages > 1" class="text-center text-xs text-muted-foreground">
          Halaman {{ page }} dari {{ meta.total_pages }}
        </p>
      </div>
    </section>
  </div>
</template>
