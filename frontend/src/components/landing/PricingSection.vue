<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { CheckIcon, XIcon } from '@lucide/vue'
import type { Plan } from '@/api/types'
import { formatRupiah } from '@/lib/format'
import { PLAN_FEATURES, PLAN_LABELS, PLAN_PRICES } from '@/lib/labels'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

defineProps<{ ctaTo: string }>()

const PLANS: Plan[] = ['free', 'basic', 'premium']

const PLAN_DESCRIPTIONS: Record<Plan, string> = {
  free: 'Coba fitur dasar dan bagikan undangan pertamamu.',
  basic: 'Untuk tamu lebih banyak dan galeri foto lebih lega.',
  premium: 'Semua fitur, termasuk impor tamu dan ekspor RSVP.',
}

function priceLabel(plan: Plan) {
  return formatRupiah(PLAN_PRICES[plan])
}
</script>

<template>
  <section id="harga" class="scroll-mt-20 border-t border-border bg-muted/40">
    <div class="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
      <h2
        id="harga-title"
        class="text-2xl font-semibold tracking-tight text-foreground md:text-3xl"
      >
        Harga paket
      </h2>
      <p class="mt-2 max-w-2xl text-muted-foreground">
        Bayar sekali untuk satu masa aktif. Tidak ada tagihan bulanan.
      </p>

      <ul class="mt-8 grid gap-4 md:grid-cols-3" aria-labelledby="harga-title">
        <li v-for="plan in PLANS" :key="plan">
          <Card
            class="h-full border-2"
            :class="plan === 'basic' ? 'border-primary' : 'border-border'"
          >
            <CardHeader>
              <CardTitle class="flex flex-wrap items-center gap-2">
                {{ PLAN_LABELS[plan].label }}
                <Badge v-if="plan === 'basic'">Paling populer</Badge>
              </CardTitle>
            </CardHeader>

            <CardContent class="flex flex-col gap-4">
              <div>
                <p class="text-2xl font-semibold tracking-tight text-foreground">
                  {{ priceLabel(plan) }}
                </p>
                <p class="text-xs text-muted-foreground">
                  {{ plan === 'free' ? 'Tanpa biaya' : 'Sekali bayar' }}
                </p>
              </div>

              <p class="min-h-10 text-sm text-muted-foreground">{{ PLAN_DESCRIPTIONS[plan] }}</p>

              <ul class="flex flex-col gap-2">
                <li
                  v-for="feature in PLAN_FEATURES[plan]"
                  :key="feature.label"
                  class="flex items-start gap-2 text-sm"
                >
                  <CheckIcon
                    v-if="feature.included"
                    class="mt-0.5 size-4 shrink-0 text-foreground"
                    aria-hidden="true"
                  />
                  <XIcon
                    v-else
                    class="mt-0.5 size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <span :class="feature.included ? 'text-foreground' : 'text-muted-foreground'">
                    <span class="sr-only"
                      >{{ feature.included ? 'Termasuk' : 'Tidak termasuk' }}:
                    </span>
                    {{ feature.label }}
                  </span>
                </li>
              </ul>
            </CardContent>
          </Card>
        </li>
      </ul>

      <div class="mt-8 flex flex-col items-center gap-2 text-center">
        <Button size="lg" class="h-11" as-child>
          <RouterLink :to="ctaTo">Mulai dengan paket gratis</RouterLink>
        </Button>
        <p class="text-xs text-muted-foreground">Pembayaran paket berbayar diproses lewat DOKU.</p>
      </div>
    </div>
  </section>
</template>
