<script setup lang="ts">
import { computed, shallowRef, useId } from 'vue'
import { ChevronRightIcon } from '@lucide/vue'
import type { Plan, Theme } from '@/api/types'
import { PLAN_LABELS } from '@/lib/labels'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import ThemeCatalogDialog from './ThemeCatalogDialog.vue'
import ThemeThumbnail from './ThemeThumbnail.vue'

const props = defineProps<{
  themes: Theme[]
  selectedId: string
  allowedTiers: readonly Plan[]
  /** Lets themes outside the plan be picked, to preview them. */
  previewLocked?: boolean
  /** Id of the element that names this control. */
  labelledby: string
  disabled?: boolean
}>()
const emit = defineEmits<{ pick: [id: string] }>()

const buttonId = useId()
const catalogOpen = shallowRef(false)
const selectedTheme = computed(() => props.themes.find((theme) => theme.id === props.selectedId))
</script>

<template>
  <Button
    type="button"
    variant="outline"
    :aria-labelledby="`${labelledby} ${buttonId}`"
    :disabled="disabled"
    aria-haspopup="dialog"
    class="h-auto w-full justify-start gap-3 rounded-2xl p-3 text-left"
    @click="catalogOpen = true"
  >
    <span
      v-if="selectedTheme"
      class="aspect-3/4 w-24 shrink-0 overflow-hidden rounded-xl border"
    >
      <ThemeThumbnail :theme="selectedTheme" />
    </span>
    <span :id="buttonId" class="flex min-w-0 flex-1 flex-col items-start gap-1.5">
      <template v-if="selectedTheme">
        <span class="max-w-full truncate">{{ selectedTheme.name }}</span>
        <Badge
          :variant="PLAN_LABELS[selectedTheme.tier].variant"
          :class="PLAN_LABELS[selectedTheme.tier].class"
        >
          {{ PLAN_LABELS[selectedTheme.tier].label }}
        </Badge>
      </template>
      <span class="font-normal text-muted-foreground">
        {{ selectedTheme ? 'Ganti tema' : 'Pilih tema' }}
      </span>
    </span>
    <ChevronRightIcon class="text-muted-foreground" aria-hidden="true" />
  </Button>

  <ThemeCatalogDialog
    v-model:open="catalogOpen"
    :themes="themes"
    :selected-id="selectedId"
    :allowed-tiers="allowedTiers"
    :preview-locked="previewLocked"
    @pick="emit('pick', $event)"
  />
</template>
