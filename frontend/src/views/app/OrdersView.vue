<script setup lang="ts">
import { useRouter } from 'vue-router'
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ReceiptTextIcon,
  TriangleAlertIcon,
} from '@lucide/vue'
import { api, unwrap } from '@/api/client'
import type { Order } from '@/api/types'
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

const router = useRouter()

const { page, limit, data: orders, meta, loading, error, reload, goToPage } =
  usePaginatedQuery<Order>({
    limit: 12,
    fetcher: async (currentPage, pageLimit) => {
      return unwrap(
        api.GET('/api/v1/orders', {
          params: { query: { page: currentPage, limit: pageLimit } },
        }),
      )
    },
  })

function openOrder(invoice: string) {
  void router.push({ name: 'order-status', params: { invoice } })
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <PageHeader title="Riwayat Transaksi" description="Semua pesanan paket yang pernah kamu buat." />

    <Card v-if="loading">
      <CardContent class="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Invoice</TableHead>
              <TableHead>Paket</TableHead>
              <TableHead>Nominal</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Tanggal</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow v-for="i in 5" :key="i">
              <TableCell><Skeleton class="h-4 w-32" /></TableCell>
              <TableCell><Skeleton class="h-5 w-16" /></TableCell>
              <TableCell><Skeleton class="h-4 w-24" /></TableCell>
              <TableCell><Skeleton class="h-5 w-20" /></TableCell>
              <TableCell><Skeleton class="h-4 w-40" /></TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>

    <Alert v-else-if="error" variant="destructive">
      <TriangleAlertIcon aria-hidden="true" />
      <AlertTitle>Gagal memuat riwayat transaksi</AlertTitle>
      <AlertDescription class="flex flex-col items-start gap-3">
        <p>{{ error }}</p>
        <Button variant="outline" size="sm" @click="reload">Coba lagi</Button>
      </AlertDescription>
    </Alert>

    <Empty v-else-if="orders.length === 0" class="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <ReceiptTextIcon />
        </EmptyMedia>
        <EmptyTitle>Belum ada transaksi</EmptyTitle>
        <EmptyDescription>
          Pesanan upgrade paket Basic atau Premium akan muncul di sini.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button as-child variant="outline">
          <RouterLink :to="{ name: 'invitations' }">Lihat Undangan</RouterLink>
        </Button>
      </EmptyContent>
    </Empty>

    <template v-else>
      <Card>
        <CardContent class="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice</TableHead>
                <TableHead>Paket</TableHead>
                <TableHead>Nominal</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Tanggal</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow
                v-for="order in orders"
                :key="order.id"
                tabindex="0"
                class="cursor-pointer focus-visible:bg-muted/50 focus-visible:outline-none"
                @click="openOrder(order.invoice_number)"
                @keydown.enter.prevent="openOrder(order.invoice_number)"
              >
                <TableCell class="font-mono font-medium">{{ order.invoice_number }}</TableCell>
                <TableCell>
                  <Badge
                    :variant="PLAN_LABELS[order.plan].variant"
                    :class="PLAN_LABELS[order.plan].class"
                  >
                    {{ PLAN_LABELS[order.plan].label }}
                  </Badge>
                </TableCell>
                <TableCell class="tabular-nums">{{ formatRupiah(order.amount) }}</TableCell>
                <TableCell>
                  <Badge
                    :variant="ORDER_STATUS_LABELS[order.status].variant"
                    :class="ORDER_STATUS_LABELS[order.status].class"
                  >
                    {{ ORDER_STATUS_LABELS[order.status].label }}
                  </Badge>
                </TableCell>
                <TableCell class="text-muted-foreground">
                  {{ formatDateTime(order.createdAt) }}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div v-if="meta" class="flex flex-col gap-3">
        <p class="text-sm text-muted-foreground">
          Menampilkan {{ formatNumber(orders.length) }} dari {{ formatNumber(meta.total) }}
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
  </div>
</template>
