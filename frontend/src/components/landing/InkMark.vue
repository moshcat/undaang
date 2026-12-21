<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue'
import { useIntersectionObserver } from '@vueuse/core'

const MARKS = {
  underline: {
    box: '0 0 300 84',
    path: 'M4 14C96 5 204 4 296 9 214 14 128 19 66 31c42-7 116-12 150-4 24 6-16 18-46 24 26-3 54-2 60 6 5 8-22 15-44 19',
  },
  spring: {
    box: '0 0 200 150',
    path: 'M78 6c28 8 34 24 4 32-34 9-70 18-74 34-3 12 30 6 56-4 24-9 40-14 40-4 1 14-34 22-36 38-2 13 26 4 46-8 18-11 32-17 34-6 1 11-24 22-22 34 2 10 24-2 40-14 14-10 24-14 30-10',
  },
  star: {
    box: '0 0 100 100',
    path: 'M52 4c-3 14-5 24-6 34C36 30 27 24 16 19c6 11 12 19 19 27-11 2-21 5-31 10 13 1 24 1 35-1-5 10-9 20-11 32 9-8 15-16 21-26 4 11 9 21 16 32 0-13-1-24-5-36 11 4 22 7 35 7-10-8-19-13-30-18 9-5 18-12 25-21-12 2-22 6-32 11 0-11-2-21-6-32z',
  },
} as const

const { mark } = defineProps<{ mark: keyof typeof MARKS }>()

const shape = computed(() => MARKS[mark])
const svg = useTemplateRef<SVGSVGElement>('svg')
const drawn = shallowRef(false)

const { stop } = useIntersectionObserver(
  svg,
  ([entry]) => {
    if (!entry?.isIntersecting) return
    drawn.value = true
    stop()
  },
  { threshold: 0.4 },
)
</script>

<template>
  <svg ref="svg" :viewBox="shape.box" fill="none" aria-hidden="true" class="ink-mark">
    <path
      :d="shape.path"
      :class="{ drawn }"
      pathLength="1"
      stroke="currentColor"
      stroke-width="3"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
</template>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  path {
    stroke-dasharray: 1;
    stroke-dashoffset: 1;
    opacity: 0;
  }

  path.drawn {
    stroke-dashoffset: 0;
    opacity: 1;
    transition:
      stroke-dashoffset 1.4s cubic-bezier(0.45, 0, 0.2, 1) 0.2s,
      opacity 0.01s 0.2s;
  }
}
</style>
