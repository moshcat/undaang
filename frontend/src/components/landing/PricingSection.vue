<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { CheckIcon, XIcon } from '@lucide/vue'
import type { Plan } from '@/api/types'
import { formatRupiah } from '@/lib/format'
import { PLAN_FEATURES, PLAN_LABELS, PLAN_PRICES } from '@/lib/labels'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import SectionHeading from './SectionHeading.vue'

defineProps<{ ctaTo: string }>()

const PLANS: { plan: Plan; wash: string; description: string }[] = [
  {
    plan: 'free',
    wash: 'bg-wash-sage',
    description: 'Coba fitur dasar dan bagikan undangan pertamamu.',
  },
  {
    plan: 'basic',
    wash: 'bg-wash-peach',
    description: 'Untuk tamu lebih banyak dan galeri foto lebih lega.',
  },
  {
    plan: 'premium',
    wash: 'bg-wash-rose',
    description: 'Semua fitur, termasuk impor tamu dan ekspor RSVP.',
  },
]
</script>

<template>
  <section id="harga" class="scroll-mt-20" aria-labelledby="harga-title">
    <div class="mx-auto max-w-[90rem] px-4 pt-24 sm:px-6 md:pt-36">
      <SectionHeading id="harga-title" label="Harga">
        Bayar sekali
        <template #aside>
          <p class="max-w-xs text-base leading-relaxed md:pt-3">
            Satu pembayaran untuk satu masa aktif, tanpa tagihan bulanan. Pembayaran diproses lewat
            DOKU.
          </p>
        </template>
      </SectionHeading>

      <ul class="mt-12 grid gap-x-4 gap-y-14 md:mt-16 md:grid-cols-3" aria-labelledby="harga-title">
        <li v-for="{ plan, wash, description } in PLANS" :key="plan">
          <Card class="h-full gap-6 rounded-none bg-transparent py-0 shadow-none ring-0">
            <CardHeader
              class="flex min-h-56 flex-col justify-between gap-6 rounded-none p-4 md:min-h-72"
              :class="wash"
            >
              <CardTitle
                class="rounded-full border border-foreground px-3 py-0.5 text-sm font-medium"
              >
                {{ PLAN_LABELS[plan].label }}
              </CardTitle>
              <p class="font-display text-[clamp(3rem,5.4vw,5.25rem)] leading-none">
                {{ formatRupiah(PLAN_PRICES[plan]) }}
              </p>
            </CardHeader>

            <CardContent class="flex flex-1 flex-col gap-5 px-0">
              <p class="font-display text-2xl leading-tight">{{ description }}</p>
              <ul class="flex flex-col gap-2">
                <li
                  v-for="feature in PLAN_FEATURES[plan]"
                  :key="feature.label"
                  class="flex items-start gap-2.5 text-base"
                >
                  <CheckIcon
                    v-if="feature.included"
                    class="mt-1 size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <XIcon
                    v-else
                    class="mt-1 size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <span :class="!feature.included && 'text-muted-foreground'">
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

      <div class="mt-14 flex flex-wrap items-center gap-x-5 gap-y-3">
        <Button size="lg" class="h-12 px-6 text-base" as-child>
          <RouterLink :to="ctaTo">Mulai dengan paket gratis</RouterLink>
        </Button>
        <p class="text-base text-muted-foreground">
          Paket bisa dinaikkan kapan saja dari dashboard.
        </p>
      </div>
    </div>
  </section>
</template>
