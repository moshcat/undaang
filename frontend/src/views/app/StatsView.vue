<script setup lang="ts">
import { computed, onMounted, shallowRef, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { Donut } from '@unovis/ts'
import { VisDonut, VisSingleContainer } from '@unovis/vue'
import {
  ArrowLeftIcon,
  MessageSquareQuoteIcon,
  PlusIcon,
  TriangleAlertIcon,
  UsersIcon,
} from '@lucide/vue'
import { api, unwrap } from '@/api/client'
import { toUserMessage } from '@/api/errors'
import type { InvitationStats } from '@/api/types'
import { formatNumber } from '@/lib/format'
import PageHeader from '@/components/PageHeader.vue'
import GuestQuotaCard from '@/components/guests/GuestQuotaCard.vue'
import StatCards from '@/components/dashboard/StatCards.vue'
import type { StatCard } from '@/components/dashboard/types'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  componentToString,
  type ChartConfig,
} from '@/components/ui/chart'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'

type AttendanceKey = 'hadir' | 'tidak_hadir' | 'ragu'

type RsvpChartDatum = {
  status: AttendanceKey
  label: string
  count: number
  pax: number
  color: string
  hadir?: number
  tidak_hadir?: number
  ragu?: number
}

const chartConfig: ChartConfig = {
  hadir: { label: 'Hadir', color: 'var(--chart-1)' },
  tidak_hadir: { label: 'Tidak Hadir', color: 'var(--chart-2)' },
  ragu: { label: 'Ragu', color: 'var(--chart-3)' },
}

const route = useRoute()
const invitationId = computed(() => (typeof route.params.id === 'string' ? route.params.id : ''))

const stats = shallowRef<InvitationStats | null>(null)
const loading = shallowRef(true)
const error = shallowRef<string | null>(null)

