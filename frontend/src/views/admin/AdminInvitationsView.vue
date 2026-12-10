<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'
import { refDebounced } from '@vueuse/core'
import { useRoute, useRouter } from 'vue-router'
import type { AcceptableValue } from 'reka-ui'
import { toast } from 'vue-sonner'
import {
  BanIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  FilterXIcon,
  InboxIcon,
  RotateCcwIcon,
  SearchIcon,
  TriangleAlertIcon,
} from '@lucide/vue'
import { api, unwrap } from '@/api/client'
import { toUserMessage } from '@/api/errors'
import type { Invitation } from '@/api/types'
import { usePaginatedQuery } from '@/composables/usePaginatedQuery'
import { formatDate, formatNumber } from '@/lib/format'
import { invitationTitle } from '@/lib/invitation'
import { INVITATION_STATUS_LABELS, PLAN_LABELS } from '@/lib/labels'
import PageHeader from '@/components/PageHeader.vue'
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

const STATUS_VALUES = ['draft', 'published', 'suspended'] as const
type StatusFilter = (typeof STATUS_VALUES)[number]

function isStatus(value: unknown): value is StatusFilter {
  return typeof value === 'string' && (STATUS_VALUES as readonly string[]).includes(value)
}

const route = useRoute()
const router = useRouter()

const q = computed(() => (typeof route.query.q === 'string' ? route.query.q.trim() : ''))
const status = computed<StatusFilter | undefined>(() =>
  isStatus(route.query.status) ? route.query.status : undefined,
)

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

function setStatus(value: AcceptableValue) {
  const next = String(value)
  if (next !== 'all' && !isStatus(next)) return
  void setQuery({ status: next === 'all' ? undefined : next }, true)
}

const hasFilters = computed(() => Boolean(q.value || status.value))

function clearFilters() {
  search.value = ''
  void setQuery({ q: undefined, status: undefined }, true)
}

const { page, limit, data, meta, loading, error, reload, goToPage } = usePaginatedQuery<Invitation>(
  {
    limit: 12,
    deps: () => [q.value, status.value],
    fetcher: async (currentPage, pageLimit) => {
      const result = await unwrap(
        api.GET('/api/v1/admin/invitations', {
          params: {
            query: {
              page: currentPage,
              limit: pageLimit,
              q: q.value || undefined,
              status: status.value,
            },
          },
        }),
      )
      return { data: result.data, meta: result.meta }
    },
  },
)

const dialogOpen = shallowRef(false)
const actionTarget = shallowRef<Invitation | null>(null)
const submitting = shallowRef(false)

const isRestoring = computed(() => actionTarget.value?.status === 'suspended')

function askStatus(invitation: Invitation) {
  actionTarget.value = invitation
  dialogOpen.value = true
}

