<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'
import { refDebounced, useClipboard } from '@vueuse/core'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import type { AcceptableValue } from 'reka-ui'
import { toast } from 'vue-sonner'
import {
  ArrowLeftIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CopyIcon,
  FilterXIcon,
  LinkIcon,
  LockIcon,
  MessageCircleIcon,
  MoreVerticalIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  Trash2Icon,
  TriangleAlertIcon,
  UploadIcon,
  UsersIcon,
} from '@lucide/vue'
import type { Guest, Invitation, InvitationStats, PageMeta } from '@/api/types'
import { ApiError, toUserMessage } from '@/api/errors'
import { api, unwrap } from '@/api/client'
import { formatNumber, relativeTime } from '@/lib/format'
import { invitationTitle } from '@/lib/invitation'
import { ATTENDANCE_LABELS } from '@/lib/labels'
import { toWhatsAppNumber } from '@/lib/phone'
import PageHeader from '@/components/PageHeader.vue'
import GuestFormSheet from '@/components/guests/GuestFormSheet.vue'
import GuestQuotaCard from '@/components/guests/GuestQuotaCard.vue'
import ImportGuestsDialog from '@/components/guests/ImportGuestsDialog.vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { Input } from '@/components/ui/input'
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

const SORT_OPTIONS = [
  { value: '-createdAt', label: 'Terbaru' },
  { value: 'createdAt', label: 'Terlama' },
  { value: 'name', label: 'Nama A–Z' },
  { value: '-name', label: 'Nama Z–A' },
  { value: '-opened_at', label: 'Baru dibuka' },
  { value: 'opened_at', label: 'Lama dibuka' },
] as const

type GuestSort = (typeof SORT_OPTIONS)[number]['value']
type OpenedFilter = 'true' | 'false'

const SORT_VALUES = SORT_OPTIONS.map((option) => option.value)
const DEFAULT_SORT: GuestSort = '-createdAt'
const LIMIT_OPTIONS = [10, 20, 50, 100] as const
const DEFAULT_LIMIT = 20

function isGuestSort(value: unknown): value is GuestSort {
  return typeof value === 'string' && (SORT_VALUES as readonly string[]).includes(value)
}

const route = useRoute()
const router = useRouter()

const id = computed(() => (typeof route.params.id === 'string' ? route.params.id : ''))
const q = computed(() => (typeof route.query.q === 'string' ? route.query.q.trim() : ''))
const group = computed(() =>
  typeof route.query.group === 'string' ? route.query.group.trim() : '',
)
const opened = computed<OpenedFilter | undefined>(() => {
  if (route.query.opened === 'true' || route.query.opened === 'false') return route.query.opened
  return undefined
})
const responded = computed<OpenedFilter | undefined>(() => {
  const value = route.query.responded
  return value === 'true' || value === 'false' ? value : undefined
})
const sort = computed<GuestSort>(() =>
  isGuestSort(route.query.sort) ? route.query.sort : DEFAULT_SORT,
)
const limit = computed(() => {
  const raw = Number(route.query.limit)
  return (LIMIT_OPTIONS as readonly number[]).includes(raw) ? raw : DEFAULT_LIMIT
})
const page = computed(() => {
  const raw = Number(route.query.page)
  return Number.isInteger(raw) && raw > 0 ? raw : 1
})

const search = shallowRef(q.value)
const groupFilter = shallowRef(group.value)
const debouncedSearch = refDebounced(search, 300)
const debouncedGroup = refDebounced(groupFilter, 300)

watch(q, (value) => {
  if (value !== search.value) search.value = value
})

watch(group, (value) => {
  if (value !== groupFilter.value) groupFilter.value = value
})

watch(debouncedSearch, (value) => {
  const next = value.trim()
  if (next === q.value) return
  void setQuery({ q: next || undefined }, true)
})

