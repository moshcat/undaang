<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { toast } from 'vue-sonner'
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  InboxIcon,
  PlusIcon,
  TriangleAlertIcon,
} from '@lucide/vue'
import type { Invitation } from '@/api/types'
import { api, unwrap } from '@/api/client'
import { toUserMessage } from '@/api/errors'
import { usePaginatedQuery } from '@/composables/usePaginatedQuery'
import { invitationTitle } from '@/lib/invitation'
import PageHeader from '@/components/PageHeader.vue'
import CreateInvitationDialog from '@/components/invitations/CreateInvitationDialog.vue'
import InvitationCard from '@/components/invitations/InvitationCard.vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

const STATUS_VALUES = ['draft', 'published', 'suspended'] as const
type StatusFilter = (typeof STATUS_VALUES)[number]

const route = useRoute()
const router = useRouter()

function isStatus(value: unknown): value is StatusFilter {
  return typeof value === 'string' && (STATUS_VALUES as readonly string[]).includes(value)
}

/** The filter lives in `?status=` so a filtered list can be bookmarked or shared. */
const status = computed<StatusFilter | undefined>(() =>
  isStatus(route.query.status) ? route.query.status : undefined,
)

const { page, data, meta, loading, error, reload, goToPage } = usePaginatedQuery<Invitation>({
  limit: 9,
  deps: () => status.value,
  fetcher: async (page, limit) => {
    const result = await unwrap(
      api.GET('/api/v1/invitations', {
        params: { query: { page, limit, status: status.value } },
      }),
    )
    return { data: result.data, meta: result.meta }
  },
})

function setStatus(value: string | number) {
  const next = String(value)
  if (next !== 'all' && !isStatus(next)) return
  const query = { ...route.query }
  // A new filter starts at page 1; the old page number would point nowhere.
  delete query.page
  if (next === 'all') delete query.status
  else query.status = next
  void router.push({ query })
}

const createOpen = shallowRef(false)
const deleteOpen = shallowRef(false)
const deleteTarget = shallowRef<Invitation | null>(null)
const deleting = shallowRef(false)

watch(
  () => route.query.new,
  (value) => {
    if (value === '1') createOpen.value = true
  },
  { immediate: true },
)

async function clearNewQuery() {
  if (!('new' in route.query)) return
  const query = { ...route.query }
  delete query.new
  await router.replace({ query })
}

async function handleCreateOpenChange(open: boolean) {
  createOpen.value = open
  if (!open) await clearNewQuery()
}

async function handleCreated(id: string) {
  createOpen.value = false
  await clearNewQuery()
  await router.push({ name: 'invitation-edit', params: { id } })
}

function askDelete(invitation: Invitation) {
  deleteTarget.value = invitation
  deleteOpen.value = true
}

async function confirmDelete() {
  const target = deleteTarget.value
  if (!target) return
  deleting.value = true
  try {
    await unwrap(api.DELETE('/api/v1/invitations/{id}', { params: { path: { id: target.id } } }))
    toast.success(`Undangan “${invitationTitle(target)}” dihapus`)
    deleteOpen.value = false
    deleteTarget.value = null
    await reload()
  } catch (err) {
    toast.error(toUserMessage(err))
  } finally {
    deleting.value = false
  }
}
</script>

<template>
  <PageHeader title="Undangan Saya" description="Semua undangan yang kamu buat.">
    <template #actions>
      <Button @click="createOpen = true">
        <PlusIcon data-icon="inline-start" />
        Undangan Baru
      </Button>
    </template>
  </PageHeader>

  <section class="flex flex-col gap-4">
    <Tabs :model-value="status ?? 'all'" @update:model-value="setStatus">
      <div class="max-w-full overflow-x-auto pb-1">
        <TabsList aria-label="Filter status undangan">
          <TabsTrigger value="all">Semua</TabsTrigger>
          <TabsTrigger value="draft">Draft</TabsTrigger>
          <TabsTrigger value="published">Terbit</TabsTrigger>
          <TabsTrigger value="suspended">Ditangguhkan</TabsTrigger>
        </TabsList>
      </div>
    </Tabs>

    <div v-if="loading" class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true">
      <p class="sr-only" role="status">Memuat undangan</p>
      <Skeleton v-for="n in 6" :key="n" class="h-64 rounded-4xl" />
    </div>

    <Alert v-else-if="error" variant="destructive">
      <TriangleAlertIcon aria-hidden="true" />
      <AlertTitle>Gagal memuat undangan</AlertTitle>
      <AlertDescription class="flex flex-col items-start gap-3">
        <p>{{ error }}</p>
        <Button variant="outline" size="sm" @click="reload">Coba lagi</Button>
      </AlertDescription>
    </Alert>

    <div v-else-if="data.length" class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <InvitationCard
        v-for="invitation in data"
        :key="invitation.id"
        :invitation="invitation"
        @delete="askDelete"
      />
    </div>

    <Empty v-else class="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <InboxIcon aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>
          {{ status ? 'Tidak ada undangan di status ini' : 'Belum ada undangan' }}
        </EmptyTitle>
        <EmptyDescription>
          {{
            status
              ? 'Coba pilih status lain atau tampilkan semua undangan.'
              : 'Buat undangan pertamamu, lalu kelola tamu dan RSVP dari sini.'
          }}
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <div class="flex flex-wrap justify-center gap-2">
          <Button v-if="status" variant="outline" @click="setStatus('all')">
            Tampilkan semua
          </Button>
          <Button @click="createOpen = true">
            <PlusIcon data-icon="inline-start" />
            Buat undangan
          </Button>
        </div>
      </EmptyContent>
    </Empty>

    <div v-if="meta && meta.total_pages > 1" class="flex flex-col items-center gap-2">
      <Pagination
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
      <p class="text-xs text-muted-foreground">Halaman {{ page }} dari {{ meta.total_pages }}</p>
    </div>
  </section>

  <CreateInvitationDialog
    :open="createOpen"
    @update:open="handleCreateOpenChange"
    @created="handleCreated"
  />

  <AlertDialog v-model:open="deleteOpen">
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>
          Hapus undangan “{{ deleteTarget ? invitationTitle(deleteTarget) : '' }}”?
        </AlertDialogTitle>
        <AlertDialogDescription>
          Data tamu dan RSVP di undangan ini juga akan dihapus. Tindakan ini tidak bisa dibatalkan.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <Button variant="outline" :disabled="deleting" @click="deleteOpen = false"> Batal </Button>
        <Button variant="destructive" :disabled="deleting" @click="confirmDelete">
          <Spinner v-if="deleting" />
          Hapus undangan
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