async function confirmStatusChange() {
  const target = actionTarget.value
  if (!target) return
  const restoring = target.status === 'suspended'

  submitting.value = true
  try {
    await unwrap(
      api.PATCH('/api/v1/admin/invitations/{id}/status', {
        params: { path: { id: target.id } },
        body: { suspended: !restoring },
      }),
    )
    toast.success(restoring ? 'Undangan dipulihkan ke draft.' : 'Undangan berhasil ditangguhkan.')
    dialogOpen.value = false
    actionTarget.value = null
    await reload()
  } catch (err) {
    toast.error(toUserMessage(err))
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <PageHeader
      title="Semua Undangan"
      description="Cari dan tangguhkan undangan yang melanggar ketentuan."
    />

    <section class="flex flex-col gap-4">
      <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
        <InputGroup class="sm:max-w-xs">
          <InputGroupAddon>
            <SearchIcon aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupInput
            v-model="search"
            type="search"
            maxlength="60"
            placeholder="Cari slug undangan"
            aria-label="Cari slug undangan"
          />
        </InputGroup>

        <Select :model-value="status ?? 'all'" @update:model-value="setStatus">
          <SelectTrigger class="w-full sm:w-48" aria-label="Filter status undangan">
            <SelectValue placeholder="Semua status" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="all">Semua status</SelectItem>
              <SelectItem v-for="value in STATUS_VALUES" :key="value" :value="value">
                {{ INVITATION_STATUS_LABELS[value].label }}
              </SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>

        <Button v-if="hasFilters" variant="ghost" size="sm" @click="clearFilters">
          <FilterXIcon data-icon="inline-start" aria-hidden="true" />
          Hapus filter
        </Button>
      </div>

      <Card v-if="loading" aria-busy="true">
        <p class="sr-only" role="status">Memuat undangan</p>
        <CardContent class="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Undangan</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Paket</TableHead>
                <TableHead>Masa Aktif</TableHead>
                <TableHead class="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow v-for="i in 5" :key="i">
                <TableCell>
                  <div class="flex flex-col gap-1">
                    <Skeleton class="h-4 w-40" />
                    <Skeleton class="h-3 w-28" />
                  </div>
                </TableCell>
                <TableCell><Skeleton class="h-5 w-20" /></TableCell>
                <TableCell><Skeleton class="h-5 w-16" /></TableCell>
                <TableCell><Skeleton class="h-4 w-28" /></TableCell>
                <TableCell><Skeleton class="ml-auto h-8 w-28" /></TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Alert v-else-if="error" variant="destructive">
        <TriangleAlertIcon aria-hidden="true" />
        <AlertTitle>Gagal memuat undangan</AlertTitle>
        <AlertDescription class="flex flex-col items-start gap-3">
          <p>{{ error }}</p>
          <Button variant="outline" size="sm" @click="reload">Coba lagi</Button>
        </AlertDescription>
      </Alert>

      <Empty v-else-if="data.length === 0" class="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <InboxIcon aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>
            {{ hasFilters ? 'Tidak ada undangan yang cocok' : 'Belum ada undangan' }}
          </EmptyTitle>
          <EmptyDescription>
            {{
              hasFilters
                ? 'Coba ubah kata kunci atau hapus filter yang aktif.'
                : 'Undangan yang dibuat pengguna akan muncul di sini.'
            }}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent v-if="hasFilters">
          <Button variant="outline" @click="clearFilters">
            <FilterXIcon data-icon="inline-start" aria-hidden="true" />
            Hapus filter
          </Button>
        </EmptyContent>
      </Empty>

      <template v-else>
        <Card>
          <CardContent class="p-0">
            <Table class="min-w-[48rem]">
              <TableHeader>
                <TableRow>
                  <TableHead>Undangan</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Paket</TableHead>
                  <TableHead>Masa Aktif</TableHead>
                  <TableHead class="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow v-for="invitation in data" :key="invitation.id">
                  <TableCell>
                    <div class="flex min-w-0 flex-col">
                      <span class="truncate font-medium">{{ invitationTitle(invitation) }}</span>
                      <span class="font-mono text-xs text-muted-foreground">
                        {{ invitation.slug }}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      :variant="INVITATION_STATUS_LABELS[invitation.status].variant"
                      :class="INVITATION_STATUS_LABELS[invitation.status].class"
                    >
                      {{ INVITATION_STATUS_LABELS[invitation.status].label }}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      :variant="PLAN_LABELS[invitation.plan].variant"
                      :class="PLAN_LABELS[invitation.plan].class"
                    >
                      {{ PLAN_LABELS[invitation.plan].label }}
                    </Badge>
                  </TableCell>
                  <TableCell class="text-muted-foreground whitespace-nowrap">
                    {{ formatDate(invitation.plan_expires_at) }}
                  </TableCell>
                  <TableCell class="text-right">
                    <Button
                      :variant="invitation.status === 'suspended' ? 'secondary' : 'outline'"
                      size="sm"
                      @click="askStatus(invitation)"
                    >
                      <RotateCcwIcon
                        v-if="invitation.status === 'suspended'"
                        data-icon="inline-start"
                        aria-hidden="true"
                      />
                      <BanIcon v-else data-icon="inline-start" aria-hidden="true" />
                      {{ invitation.status === 'suspended' ? 'Pulihkan' : 'Tangguhkan' }}
                    </Button>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <div v-if="meta" class="flex flex-col gap-3">
          <p class="text-sm text-muted-foreground">
            Menampilkan {{ formatNumber(data.length) }} dari {{ formatNumber(meta.total) }}
            undangan.
          </p>

          <Pagination
            v-if="meta.total_pages > 1"
            :page="page"
            :total="meta.total"
            :items-per-page="limit"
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
        </div>
      </template>
    </section>

    <AlertDialog v-model:open="dialogOpen">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {{
              isRestoring
                ? `Pulihkan undangan “${actionTarget ? invitationTitle(actionTarget) : ''}”?`
                : `Tangguhkan undangan “${actionTarget ? invitationTitle(actionTarget) : ''}”?`
            }}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {{
              isRestoring
                ? 'Undangan akan dikembalikan ke status draft. Pemilik harus menerbitkan ulang agar undangan bisa diakses tamu.'
                : 'Undangan akan disembunyikan dari publik dan seluruh editornya dikunci sampai dipulihkan.'
            }}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button variant="outline" :disabled="submitting" @click="dialogOpen = false">
            Batal
          </Button>
          <Button
            :variant="isRestoring ? 'default' : 'destructive'"
            :disabled="submitting"
            @click="confirmStatusChange"
          >
            <Spinner v-if="submitting" data-icon="inline-start" />
            <RotateCcwIcon v-else-if="isRestoring" data-icon="inline-start" aria-hidden="true" />
            <BanIcon v-else data-icon="inline-start" aria-hidden="true" />
            {{ isRestoring ? 'Pulihkan ke draft' : 'Tangguhkan' }}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
