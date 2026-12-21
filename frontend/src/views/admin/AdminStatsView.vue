<script setup lang="ts">
import { computed, onMounted, shallowRef } from 'vue'
import { RefreshCwIcon, TriangleAlertIcon } from '@lucide/vue'
import { api, unwrap } from '@/api/client'
import { toUserMessage } from '@/api/errors'
import type { AdminStats, InvitationStatus, Plan } from '@/api/types'
import { formatNumber, formatRupiah } from '@/lib/format'
import { INVITATION_STATUS_LABELS, PLAN_LABELS } from '@/lib/labels'
import PageHeader from '@/components/PageHeader.vue'
import StatCards from '@/components/dashboard/StatCards.vue'
import type { StatCard } from '@/components/dashboard/types'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

const STATUS_KEYS: readonly InvitationStatus[] = ['published', 'draft', 'suspended']
const PAID_PLANS: readonly Exclude<Plan, 'free'>[] = ['basic', 'premium']

const stats = shallowRef<AdminStats | null>(null)
const loading = shallowRef(true)
const error = shallowRef<string | null>(null)

async function loadStats() {
  loading.value = true
  error.value = null
  try {
    const { data } = await unwrap(api.GET('/api/v1/admin/stats'))
    stats.value = data
  } catch (err) {
    stats.value = null
    error.value = toUserMessage(err)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void loadStats()
})

const statCards = computed<StatCard[]>(() => {
  const s = stats.value
  if (!s) return []
  return [
    {
      label: 'Pengguna',
      value: formatNumber(s.users),
      footer: 'Total pengguna terdaftar',
    },
    {
      label: 'Undangan',
      value: formatNumber(s.invitations.total),
      footer: `${formatNumber(s.invitations.paid)} undangan berbayar`,
    },
    {
      label: 'Pendapatan Total',
      value: formatRupiah(s.revenue.total),
      footer: `${formatNumber(s.revenue.paid_orders)} pesanan lunas`,
    },
    {
      label: 'Pendapatan 30 Hari',
      value: formatRupiah(s.revenue.last_30_days),
      footer: 'Transaksi lunas 30 hari terakhir',
    },
  ]
})

const statusRows = computed(() => {
  const byStatus = stats.value?.invitations.by_status ?? {}
  return STATUS_KEYS.map((status) => ({
    status,
    badge: INVITATION_STATUS_LABELS[status],
    count: byStatus[status] ?? 0,
  }))
})

const planRows = computed(() => {
  const byPlan = stats.value?.revenue.by_plan ?? {}
  return PAID_PLANS.map((plan) => ({
    plan,
    badge: PLAN_LABELS[plan],
    orders: byPlan[plan]?.orders ?? 0,
    amount: byPlan[plan]?.amount ?? 0,
  }))
})
</script>

<template>
  <div class="flex flex-col gap-6">
    <PageHeader title="Statistik Sistem" description="Pengguna, undangan, dan pendapatan.">
      <template #actions>
        <Button variant="outline" size="sm" :disabled="loading" @click="loadStats">
          <RefreshCwIcon data-icon="inline-start" aria-hidden="true" />
          Muat ulang
        </Button>
      </template>
    </PageHeader>

    <template v-if="loading">
      <div class="grid grid-cols-1 gap-4 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
        <Card v-for="i in 4" :key="i">
          <CardHeader>
            <Skeleton class="h-4 w-24" />
            <Skeleton class="h-8 w-32" />
          </CardHeader>
          <CardContent>
            <Skeleton class="h-4 w-40" />
          </CardContent>
        </Card>
      </div>

      <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Skeleton class="h-52 w-full rounded-xl" />
        <Skeleton class="h-52 w-full rounded-xl" />
      </div>
    </template>

    <Alert v-else-if="error" variant="destructive">
      <TriangleAlertIcon aria-hidden="true" />
      <AlertTitle>Gagal memuat statistik sistem</AlertTitle>
      <AlertDescription class="flex flex-col items-start gap-3">
        <p>{{ error }}</p>
        <Button variant="outline" size="sm" @click="loadStats">Coba lagi</Button>
      </AlertDescription>
    </Alert>

    <template v-else-if="stats">
      <StatCards :items="statCards" />

      <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Undangan per Status</CardTitle>
            <CardDescription>
              {{ formatNumber(stats.invitations.total) }} total undangan ({{
                formatNumber(stats.invitations.paid)
              }}
              berbayar).
            </CardDescription>
          </CardHeader>
          <CardContent class="flex flex-col gap-3">
            <div
              v-for="row in statusRows"
              :key="row.status"
              class="flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5"
            >
              <Badge :variant="row.badge.variant" :class="row.badge.class">
                {{ row.badge.label }}
              </Badge>
              <span class="text-base font-semibold tabular-nums">
                {{ formatNumber(row.count) }}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pendapatan per Paket</CardTitle>
            <CardDescription>
              {{ formatNumber(stats.revenue.paid_orders) }} pesanan lunas.
            </CardDescription>
          </CardHeader>
          <CardContent class="flex flex-col gap-3">
            <div
              v-for="row in planRows"
              :key="row.plan"
              class="flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5"
            >
              <div class="flex items-center gap-2">
                <Badge :variant="row.badge.variant" :class="row.badge.class">
                  {{ row.badge.label }}
                </Badge>
                <span class="text-xs text-muted-foreground tabular-nums">
                  {{ formatNumber(row.orders) }} pesanan
                </span>
              </div>
              <span class="text-base font-semibold tabular-nums">
                {{ formatRupiah(row.amount) }}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </template>
  </div>
</template>
