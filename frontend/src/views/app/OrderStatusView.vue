<script setup lang="ts">
import { computed, onMounted, onUnmounted, shallowRef, watch } from 'vue'
import { useIntervalFn } from '@vueuse/core'
import { RouterLink, useRoute } from 'vue-router'
import { toast } from 'vue-sonner'
import {
  CheckCircle2Icon,
  ClockIcon,
  ExternalLinkIcon,
  PencilIcon,
  RefreshCwIcon,
  RotateCcwIcon,
  TriangleAlertIcon,
  XCircleIcon,
} from '@lucide/vue'
import { api, unwrap } from '@/api/client'
import { toUserMessage } from '@/api/errors'
import type { Order } from '@/api/types'
import { formatDateTime, formatRupiah } from '@/lib/format'
import { ORDER_STATUS_LABELS, PLAN_LABELS } from '@/lib/labels'
import PageHeader from '@/components/PageHeader.vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'

const POLL_INTERVAL_MS = 4000

const route = useRoute()
const invoice = computed(() => (typeof route.params.invoice === 'string' ? route.params.invoice : ''))

const order = shallowRef<Order | null>(null)
const loading = shallowRef(true)
const checking = shallowRef(false)
const error = shallowRef<string | null>(null)

const { pause, resume } = useIntervalFn(
  () => {
    void fetchOrder({ manual: false })
  },
  POLL_INTERVAL_MS,
  { immediate: false },
)

async function fetchOrder(options: { manual?: boolean; initial?: boolean } = {}) {
  const invNo = invoice.value
  if (!invNo || checking.value) return

  if (options.initial) {
    loading.value = true
    error.value = null
  }
  checking.value = true

  try {
    const { data } = await unwrap(
      api.GET('/api/v1/orders/{invoice}', { params: { path: { invoice: invNo } } }),
    )
    order.value = data

    if (data.status === 'pending') {
      resume()
    } else {
      pause()
    }
  } catch (err) {
    pause()
    if (options.initial || !order.value) {
      order.value = null
      error.value = toUserMessage(err)
    } else if (options.manual) {
      toast.error(toUserMessage(err))
    }
  } finally {
    checking.value = false
    if (options.initial) {
      loading.value = false
    }
  }
}

onMounted(() => {
  void fetchOrder({ initial: true })
})

watch(invoice, (next, prev) => {
  if (next && next !== prev) {
    pause()
    void fetchOrder({ initial: true })
  }
})

onUnmounted(() => {
  pause()
})

const statusBadge = computed(() =>
  order.value ? ORDER_STATUS_LABELS[order.value.status] : null,
)
const planLabel = computed(() =>
  order.value ? PLAN_LABELS[order.value.plan].label : '',
)
</script>

