<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { CheckIcon, LockIcon } from '@lucide/vue'
import type { Plan, Theme } from '@/api/types'
import { PLAN_LABELS } from '@/lib/labels'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import ThemeThumbnail from './ThemeThumbnail.vue'

const { themes, selectedId, allowedTiers, previewLocked = false } = defineProps<{
  themes: Theme[]
  selectedId: string
  /** Themes of any other tier are shown with a lock. */
  allowedTiers: readonly Plan[]
  /** Lets locked themes be picked, to preview them. */
  previewLocked?: boolean
}>()
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ pick: [id: string] }>()

type Sort = 'cheapest' | 'premium' | 'name'
const SORT_LABELS: Record<Sort, string> = {
  cheapest: 'Gratis dulu',
  premium: 'Premium dulu',
  name: 'Nama A–Z',
}
const TIER_ORDER: Record<Plan, number> = { free: 0, basic: 1, premium: 2 }

const sort = shallowRef<Sort>('cheapest')

const sortedThemes = computed(() => {
  const direction = sort.value === 'premium' ? -1 : 1
  return [...themes].sort((a, b) => {
    const byTier = sort.value === 'name' ? 0 : TIER_ORDER[a.tier] - TIER_ORDER[b.tier]
    return byTier * direction || a.name.localeCompare(b.name, 'id')
  })
})

function isLocked(theme: Theme) {
  return !allowedTiers.includes(theme.tier)
}

function pick(theme: Theme) {
  emit('pick', theme.id)
  open.value = false
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent
      class="max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)] sm:max-w-2xl lg:max-w-5xl"
    >
      <DialogHeader class="flex-row flex-wrap items-end justify-between gap-3 pr-10 text-left">
        <div class="flex flex-col gap-1.5">
          <DialogTitle>Pilih Tema</DialogTitle>
          <DialogDescription>
            {{
              previewLocked
                ? 'Tema bergembok bisa dicoba dulu, lalu di-upgrade untuk menyimpannya.'
                : 'Tema Basic dan Premium terbuka setelah undangan di-upgrade.'
            }}
          </DialogDescription>
        </div>
        <Select v-model="sort">
          <SelectTrigger class="w-40" aria-label="Urutkan tema">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem v-for="(label, value) in SORT_LABELS" :key="value" :value="value">
              {{ label }}
            </SelectItem>
          </SelectContent>
        </Select>
      </DialogHeader>

      <ul
        class="-m-2 grid grid-cols-2 content-start gap-4 overflow-y-auto p-2 sm:grid-cols-3 lg:grid-cols-5"
        aria-label="Katalog tema"
      >
        <li v-for="theme in sortedThemes" :key="theme.id">
          <button
            type="button"
            class="flex w-full flex-col gap-2 rounded-2xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed"
            :disabled="isLocked(theme) && !previewLocked"
            :aria-pressed="theme.id === selectedId"
            @click="pick(theme)"
          >
            <span
              class="relative block aspect-3/4 w-full overflow-hidden rounded-2xl border transition-shadow"
              :class="
                theme.id === selectedId
                  ? 'border-primary ring-2 ring-primary'
                  : (!isLocked(theme) || previewLocked) && 'hover:shadow-lg'
              "
            >
              <ThemeThumbnail :theme="theme" />
              <span
                v-if="theme.id === selectedId || isLocked(theme)"
                class="absolute top-2 right-2 flex size-6 items-center justify-center rounded-full"
                :class="
                  theme.id === selectedId
                    ? 'bg-primary text-primary-foreground'
                    : 'border bg-background text-foreground'
                "
                aria-hidden="true"
              >
                <CheckIcon v-if="theme.id === selectedId" class="size-3.5" />
                <LockIcon v-else class="size-3.5" />
              </span>
            </span>
            <span class="flex w-full flex-col items-start gap-1 px-1 sm:flex-row sm:items-center sm:justify-between sm:gap-2">
              <span class="max-w-full truncate text-sm font-medium">{{ theme.name }}</span>
              <Badge
                :variant="PLAN_LABELS[theme.tier].variant"
                :class="PLAN_LABELS[theme.tier].class"
              >
                {{ PLAN_LABELS[theme.tier].label }}
              </Badge>
            </span>
            <span v-if="isLocked(theme)" class="sr-only">Terkunci, butuh paket berbayar</span>
          </button>
        </li>
      </ul>
    </DialogContent>
  </Dialog>
</template>