watch(debouncedGroup, (value) => {
  const next = value.trim()
  if (next === group.value) return
  void setQuery({ group: next || undefined }, true)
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

function setPage(next: number) {
  const target = Math.max(1, Math.floor(next))
  void setQuery({ page: target === 1 ? undefined : String(target) })
}

function setOpened(value: AcceptableValue) {
  const next = String(value)
  if (next !== 'all' && next !== 'true' && next !== 'false') return
  void setQuery({ opened: next === 'all' ? undefined : next }, true)
}

function setResponded(value: AcceptableValue) {
  const next = String(value)
  if (next !== 'all' && next !== 'true' && next !== 'false') return
  void setQuery({ responded: next === 'all' ? undefined : next }, true)
}

function setSort(value: AcceptableValue) {
  const next = String(value)
  if (!isGuestSort(next)) return
  void setQuery({ sort: next }, true)
}

function setLimit(value: AcceptableValue) {
  const next = Number(value)
  if (!(LIMIT_OPTIONS as readonly number[]).includes(next)) return
  void setQuery({ limit: String(next) }, true)
}

function clearFilters() {
  search.value = ''
  groupFilter.value = ''
  void setQuery(
    {
      q: undefined,
      group: undefined,
      opened: undefined,
      responded: undefined,
      sort: undefined,
      page: undefined,
    },
    true,
  )
}

const hasFilters = computed(() =>
  Boolean(q.value || group.value || opened.value || responded.value),
)

const invitation = shallowRef<Invitation | null>(null)
const invitationLoading = shallowRef(false)
const invitationError = shallowRef<unknown>(null)

const invitationErrorMessage = computed(() =>
  invitationError.value ? toUserMessage(invitationError.value) : '',
)
const invitationErrorTitle = computed(() => {
  if (invitationError.value instanceof ApiError && invitationError.value.code === 'NOT_FOUND') {
    return 'Undangan tidak ditemukan'
  }
  if (invitationError.value instanceof ApiError && invitationError.value.code === 'FORBIDDEN') {
    return 'Kamu tidak punya akses'
  }
  return 'Gagal memuat undangan'
})
const pageDescription = computed(() =>
  invitation.value
    ? `Tamu untuk ${invitationTitle(invitation.value)}.`
    : 'Kelola tamu dan tautan undangan personal.',
)

const stats = shallowRef<InvitationStats | null>(null)
const statsLoading = shallowRef(false)
const statsError = shallowRef<string | null>(null)

const guests = shallowRef<Guest[]>([])
const meta = shallowRef<PageMeta | null>(null)
const listLoading = shallowRef(false)
const listError = shallowRef<string | null>(null)

let listTicket = 0

async function loadInvitation() {
  if (!id.value) return
  invitationLoading.value = true
  invitationError.value = null
  try {
    const { data } = await unwrap(
      api.GET('/api/v1/invitations/{id}', { params: { path: { id: id.value } } }),
    )
    invitation.value = data
  } catch (err) {
    invitation.value = null
    invitationError.value = err
  } finally {
    invitationLoading.value = false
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

async function loadGuests() {
  if (!id.value) return

  const ticket = ++listTicket
  listLoading.value = true
  listError.value = null

  try {
    const result = await unwrap(
      api.GET('/api/v1/invitations/{id}/guests', {
        params: {
          path: { id: id.value },
          query: {
            page: page.value,
            limit: limit.value,
            q: q.value || undefined,
            group: group.value || undefined,
            opened: opened.value,
            responded: responded.value,
            sort: sort.value,
          },
        },
      }),
    )

    if (ticket !== listTicket) return

    // A stale ?page= or deleting the last row of the page should not leave an empty table.
    if (result.meta.total_pages > 0 && page.value > result.meta.total_pages) {
      guests.value = []
      meta.value = result.meta
      setPage(result.meta.total_pages)
      return
    }
    if (result.meta.total_pages === 0 && page.value > 1) {
      guests.value = []
      meta.value = result.meta
      setPage(1)
      return
    }

    guests.value = result.data
    meta.value = result.meta
  } catch (err) {
    if (ticket !== listTicket) return
    guests.value = []
    meta.value = null
    listError.value = toUserMessage(err)
  } finally {
    if (ticket === listTicket) listLoading.value = false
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

watch([id, page, limit, q, group, opened, responded, sort], () => void loadGuests(), {
  immediate: true,
})

function reloadPage() {
  void loadInvitation()
  void loadStats()
}

const sheetOpen = shallowRef(false)
const editingGuest = shallowRef<Guest | null>(null)

function openAdd() {
  editingGuest.value = null
  sheetOpen.value = true
}

function openEdit(guest: Guest) {
  editingGuest.value = guest
  sheetOpen.value = true
}

function handleSheetOpenChange(open: boolean) {
  sheetOpen.value = open
}

async function handleSaved() {
  const wasEditing = editingGuest.value !== null
  sheetOpen.value = false
  editingGuest.value = null

  if (!wasEditing && page.value !== 1) setPage(1)
  else await loadGuests()

  await loadStats()
}

const importOpen = shallowRef(false)

async function handleImported() {
  importOpen.value = false
  if (page.value !== 1) setPage(1)
  else await loadGuests()
  await loadStats()
}

const deleteOpen = shallowRef(false)
const deleteTarget = shallowRef<Guest | null>(null)
const deleting = shallowRef(false)

function askDelete(guest: Guest) {
  deleteTarget.value = guest
  deleteOpen.value = true
}

async function confirmDelete() {
  const target = deleteTarget.value
  if (!target) return

  deleting.value = true
  try {
    await unwrap(
      api.DELETE('/api/v1/invitations/{id}/guests/{guestId}', {
        params: { path: { id: id.value, guestId: target.id } },
      }),
    )
    toast.success(`Tamu “${target.name}” dihapus`)
    deleteOpen.value = false
    deleteTarget.value = null
    await loadGuests()
    await loadStats()
  } catch (err) {
    toast.error(toUserMessage(err))
  } finally {
    deleting.value = false
  }
}

const { copy, isSupported } = useClipboard({ legacy: true })

async function copyText(text: string, success: string) {
  if (!isSupported.value) {
    toast.error('Browser ini tidak mengizinkan salin otomatis. Salin teks secara manual.')
    return
  }
  await copy(text)
  toast.success(success)
}

function copyGuestLink(guest: Guest) {
  void copyText(guest.personal_url, `Tautan untuk ${guest.name} disalin`)
}

function copyGuestText(guest: Guest) {
  void copyText(guest.share_text, `Teks undangan untuk ${guest.name} disalin`)
}

function whatsappUrl(guest: Guest) {
  const digits = toWhatsAppNumber(guest.phone)
  const text = encodeURIComponent(guest.share_text)
  return digits ? `https://wa.me/${digits}?text=${text}` : `https://wa.me/?text=${text}`
}
</script>

<template>
  <PageHeader title="Daftar Tamu" :description="pageDescription">
    <template #actions>
      <template v-if="invitation">
        <TooltipProvider v-if="!invitation.limits.csv_import">
          <Tooltip>
            <TooltipTrigger as-child>
              <span tabindex="0" class="inline-flex">
                <Button variant="outline" disabled>
                  <LockIcon data-icon="inline-start" />
                  Impor CSV
                  <Badge variant="secondary">Premium</Badge>
                </Button>
              </span>
            </TooltipTrigger>
            <TooltipContent>
              Impor CSV tersedia di paket Premium. Upgrade untuk membuka fitur ini.
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>

        <Button v-else variant="outline" @click="importOpen = true">
          <UploadIcon data-icon="inline-start" />
          Impor CSV
        </Button>

        <Button @click="openAdd">
          <PlusIcon data-icon="inline-start" />
          Tambah Tamu
        </Button>
      </template>
    </template>
  </PageHeader>

  <div v-if="invitationLoading" class="flex flex-col gap-6" aria-busy="true">
    <p class="sr-only" role="status">Memuat data tamu</p>
    <Skeleton class="h-32 rounded-4xl" />
    <Skeleton class="h-12 w-full rounded-3xl" />
    <Skeleton class="h-96 rounded-4xl" />
  </div>

  <Alert v-else-if="invitationError" variant="destructive">
    <TriangleAlertIcon aria-hidden="true" />
    <AlertTitle>{{ invitationErrorTitle }}</AlertTitle>
    <AlertDescription class="flex flex-col items-start gap-3">
      <p>{{ invitationErrorMessage }}</p>
      <div class="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" as-child>
          <RouterLink :to="{ name: 'invitations' }">
            <ArrowLeftIcon data-icon="inline-start" />
            Kembali ke daftar
          </RouterLink>
        </Button>
        <Button size="sm" @click="reloadPage">Coba lagi</Button>
      </div>
    </AlertDescription>
  </Alert>

  <div v-else-if="invitation" class="flex flex-col gap-6">
    <GuestQuotaCard
      :total="stats?.guests.total"
      :quota="stats?.guests.quota"
      :plan="invitation.plan"
      :invitation-id="invitation.id"
      :loading="statsLoading"
      :error="statsError"
      @retry="loadStats"
    />

    <section class="flex flex-col gap-4">
      <div class="flex flex-col gap-3">
        <div class="flex flex-col gap-2 sm:flex-row">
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
          <Input
            v-model="groupFilter"
            class="sm:max-w-[200px]"
            placeholder="Filter grup"
            aria-label="Filter grup"
          />
        </div>

        <div class="flex flex-wrap gap-2">
          <Select :model-value="opened ?? 'all'" @update:model-value="setOpened">
            <SelectTrigger class="w-40" aria-label="Filter status dibuka">
              <SelectValue placeholder="Semua status" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">Semua status</SelectItem>
                <SelectItem value="true">Sudah dibuka</SelectItem>
                <SelectItem value="false">Belum dibuka</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>

          <Select :model-value="responded ?? 'all'" @update:model-value="setResponded">
            <SelectTrigger class="w-40" aria-label="Filter status RSVP">
              <SelectValue placeholder="Semua RSVP" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">Semua RSVP</SelectItem>
                <SelectItem value="true">Sudah RSVP</SelectItem>
                <SelectItem value="false">Belum RSVP</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>

          <Select :model-value="sort" @update:model-value="setSort">
            <SelectTrigger class="w-40" aria-label="Urutkan tamu">
              <SelectValue placeholder="Urutkan" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem
                  v-for="option in SORT_OPTIONS"
                  :key="option.value"
                  :value="option.value"
                >
                  {{ option.label }}
                </SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card v-if="listLoading">
        <CardContent class="p-0">
          <div class="flex flex-col gap-1 p-3" aria-busy="true">
            <p class="sr-only" role="status">Memuat tamu</p>
            <Skeleton v-for="n in 6" :key="n" class="h-12 w-full rounded-2xl" />
          </div>
        </CardContent>
      </Card>

      <Alert v-else-if="listError" variant="destructive">
        <TriangleAlertIcon aria-hidden="true" />
        <AlertTitle>Gagal memuat tamu</AlertTitle>
        <AlertDescription class="flex flex-col items-start gap-3">
          <p>{{ listError }}</p>
          <Button variant="outline" size="sm" @click="loadGuests">Coba lagi</Button>
        </AlertDescription>
      </Alert>

      <Empty v-else-if="!guests.length" class="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <UsersIcon aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>
            {{ hasFilters ? 'Tidak ada tamu yang cocok' : 'Belum ada tamu' }}
          </EmptyTitle>
          <EmptyDescription>
            {{
              hasFilters
                ? 'Coba ubah kata kunci atau hapus filter yang aktif.'
                : 'Tambahkan tamu pertama, lalu bagikan tautan personalnya.'
            }}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <div class="flex flex-wrap justify-center gap-2">
            <Button v-if="hasFilters" variant="outline" @click="clearFilters">
              <FilterXIcon data-icon="inline-start" />
              Hapus filter
            </Button>
            <Button @click="openAdd">
              <PlusIcon data-icon="inline-start" />
              Tambah tamu
            </Button>
          </div>
        </EmptyContent>
      </Empty>

      <Card v-else>
        <CardContent class="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama</TableHead>
                <TableHead>Grup</TableHead>
                <TableHead>Kuota orang</TableHead>
                <TableHead>Dibuka</TableHead>
                <TableHead>RSVP</TableHead>
                <TableHead class="w-12">
                  <span class="sr-only">Aksi</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow v-for="guest in guests" :key="guest.id">
                <TableCell>
                  <div class="max-w-[220px] truncate font-medium">{{ guest.name }}</div>
                  <div v-if="guest.phone" class="text-xs text-muted-foreground">
                    {{ guest.phone }}
                  </div>
                </TableCell>
                <TableCell>{{ guest.group || '-' }}</TableCell>
                <TableCell class="tabular-nums">{{ guest.pax_quota }} orang</TableCell>
                <TableCell>
                  <span v-if="guest.opened_at" class="text-sm text-muted-foreground">
                    {{ relativeTime(guest.opened_at) }}
                  </span>
                  <Badge v-else variant="secondary">Belum</Badge>
                </TableCell>
                <TableCell>
                  <Badge
                    v-if="guest.rsvp"
                    :variant="ATTENDANCE_LABELS[guest.rsvp.attendance].variant"
                    :class="ATTENDANCE_LABELS[guest.rsvp.attendance].class"
                  >
                    {{ ATTENDANCE_LABELS[guest.rsvp.attendance].label }}
                  </Badge>
                  <Badge v-else variant="secondary">Belum</Badge>
                </TableCell>
                <TableCell class="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger as-child>
                      <Button variant="ghost" size="icon-sm" :aria-label="`Menu ${guest.name}`">
                        <MoreVerticalIcon />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" class="w-56">
                      <DropdownMenuItem @select="copyGuestLink(guest)">
                        <LinkIcon aria-hidden="true" />
                        Salin tautan
                      </DropdownMenuItem>
                      <DropdownMenuItem @select="copyGuestText(guest)">
                        <CopyIcon aria-hidden="true" />
                        Salin teks undangan
                      </DropdownMenuItem>
                      <DropdownMenuItem as-child>
                        <a :href="whatsappUrl(guest)" target="_blank" rel="noopener noreferrer">
                          <MessageCircleIcon aria-hidden="true" />
                          Bagikan ke WhatsApp
                        </a>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem @select="openEdit(guest)">
                        <PencilIcon aria-hidden="true" />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem variant="destructive" @select="askDelete(guest)">
                        <Trash2Icon aria-hidden="true" />
                        Hapus
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div v-if="meta" class="flex flex-col gap-3">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <p class="text-sm text-muted-foreground">
            {{
              guests.length
                ? `Menampilkan ${guests.length} dari ${formatNumber(meta.total)} tamu`
                : `${formatNumber(meta.total)} tamu`
            }}
          </p>
          <div class="flex items-center gap-2 text-sm">
            <span class="text-muted-foreground">Baris</span>
            <Select :model-value="String(limit)" @update:model-value="setLimit">
              <SelectTrigger class="w-20" aria-label="Jumlah baris per halaman">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem v-for="option in LIMIT_OPTIONS" :key="option" :value="String(option)">
                    {{ option }}
                  </SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Pagination
          v-if="meta.total_pages > 1"
          :page="page"
          :total="meta.total"
          :items-per-page="meta.limit"
          :sibling-count="1"
          show-edges
          @update:page="setPage"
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

    <GuestFormSheet
      :open="sheetOpen"
      :invitation-id="invitation.id"
      :guest="editingGuest"
      @update:open="handleSheetOpenChange"
      @saved="handleSaved"
    />

    <ImportGuestsDialog
      :open="importOpen"
      :invitation-id="invitation.id"
      @update:open="importOpen = $event"
      @imported="handleImported"
    />

    <AlertDialog v-model:open="deleteOpen">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle> Hapus tamu “{{ deleteTarget?.name }}”? </AlertDialogTitle>
          <AlertDialogDescription>
            Tautan personal tamu ini tidak akan bisa dipakai lagi. Tindakan ini tidak bisa
            dibatalkan.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button variant="outline" :disabled="deleting" @click="deleteOpen = false">
            Batal
          </Button>
          <Button variant="destructive" :disabled="deleting" @click="confirmDelete">
            <Spinner v-if="deleting" />
            Hapus tamu
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