async function loadStats() {
  const id = invitationId.value
  if (!id) return

  loading.value = true
  error.value = null
  try {
    const { data } = await unwrap(
      api.GET('/api/v1/invitations/{id}/stats', { params: { path: { id } } }),
    )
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

watch(invitationId, (next, prev) => {
  if (next && next !== prev) void loadStats()
})

const isEmpty = computed(() => {
  if (!stats.value) return false
  return stats.value.guests.total === 0 && stats.value.rsvps.total === 0
})

const statCards = computed<StatCard[]>(() => {
  const s = stats.value
  if (!s) return []
  const notResponded = Math.max(0, s.guests.total - s.guests.responded)
  return [
    {
      label: 'Kunjungan',
      value: formatNumber(s.view_count),
      footer: 'Total halaman undangan dibuka',
    },
    {
      label: 'Tautan dibuka',
      value: `${formatNumber(s.guests.opened)} / ${formatNumber(s.guests.total)}`,
      footer: `${formatNumber(s.guests.not_opened)} belum membuka`,
    },
    {
      label: 'Hadir',
      value: formatNumber(s.rsvps.by_attendance.hadir.count),
      footer: `Estimasi ${formatNumber(s.estimated_attendance)} orang`,
    },
    {
      label: 'Belum merespons',
      value: formatNumber(notResponded),
      footer: `${formatNumber(s.guests.responded)} tamu sudah merespons`,
    },
  ]
})

const attendanceRows = computed<RsvpChartDatum[]>(() => {
  const s = stats.value
  if (!s) return []
  const by = s.rsvps.by_attendance
  return [
    {
      status: 'hadir',
      label: 'Hadir',
      count: by.hadir.count,
      pax: by.hadir.pax,
      color: 'var(--chart-1)',
      hadir: by.hadir.count,
    },
    {
      status: 'tidak_hadir',
      label: 'Tidak Hadir',
      count: by.tidak_hadir.count,
      pax: by.tidak_hadir.pax,
      color: 'var(--chart-2)',
      tidak_hadir: by.tidak_hadir.count,
    },
    {
      status: 'ragu',
      label: 'Ragu',
      count: by.ragu.count,
      pax: by.ragu.pax,
      color: 'var(--chart-3)',
      ragu: by.ragu.count,
    },
  ]
})

const chartSlices = computed(() => attendanceRows.value.filter((row) => row.count > 0))

const donutTooltip = componentToString(chartConfig, ChartTooltipContent, { hideLabel: true })
</script>

<template>
  <div class="flex flex-col gap-6">
    <PageHeader title="Statistik" description="Kunjungan, tautan dibuka, dan rekap RSVP.">
      <template #actions>
        <Button variant="outline" size="sm" as-child>
          <RouterLink :to="{ name: 'invitation-edit', params: { id: invitationId } }">
            <ArrowLeftIcon data-icon="inline-start" aria-hidden="true" />
            Kembali ke Editor
          </RouterLink>
        </Button>
        <Button variant="outline" size="sm" as-child>
          <RouterLink :to="{ name: 'invitation-guests', params: { id: invitationId } }">
            <UsersIcon data-icon="inline-start" aria-hidden="true" />
            Daftar Tamu
          </RouterLink>
        </Button>
        <Button variant="outline" size="sm" as-child>
          <RouterLink :to="{ name: 'invitation-rsvps', params: { id: invitationId } }">
            <MessageSquareQuoteIcon data-icon="inline-start" aria-hidden="true" />
            RSVP &amp; Ucapan
          </RouterLink>
        </Button>
      </template>
    </PageHeader>

    <template v-if="loading">
      <div class="grid grid-cols-1 gap-4 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
        <Card v-for="i in 4" :key="i">
          <CardHeader>
            <Skeleton class="h-4 w-24" />
            <Skeleton class="h-8 w-28" />
          </CardHeader>
          <CardContent>
            <Skeleton class="h-4 w-36" />
          </CardContent>
        </Card>
      </div>

      <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <Skeleton class="h-5 w-40" />
            <Skeleton class="h-4 w-56" />
          </CardHeader>
          <CardContent class="flex justify-center py-6">
            <Skeleton class="size-48 rounded-full" />
          </CardContent>
        </Card>
        <GuestQuotaCard :invitation-id="invitationId" loading />
      </div>
    </template>

    <Alert v-else-if="error" variant="destructive">
      <TriangleAlertIcon aria-hidden="true" />
      <AlertTitle>Gagal memuat statistik</AlertTitle>
      <AlertDescription class="flex flex-col items-start gap-3">
        <p>{{ error }}</p>
        <Button variant="outline" size="sm" @click="loadStats">Coba lagi</Button>
      </AlertDescription>
    </Alert>

    <Empty v-else-if="isEmpty" class="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <UsersIcon />
        </EmptyMedia>
        <EmptyTitle>Belum ada tamu maupun RSVP</EmptyTitle>
        <EmptyDescription>
          Tambahkan daftar tamu untuk membagikan tautan personal dan mulai memantau statistik
          kehadiran.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button as-child>
          <RouterLink :to="{ name: 'invitation-guests', params: { id: invitationId } }">
            <PlusIcon data-icon="inline-start" aria-hidden="true" />
            Tambah Tamu
          </RouterLink>
        </Button>
      </EmptyContent>
    </Empty>

    <template v-else-if="stats">
      <StatCards :items="statCards" />

      <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Rekap RSVP</CardTitle>
            <CardDescription>
              Total {{ formatNumber(stats.rsvps.total) }} respons masuk.
            </CardDescription>
          </CardHeader>
          <CardContent class="flex flex-col gap-4">
            <div v-if="stats.rsvps.total === 0" class="py-10 text-center text-sm text-muted-foreground">
              Belum ada RSVP yang masuk.
            </div>

            <template v-else>
              <ChartContainer :config="chartConfig" class="mx-auto aspect-square max-h-[240px]">
                <VisSingleContainer :data="chartSlices">
                  <VisDonut
                    :value="(d: RsvpChartDatum) => d.count"
                    :color="(d: RsvpChartDatum) => d.color"
                    :arc-width="44"
                    :central-label="formatNumber(stats.rsvps.total)"
                    central-sub-label="Total RSVP"
                  />
                  <ChartTooltip :triggers="{ [Donut.selectors.segment]: donutTooltip }" />
                </VisSingleContainer>
              </ChartContainer>

              <div class="grid grid-cols-3 gap-2 border-t pt-4 text-center">
                <div v-for="row in attendanceRows" :key="row.status" class="flex flex-col gap-0.5">
                  <div class="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                    <span
                      class="size-2 shrink-0 rounded-xs"
                      :style="{ backgroundColor: row.color }"
                    />
                    <span>{{ row.label }}</span>
                  </div>
                  <p class="text-lg font-semibold tabular-nums">{{ formatNumber(row.count) }}</p>
                  <p v-if="row.status === 'hadir'" class="text-[11px] text-muted-foreground tabular-nums">
                    {{ formatNumber(row.pax) }} orang
                  </p>
                </div>
              </div>
            </template>
          </CardContent>
        </Card>

        <GuestQuotaCard
          :total="stats.guests.total"
          :quota="stats.guests.quota"
          :invitation-id="invitationId"
        />
      </div>
    </template>
  </div>
</template>
