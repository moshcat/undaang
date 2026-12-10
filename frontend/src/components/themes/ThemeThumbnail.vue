<script setup lang="ts">
import { computed } from 'vue'
import type { Theme } from '@/api/types'
import { getThemeVariant } from '@/components/invitation/themes'
import ThemeCoverThumbnail from './ThemeCoverThumbnail.vue'

const { theme } = defineProps<{ theme: Theme }>()

const variant = computed(() => getThemeVariant(theme.code))
const style = computed(() => ({
  '--primary': theme.defaults.primary_color,
  ...(variant.value.mutedForeground && { '--muted-foreground': variant.value.mutedForeground }),
}))
</script>

<template>
  <img
    v-if="theme.preview_url"
    :src="theme.preview_url"
    alt=""
    loading="lazy"
    class="size-full object-cover"
  />
  <ThemeCoverThumbnail v-else-if="theme.css_url || theme.html_url" :theme="theme" />
  <!-- No picture yet: a small cover drawn with the theme's own colours. -->
  <div v-else class="@container size-full" :class="variant.page" :style="style" aria-hidden="true">
    <div
      class="flex size-full flex-col items-center justify-center gap-[4cqw] p-[5cqw] text-center"
      :class="variant.cover"
    >
      <p class="text-[4cqw] font-medium tracking-widest whitespace-nowrap uppercase opacity-75">
        Undangan Pernikahan
      </p>
      <p class="text-[10cqw] leading-tight font-semibold whitespace-nowrap" :class="variant.heading">
        Raka <span :class="variant.accentText">&amp;</span> Sinta
      </p>
      <div class="w-4/5 rounded-[4cqw] px-[4cqw] py-[3cqw]" :class="variant.surface">
        <p class="text-[4cqw] leading-normal opacity-70">Kepada Yth.</p>
        <p class="text-[5.5cqw] leading-normal font-semibold">Nama Tamu</p>
      </div>
      <div class="h-[7cqw] w-1/2 rounded-full bg-primary" />
    </div>
  </div>
</template>
