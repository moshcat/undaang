<script setup lang="ts">
import type { ThemeVariant } from '../themes'

const { coupleTitle, watermark, variant } = defineProps<{
  coupleTitle: string
  watermark: boolean
  variant: ThemeVariant
}>()
</script>

<template>
  <footer class="inv-section inv-footer border-t px-5 py-10 text-center" :class="variant.divider">
    <p class="text-xs opacity-70">Terima kasih atas doa restu Anda</p>
    <p class="inv-title mt-1 text-lg font-semibold" :class="variant.heading">{{ coupleTitle }}</p>
    <p v-if="watermark" class="mt-6 text-[11px] opacity-55">Dibuat dengan undaang</p>
  </footer>
</template>

