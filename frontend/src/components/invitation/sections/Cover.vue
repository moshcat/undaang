<script setup lang="ts">
import { computed } from 'vue'
import { CalendarIcon, ChevronDownIcon, MailOpenIcon } from '@lucide/vue'
import type { PublicInvitation } from '@/api/types'
import { formatDate } from '@/lib/format'
import type { ThemeVariant } from '../themes'
import { Button } from '@/components/ui/button'

const {
  couple,
  guest,
  firstEventDate,
  opened,
  variant,
} = defineProps<{
  couple: PublicInvitation['couple']
  guest: PublicInvitation['guest']
  firstEventDate: string | null
  opened: boolean
  variant: ThemeVariant
}>()

const emit = defineEmits<{ open: [] }>()

const groomName = computed(() => couple.groom.nickname || couple.groom.name || 'Mempelai Pria')
const brideName = computed(() => couple.bride.nickname || couple.bride.name || 'Mempelai Wanita')
</script>

<template>
  <section
class="inv-section inv-cover relative flex min-h-[var(--cover-min-height,78svh)] flex-col items-center justify-center px-6 py-14 text-center"
    :class="variant.cover"
  >
    <p class="inv-eyebrow text-xs font-medium tracking-[0.25em] uppercase opacity-75">Undangan Pernikahan</p>

    <h1 class="inv-names mt-4 text-3xl leading-tight font-semibold sm:text-4xl" :class="variant.heading">
      <span class="inv-groom">{{ groomName }}</span>
      <span class="inv-and">{{ ' & ' }}</span>
      <span class="inv-bride">{{ brideName }}</span>
    </h1>

    <div
      v-if="firstEventDate"
      class="inv-date mt-4 inline-flex items-center gap-2 text-sm opacity-85"
    >
      <CalendarIcon class="size-4" aria-hidden="true" />
      <span>{{ formatDate(firstEventDate) }}</span>
    </div>

    <div
      v-if="guest"
      class="inv-card inv-guest mt-8 w-full max-w-xs rounded-xl px-4 py-3 text-center"
      :class="variant.surface"
    >
      <p class="text-xs opacity-70">Kepada Yth.</p>
      <p class="mt-1 text-base font-semibold">{{ guest.name }}</p>
      <p v-if="guest.group" class="mt-0.5 text-xs opacity-70">{{ guest.group }}</p>
    </div>

    <div class="inv-open mt-8">
      <Button v-if="!opened" type="button" size="lg" @click="emit('open')">
        <MailOpenIcon data-icon="inline-start" aria-hidden="true" />
        Buka Undangan
      </Button>
      <div v-else class="inline-flex items-center gap-1.5 text-xs opacity-65">
        <ChevronDownIcon class="size-4" aria-hidden="true" />
        <span>Gulir ke bawah</span>
      </div>
    </div>
  </section>
</template>

