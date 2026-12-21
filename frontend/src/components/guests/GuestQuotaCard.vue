<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowUpRightIcon, TriangleAlertIcon } from '@lucide/vue'
import type { Plan } from '@/api/types'
import { formatNumber } from '@/lib/format'
import { PLAN_LABELS } from '@/lib/labels'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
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
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'

const {
  total = 0,
  quota = 0,
  plan = undefined,
  invitationId,
  loading = false,
  error = null,
} = defineProps<{
  total?: number
  quota?: number
  plan?: Plan
  invitationId: string
  loading?: boolean
  error?: string | null
}>()

const emit = defineEmits<{ retry: [] }>()

const planLabel = computed(() => (plan ? PLAN_LABELS[plan] : null))
const percent = computed(() => (quota > 0 ? Math.min(100, Math.round((total / quota) * 100)) : 0))
const isNearFull = computed(() => quota > 0 && percent.value >= 90)
const remaining = computed(() => Math.max(0, quota - total))
</script>

<template>
  <Card v-if="loading">
    <CardHeader>
      <Skeleton class="h-4 w-24" />
      <Skeleton class="h-8 w-40" />
    </CardHeader>
    <CardContent class="flex flex-col gap-2">
      <Skeleton class="h-3 w-full rounded-full" />
      <Skeleton class="h-3 w-32" />
    </CardContent>
  </Card>

  <Card v-else-if="error">
    <CardContent class="pt-6">
      <Alert variant="destructive">
        <TriangleAlertIcon aria-hidden="true" />
        <AlertTitle>Gagal memuat kuota</AlertTitle>
        <AlertDescription class="flex flex-col items-start gap-3">
          <p>{{ error }}</p>
          <Button variant="outline" size="sm" @click="emit('retry')">Coba lagi</Button>
        </AlertDescription>
      </Alert>
    </CardContent>
  </Card>

  <Card v-else>
    <CardHeader>
      <CardDescription>Kuota tamu</CardDescription>
      <CardTitle class="text-2xl font-semibold tabular-nums">
        {{ formatNumber(total) }} / {{ formatNumber(quota) }} tamu
      </CardTitle>
      <CardAction v-if="planLabel">
        <Badge :variant="planLabel.variant" :class="planLabel.class">
          {{ planLabel.label }}
        </Badge>
      </CardAction>
    </CardHeader>

    <CardContent class="flex flex-col gap-2">
      <Progress :model-value="percent" :class="isNearFull ? '[&>div]:bg-warning' : ''" />
      <p class="text-xs text-muted-foreground">
        {{
          isNearFull
            ? 'Kuota hampir penuh. Upgrade paket untuk menambah tamu.'
            : `Sisa ${formatNumber(remaining)} tamu.`
        }}
      </p>
    </CardContent>

    <CardFooter v-if="isNearFull">
      <Button variant="outline" size="sm" as-child>
        <RouterLink :to="{ name: 'invitation-upgrade', params: { id: invitationId } }">
          <ArrowUpRightIcon data-icon="inline-start" />
          Upgrade paket
        </RouterLink>
      </Button>
    </CardFooter>
  </Card>
</template>