<template>
  <div class="flex flex-col gap-6">
    <PageHeader title="Status Pembayaran" description="Status pesanan dari DOKU Checkout.">
      <template #actions>
        <Button variant="outline" size="sm" as-child>
          <RouterLink :to="{ name: 'orders' }">Riwayat Transaksi</RouterLink>
        </Button>
      </template>
    </PageHeader>

    <Card v-if="loading" class="mx-auto w-full max-w-lg">
      <CardHeader class="items-center text-center">
        <Skeleton class="size-12 rounded-full" />
        <Skeleton class="mt-2 h-6 w-48" />
        <Skeleton class="h-4 w-36" />
      </CardHeader>
      <CardContent class="flex flex-col gap-3">
        <Skeleton class="h-4 w-full" />
        <Skeleton class="h-4 w-full" />
        <Skeleton class="h-4 w-2/3" />
      </CardContent>
    </Card>

    <Alert v-else-if="error" variant="destructive" class="mx-auto w-full max-w-lg">
      <TriangleAlertIcon aria-hidden="true" />
      <AlertTitle>Gagal memuat status pesanan</AlertTitle>
      <AlertDescription class="flex flex-col items-start gap-3">
        <p>{{ error }}</p>
        <Button variant="outline" size="sm" @click="fetchOrder({ initial: true })">
          Coba lagi
        </Button>
      </AlertDescription>
    </Alert>

    <Card v-else-if="order" class="mx-auto w-full max-w-lg">
      <CardHeader class="items-center text-center">
        <div
          class="mb-2 flex size-12 items-center justify-center rounded-full"
          :class="{
            'bg-warning/15 text-warning': order.status === 'pending',
            'bg-success/15 text-success': order.status === 'paid',
            'bg-destructive/15 text-destructive':
              order.status === 'expired' || order.status === 'failed',
          }"
        >
          <ClockIcon v-if="order.status === 'pending'" class="size-6" aria-hidden="true" />
          <CheckCircle2Icon v-else-if="order.status === 'paid'" class="size-6" aria-hidden="true" />
          <XCircleIcon v-else class="size-6" aria-hidden="true" />
        </div>

        <CardTitle class="text-xl">
          <template v-if="order.status === 'pending'">Menunggu pembayaran</template>
          <template v-else-if="order.status === 'paid'">Paket {{ planLabel }} aktif</template>
          <template v-else-if="order.status === 'expired'">Pembayaran kedaluwarsa</template>
          <template v-else>Pembayaran gagal</template>
        </CardTitle>

        <CardDescription>
          <template v-if="order.status === 'pending'">
            Status diperiksa otomatis setiap 4 detik. Selesaikan pembayaran di DOKU.
          </template>
          <template v-else-if="order.status === 'paid'">
            Pembayaran telah dikonfirmasi dan paket undangan langsung aktif.
          </template>
          <template v-else-if="order.status === 'expired'">
            Batas waktu pembayaran telah berakhir. Silakan buat pesanan baru.
          </template>
          <template v-else>
            Transaksi tidak berhasil diproses. Silakan coba bayar ulang.
          </template>
        </CardDescription>
      </CardHeader>

      <CardContent class="flex flex-col gap-3 text-sm">
        <div class="flex items-center justify-between gap-2">
          <span class="text-muted-foreground">Nomor Invoice</span>
          <span class="font-mono font-medium">{{ order.invoice_number }}</span>
        </div>

        <div class="flex items-center justify-between gap-2">
          <span class="text-muted-foreground">Status</span>
          <Badge
            v-if="statusBadge"
            :variant="statusBadge.variant"
            :class="statusBadge.class"
          >
            {{ statusBadge.label }}
          </Badge>
        </div>

        <div class="flex items-center justify-between gap-2">
          <span class="text-muted-foreground">Paket</span>
          <span class="font-medium">{{ planLabel }}</span>
        </div>

        <div class="flex items-center justify-between gap-2">
          <span class="text-muted-foreground">Total</span>
          <span class="font-semibold tabular-nums">{{ formatRupiah(order.amount) }}</span>
        </div>

        <template v-if="order.status === 'paid'">
          <Separator />
          <div v-if="order.payment_method" class="flex items-center justify-between gap-2">
            <span class="text-muted-foreground">Metode Bayar</span>
            <span class="font-medium">{{ order.payment_method }}</span>
          </div>
          <div v-if="order.paid_at" class="flex items-center justify-between gap-2">
            <span class="text-muted-foreground">Dibayar pada</span>
            <span class="font-medium">{{ formatDateTime(order.paid_at) }}</span>
          </div>
        </template>
      </CardContent>

      <CardFooter class="flex flex-wrap justify-center gap-2">
        <template v-if="order.status === 'pending'">
          <Button
            type="button"
            variant="outline"
            :disabled="checking"
            @click="fetchOrder({ manual: true })"
          >
            <Spinner v-if="checking" data-icon="inline-start" />
            <RefreshCwIcon v-else data-icon="inline-start" aria-hidden="true" />
            Cek Status
          </Button>

          <Button v-if="order.payment_url" as-child>
            <a :href="order.payment_url" target="_blank" rel="noopener noreferrer">
              Lanjutkan pembayaran
              <ExternalLinkIcon data-icon="inline-end" aria-hidden="true" />
            </a>
          </Button>
        </template>

        <Button v-else-if="order.status === 'paid'" as-child class="w-full">
          <RouterLink :to="{ name: 'invitation-edit', params: { id: order.invitation_id } }">
            <PencilIcon data-icon="inline-start" aria-hidden="true" />
            Kembali ke Editor
          </RouterLink>
        </Button>

        <Button v-else as-child class="w-full">
          <RouterLink :to="{ name: 'invitation-upgrade', params: { id: order.invitation_id } }">
            <RotateCcwIcon data-icon="inline-start" aria-hidden="true" />
            Bayar Ulang
          </RouterLink>
        </Button>
      </CardFooter>
    </Card>
  </div>
</template>
