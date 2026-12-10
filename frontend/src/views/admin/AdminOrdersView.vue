<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ReceiptTextIcon,
  RefreshCwIcon,
  TriangleAlertIcon,
} from '@lucide/vue'
import { api, unwrap } from '@/api/client'
import type { AdminOrder } from '@/api/types'
import { usePaginatedQuery } from '@/composables/usePaginatedQuery'
import { formatDateTime, formatNumber, formatRupiah } from '@/lib/format'
import { ORDER_STATUS_LABELS, PLAN_LABELS } from '@/lib/labels'
import PageHeader from '@/components/PageHeader.vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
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
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

const STATUS_VALUES = ['pending', 'paid', 'expired', 'failed'] as const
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

/**
 * The generated schema types admin orders as loose records, so narrow the populated
 * response before it reaches the table. Drop rows that do not match the contract.
 */
function isAdminOrder(value: unknown): value is AdminOrder {
  if (!isRecord(value)) return false
  const user = value.user_id
  const invitation = value.invitation_id
  return (
    typeof value.invoice_number === 'string' &&
    (value.plan === 'basic' || value.plan === 'premium') &&
    typeof value.amount === 'number' &&
    isStatus(value.status) &&
    (value.paid_at == null || typeof value.paid_at === 'string') &&
    isRecord(user) &&
    typeof user.id === 'string' &&
    typeof user.name === 'string' &&
    typeof user.email === 'string' &&
    (invitation === null || (isRecord(invitation) && typeof invitation.slug === 'string'))
  )
}

const { page, limit, data, meta, loading, error, reload, goToPage } = usePaginatedQuery<AdminOrder>(
  {
    limit: 12,
    deps: () => status.value,
    fetcher: async (currentPage, pageLimit) => {
      const result = await unwrap(
        api.GET('/api/v1/admin/orders', {
          params: {
            query: { page: currentPage, limit: pageLimit, status: status.value },
          },
        }),
      )
      return { data: result.data.filter(isAdminOrder), meta: result.meta }
    },
  },
)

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
</script>

<template>
  <div class="flex flex-col gap-6">
    <PageHeader title="Semua Transaksi" description="Seluruh pesanan dari semua pengguna.">
      <template #actions>
        <Button variant="outline" size="sm" :disabled="loading" @click="reload">
          <RefreshCwIcon data-icon="inline-start" aria-hidden="true" />
          Muat ulang
        </Button>
      </template>
    </PageHeader>

    <section class="flex flex-col gap-4">
      <Tabs :model-value="status ?? 'all'" @update:model-value="setStatus">
        <div class="max-w-full overflow-x-auto pb-1">
          <TabsList aria-label="Filter status transaksi">
            <TabsTrigger value="all">Semua</TabsTrigger>
            <TabsTrigger v-for="value in STATUS_VALUES" :key="value" :value="value">
              {{ ORDER_STATUS_LABELS[value].label }}
            </TabsTrigger>
          </TabsList>
        </div>
      </Tabs>

      <Card v-if="loading" aria-busy="true">
        <p class="sr-only" role="status">Memuat transaksi</p>
        <CardContent class="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice</TableHead>
                <TableHead>Pengguna</TableHead>
                <TableHead>Undangan</TableHead>
                <TableHead>Paket</TableHead>
                <TableHead class="text-right">Nominal</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Tanggal Bayar</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow v-for="i in 5" :key="i">
                <TableCell><Skeleton class="h-4 w-32" /></TableCell>
                <TableCell>
                  <div class="flex flex-col gap-1">
                    <Skeleton class="h-4 w-28" />
                    <Skeleton class="h-3 w-40" />
                  </div>
                </TableCell>
                <TableCell><Skeleton class="h-4 w-24" /></TableCell>
                <TableCell><Skeleton class="h-5 w-16" /></TableCell>
                <TableCell><Skeleton class="ml-auto h-4 w-24" /></TableCell>
                <TableCell><Skeleton class="h-5 w-20" /></TableCell>
                <TableCell><Skeleton class="h-4 w-28" /></TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Alert v-else-if="error" variant="destructive">
        <TriangleAlertIcon aria-hidden="true" />
        <AlertTitle>Gagal memuat transaksi</AlertTitle>
        <AlertDescription class="flex flex-col items-start gap-3">
          <p>{{ error }}</p>
          <Button variant="outline" size="sm" @click="reload">Coba lagi</Button>
        </AlertDescription>
      </Alert>

      <Empty v-else-if="data.length === 0" class="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ReceiptTextIcon aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>
            {{ status ? 'Tidak ada transaksi dengan status ini' : 'Belum ada transaksi' }}
          </EmptyTitle>
          <EmptyDescription>
            {{
              status
                ? 'Coba pilih status lain atau tampilkan semua transaksi.'
                : 'Pesanan paket dari semua pengguna akan muncul di sini.'
            }}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent v-if="status">
          <Button variant="outline" @click="setStatus('all')">Tampilkan semua</Button>
        </EmptyContent>
      </Empty>

      <template v-else>
        <Card>
          <CardContent class="p-0">
            <Table class="min-w-[56rem]">
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Pengguna</TableHead>
                  <TableHead>Undangan</TableHead>
                  <TableHead>Paket</TableHead>
                  <TableHead class="text-right">Nominal</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Tanggal Bayar</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow v-for="order in data" :key="order.invoice_number">
                  <TableCell class="font-mono text-xs font-medium whitespace-nowrap">
                    {{ order.invoice_number }}
                  </TableCell>
                  <TableCell>
                    <div class="flex flex-col">
                      <span class="font-medium">{{ order.user_id.name }}</span>
                      <span class="text-xs text-muted-foreground">{{ order.user_id.email }}</span>
                    </div>
                  </TableCell>
                  <TableCell v-if="order.invitation_id" class="font-mono text-xs">
                    {{ order.invitation_id.slug }}
                  </TableCell>
                  <TableCell v-else class="text-muted-foreground">Sudah dihapus</TableCell>
                  <TableCell>
                    <Badge
                      :variant="PLAN_LABELS[order.plan].variant"
                      :class="PLAN_LABELS[order.plan].class"
                    >
                      {{ PLAN_LABELS[order.plan].label }}
                    </Badge>
                  </TableCell>
                  <TableCell class="text-right tabular-nums whitespace-nowrap">
                    {{ formatRupiah(order.amount) }}
                  </TableCell>
                  <TableCell>
                    <Badge
                      :variant="ORDER_STATUS_LABELS[order.status].variant"
                      :class="ORDER_STATUS_LABELS[order.status].class"
                    >
                      {{ ORDER_STATUS_LABELS[order.status].label }}
                    </Badge>
                  </TableCell>
                  <TableCell class="text-muted-foreground whitespace-nowrap">
                    {{ formatDateTime(order.paid_at) }}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <div v-if="meta" class="flex flex-col gap-3">
          <p class="text-sm text-muted-foreground">
            Menampilkan {{ formatNumber(data.length) }} dari {{ formatNumber(meta.total) }}
            transaksi.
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
  </div>
</template>
