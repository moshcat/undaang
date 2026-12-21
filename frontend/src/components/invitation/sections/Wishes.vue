<script setup lang="ts">
import type { PublicRsvp } from '@/api/types'
import { relativeTime } from '@/lib/format'
import { ATTENDANCE_LABELS } from '@/lib/labels'
import type { ThemeVariant } from '../themes'
import { Badge } from '@/components/ui/badge'

const { wishes, variant } = defineProps<{
  wishes: PublicRsvp[]
  variant: ThemeVariant
}>()
</script>

<template>
  <section class="inv-section inv-wishes px-5 py-10">
    <div class="inv-head text-center">
      <p class="inv-eyebrow text-xs font-medium tracking-[0.2em] uppercase opacity-70">Doa &amp; Ucapan</p>
      <h2 class="inv-title mt-1 text-2xl font-semibold" :class="variant.heading">Buku Ucapan</h2>
    </div>

    <p v-if="wishes.length === 0" class="mt-6 text-center text-sm opacity-65">
      Belum ada ucapan. Jadilah yang pertama mengirim doa dan ucapan.
    </p>

    <div v-else class="mt-6 flex flex-col gap-3">
      <article
        v-for="wish in wishes"
        :key="wish.id"
        class="inv-card rounded-2xl p-4"
        :class="variant.surface"
      >
        <div class="flex items-start justify-between gap-2">
          <div>
            <p class="text-sm font-semibold">{{ wish.name }}</p>
            <p class="text-[11px] opacity-60">{{ relativeTime(wish.createdAt) }}</p>
          </div>
          <Badge
            :variant="ATTENDANCE_LABELS[wish.attendance].variant"
            :class="ATTENDANCE_LABELS[wish.attendance].class"
          >
            {{ ATTENDANCE_LABELS[wish.attendance].label }}
          </Badge>
        </div>

        <p v-if="wish.message" class="mt-2.5 text-sm leading-relaxed whitespace-pre-line opacity-85">
          {{ wish.message }}
        </p>
      </article>
    </div>
  </section>
</template>

