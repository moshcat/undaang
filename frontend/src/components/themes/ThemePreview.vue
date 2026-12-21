<script setup lang="ts">
import { computed } from 'vue'
import type { Theme } from '@/api/types'
import type { ThemeDesign } from '@/lib/themeFiles'
import InvitationRenderer from '@/components/invitation/InvitationRenderer.vue'
import { sampleInvitation } from './sampleInvitation'

const props = defineProps<{
  theme: Pick<Theme, 'code' | 'name' | 'defaults' | 'css_url' | 'html_url'>
  design?: ThemeDesign | null
}>()

const invitation = computed(() => sampleInvitation(props.theme))
</script>

<template>
  <section aria-label="Pratinjau tema" class="flex min-h-0 flex-col gap-2">
    <p class="text-sm font-medium">Pratinjau</p>
    <div
      class="h-[36rem] overflow-y-auto overscroll-contain rounded-2xl border bg-background lg:h-full"
      tabindex="0"
    >
      <InvitationRenderer :invitation="invitation" :design="design" preview />
    </div>
  </section>
</template>
