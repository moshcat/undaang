<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef } from 'vue'
import type { ThemeVariant } from '../themes'

const { targetIso, variant } = defineProps<{
  targetIso: string
  variant: ThemeVariant
}>()

const nowMs = shallowRef(Date.now())
let timerId: ReturnType<typeof setInterval> | null = null

onMounted(() => {
  timerId = setInterval(() => {
    nowMs.value = Date.now()
  }, 1000)
})

onBeforeUnmount(() => {
  if (timerId !== null) {
    clearInterval(timerId)
    timerId = null
  }
})

const remaining = computed(() => {
  const targetMs = new Date(targetIso).getTime()
  if (Number.isNaN(targetMs)) {
    return { passed: true, days: 0, hours: 0, minutes: 0, seconds: 0 }
  }
  const diffSec = Math.max(0, Math.floor((targetMs - nowMs.value) / 1000))
  if (diffSec === 0) {
    return { passed: true, days: 0, hours: 0, minutes: 0, seconds: 0 }
  }
  const days = Math.floor(diffSec / 86_400)
  const hours = Math.floor((diffSec % 86_400) / 3_600)
  const minutes = Math.floor((diffSec % 3_600) / 60)
  const seconds = diffSec % 60
  return { passed: false, days, hours, minutes, seconds }
})

const boxes = computed(() => [
  { label: 'Hari', value: remaining.value.days },
  { label: 'Jam', value: remaining.value.hours },
  { label: 'Menit', value: remaining.value.minutes },
  { label: 'Detik', value: remaining.value.seconds },
])
</script>

<template>
  <section class="inv-section inv-countdown px-5 py-8 text-center">
    <p class="inv-eyebrow text-xs font-medium tracking-[0.2em] uppercase opacity-70">Menuju Hari Bahagia</p>

    <p v-if="remaining.passed" class="mt-4 text-sm font-medium" :class="variant.accentText">
      Acara telah berlangsung
    </p>

    <div v-else class="mt-4 inv-grid grid grid-cols-4 gap-2.5">
      <div
        v-for="box in boxes"
        :key="box.label"
        class="inv-card rounded-xl px-2 py-3"
        :class="variant.surface"
      >
        <p class="text-2xl font-semibold tabular-nums" :class="variant.accentText">
          {{ String(box.value).padStart(2, '0') }}
        </p>
        <p class="mt-0.5 text-[11px] uppercase opacity-70">{{ box.label }}</p>
      </div>
    </div>
  </section>
</template>

