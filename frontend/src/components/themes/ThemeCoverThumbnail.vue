<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import { useElementSize } from '@vueuse/core'
import type { Theme } from '@/api/types'
import { useThemeCss } from '@/composables/useThemeCss'
import Cover from '@/components/invitation/sections/Cover.vue'
import { getThemeVariant } from '@/components/invitation/themes'
import { themeVars } from '@/components/invitation/themeVars'
import { sampleInvitation } from './sampleInvitation'

const { theme } = defineProps<{ theme: Theme }>()

// The cover is drawn at phone size and shrunk, so it looks as it does on a phone.
const WIDTH = 390
const HEIGHT = 520

const frame = useTemplateRef<HTMLElement>('frame')
const { width } = useElementSize(frame)

const { scopeId, styleSheet, loading } = useThemeCss(() => theme.css_url)
const variant = computed(() => getThemeVariant(theme.code))
const invitation = computed(() => sampleInvitation(theme))
const style = computed(() => ({
  ...themeVars(invitation.value),
  '--primary': theme.defaults.primary_color,
  '--cover-min-height': `${HEIGHT}px`,
  width: `${WIDTH}px`,
  height: `${HEIGHT}px`,
  transform: `scale(${width.value / WIDTH})`,
}))
</script>

<template>
  <div ref="frame" class="size-full overflow-hidden" inert aria-hidden="true">
    <div
      class="inv-page origin-top-left overflow-hidden"
      :class="[variant.page, (loading || width === 0) && 'invisible']"
      :style="style"
      :data-theme-scope="scopeId"
    >
      <component :is="'style'" v-if="styleSheet">{{ styleSheet }}</component>
      <Cover
        :couple="invitation.couple"
        :guest="null"
        :first-event-date="null"
        opened
        :variant="variant"
      />
    </div>
  </div>
</template>
