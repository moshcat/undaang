<script setup lang="ts">
import { computed, onMounted, shallowRef, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { toast } from 'vue-sonner'
import {
  ArrowLeftIcon,
  CheckIcon,
  LockIcon,
  ShieldCheckIcon,
  TriangleAlertIcon,
  XIcon,
} from '@lucide/vue'
import { api, unwrap } from '@/api/client'
import { toUserMessage } from '@/api/errors'
import type { Invitation, OrderBody } from '@/api/types'
import { formatDate, formatRupiah } from '@/lib/format'
import { invitationTitle } from '@/lib/invitation'
import { PLAN_FEATURES, PLAN_LABELS, PLAN_PRICES } from '@/lib/labels'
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
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'

type PaidPlan = OrderBody['plan']

const PLAN_OPTIONS: readonly {
  id: PaidPlan
  durationLabel: string
  tagline: string
}[] = [
  {
    id: 'basic',
    durationLabel: '180 hari',
    tagline: 'Cocok untuk acara inti tanpa watermark dengan musik & amplop digital.',
  },
  {
    id: 'premium',
    durationLabel: '365 hari',
    tagline: 'Semua tema, kuota 1.000 tamu, impor CSV, dan ekspor RSVP.',
  },
]

const route = useRoute()
const invitationId = computed(() => (typeof route.params.id === 'string' ? route.params.id : ''))

const invitation = shallowRef<Invitation | null>(null)
const loading = shallowRef(true)
const error = shallowRef<string | null>(null)
const selectedPlan = shallowRef<PaidPlan>('basic')
const submitting = shallowRef(false)

const isCurrentPlanActive = computed(() => {
  const inv = invitation.value
  if (!inv) return false
  if (!inv.plan_expires_at) return inv.plan !== 'free'
  return new Date(inv.plan_expires_at).getTime() > Date.now()
})

function isPlanDisabled(plan: PaidPlan): boolean {
  const inv = invitation.value
  if (!inv) return false
  return inv.plan === 'premium' && isCurrentPlanActive.value && plan === 'basic'
}

async function loadInvitation() {
  const id = invitationId.value
  if (!id) return

  loading.value = true
  error.value = null
  try {
    const { data } = await unwrap(
      api.GET('/api/v1/invitations/{id}', { params: { path: { id } } }),
    )
    invitation.value = data
    if (data.plan === 'premium' || data.plan === 'basic') {
      selectedPlan.value = 'premium'
    } else {
      selectedPlan.value = 'basic'
    }
  } catch (err) {
    invitation.value = null
    error.value = toUserMessage(err)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void loadInvitation()
})

watch(invitationId, (next, prev) => {
  if (next && next !== prev) void loadInvitation()
})

const selectedOption = computed(
  () => PLAN_OPTIONS.find((opt) => opt.id === selectedPlan.value) ?? PLAN_OPTIONS[0]!,
)

const currentPlanBadge = computed(() =>
  invitation.value ? PLAN_LABELS[invitation.value.plan] : null,
)

async function proceedToPayment() {
  const inv = invitation.value
  if (!inv || submitting.value || isPlanDisabled(selectedPlan.value)) return

  submitting.value = true
  try {
    const { data } = await unwrap(
      api.POST('/api/v1/orders', {
        body: {
          invitation_id: inv.id,
          plan: selectedPlan.value,
        },
      }),
    )
    if (!data.payment_url) {
      toast.error('Tautan pembayaran tidak tersedia. Coba lagi nanti.')
      return
    }
    window.location.href = data.payment_url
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
      title="Upgrade Paket"
      description="Pilih paket Basic atau Premium untuk undangan ini."
    >
      <template #actions>
        <Button variant="outline" size="sm" as-child>
          <RouterLink :to="{ name: 'invitation-edit', params: { id: invitationId } }">
            <ArrowLeftIcon data-icon="inline-start" aria-hidden="true" />
            Kembali ke Editor
          </RouterLink>
        </Button>
      </template>
    </PageHeader>

    <div v-if="loading" class="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div class="flex flex-col gap-4">
        <Skeleton class="h-56 w-full rounded-xl" />
        <Skeleton class="h-56 w-full rounded-xl" />
      </div>
      <Skeleton class="h-72 w-full rounded-xl" />
    </div>

    <Alert v-else-if="error" variant="destructive">
      <TriangleAlertIcon aria-hidden="true" />
      <AlertTitle>Gagal memuat data undangan</AlertTitle>
      <AlertDescription class="flex flex-col items-start gap-3">
        <p>{{ error }}</p>
        <Button variant="outline" size="sm" @click="loadInvitation">Coba lagi</Button>
      </AlertDescription>
    </Alert>

    <div v-else-if="invitation" class="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
      <div class="flex flex-col gap-4">
        <div
          v-if="currentPlanBadge"
          class="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card px-4 py-3 text-sm"
        >
          <div class="flex items-center gap-2">
            <span class="text-muted-foreground">Paket saat ini:</span>
            <Badge :variant="currentPlanBadge.variant" :class="currentPlanBadge.class">
              {{ currentPlanBadge.label }}
            </Badge>
          </div>
          <span v-if="invitation.plan_expires_at" class="text-xs text-muted-foreground">
            {{ isCurrentPlanActive ? 'Aktif hingga' : 'Berakhir pada' }}
            {{ formatDate(invitation.plan_expires_at) }}
          </span>
        </div>

        <RadioGroup v-model="selectedPlan" class="grid gap-4">
          <Label
            v-for="option in PLAN_OPTIONS"
            :key="option.id"
            :for="`plan-${option.id}`"
            class="block font-normal"
            :class="isPlanDisabled(option.id) ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'"
          >
            <Card
              class="transition-colors"
              :class="
                selectedPlan === option.id && !isPlanDisabled(option.id)
                  ? 'border-primary ring-1 ring-primary'
                  : ''
              "
            >
              <CardHeader>
                <div class="flex items-start justify-between gap-3">
                  <div class="flex items-start gap-3">
                    <RadioGroupItem
                      :id="`plan-${option.id}`"
                      :value="option.id"
                      :disabled="isPlanDisabled(option.id)"
                      class="mt-1"
                    />
                    <div>
                      <div class="flex flex-wrap items-center gap-2">
                        <CardTitle class="text-lg">
                          {{ PLAN_LABELS[option.id].label }}
                        </CardTitle>
                        <Badge variant="outline">{{ option.durationLabel }}</Badge>
                      </div>
                      <CardDescription class="mt-1">{{ option.tagline }}</CardDescription>
                    </div>
                  </div>

                  <p class="shrink-0 text-xl font-semibold tabular-nums">
                    {{ formatRupiah(PLAN_PRICES[option.id]) }}
                  </p>
                </div>
              </CardHeader>

              <CardContent class="flex flex-col gap-3">
                <ul class="grid gap-2 text-sm sm:grid-cols-2">
                  <li
                    v-for="feat in PLAN_FEATURES[option.id]"
                    :key="feat.label"
                    class="flex items-center gap-2"
                    :class="feat.included ? '' : 'text-muted-foreground line-through'"
                  >
                    <CheckIcon
                      v-if="feat.included"
                      class="size-4 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <XIcon
                      v-else
                      class="size-4 shrink-0 text-muted-foreground/70"
                      aria-hidden="true"
                    />
                    <span>{{ feat.label }}</span>
                  </li>
                </ul>

                <p
                  v-if="isPlanDisabled(option.id)"
                  class="flex items-center gap-1.5 rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground"
                >
                  <LockIcon class="size-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    Tidak dapat memilih paket lebih rendah selama paket Premium masih aktif.
                  </span>
                </p>
              </CardContent>
            </Card>
          </Label>
        </RadioGroup>
      </div>

      <Card class="lg:sticky lg:top-6">
        <CardHeader>
          <CardTitle class="text-base">Ringkasan Upgrade</CardTitle>
          <CardDescription>Periksa detail paket sebelum melanjutkan pembayaran.</CardDescription>
        </CardHeader>

        <CardContent class="flex flex-col gap-3 text-sm">
          <div class="flex items-center justify-between gap-2">
            <span class="text-muted-foreground">Undangan</span>
            <span class="truncate font-medium">{{ invitationTitle(invitation) }}</span>
          </div>
          <div class="flex items-center justify-between gap-2">
            <span class="text-muted-foreground">Paket</span>
            <span class="font-medium">{{ PLAN_LABELS[selectedPlan].label }}</span>
          </div>
          <div class="flex items-center justify-between gap-2">
            <span class="text-muted-foreground">Masa aktif</span>
            <span class="font-medium">{{ selectedOption.durationLabel }}</span>
          </div>

          <Separator />

          <div class="flex items-center justify-between gap-2 text-base font-semibold">
            <span>Total</span>
            <span class="tabular-nums">{{ formatRupiah(PLAN_PRICES[selectedPlan]) }}</span>
          </div>

          <p class="flex items-center gap-1.5 text-xs text-muted-foreground">
            <ShieldCheckIcon class="size-4 shrink-0" aria-hidden="true" />
            <span>Pembayaran diproses aman melalui DOKU</span>
          </p>
        </CardContent>

        <CardFooter>
          <Button
            type="button"
            class="w-full"
            :disabled="submitting || isPlanDisabled(selectedPlan)"
            @click="proceedToPayment"
          >
            <Spinner v-if="submitting" data-icon="inline-start" />
            Lanjut ke Pembayaran
          </Button>
        </CardFooter>
      </Card>
    </div>
  </div>
</template>
