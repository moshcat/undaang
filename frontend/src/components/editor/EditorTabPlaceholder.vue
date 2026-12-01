<script setup lang="ts">
import { LockIcon } from '@lucide/vue'

defineProps<{
  title: string
  description: string
  disabled?: boolean
}>()
</script>

<template>
  <div
    class="flex flex-col gap-2 rounded-2xl border border-dashed p-6"
    :class="disabled ? 'opacity-60' : ''"
  >
    <p class="font-medium">{{ title }}</p>
    <p class="text-sm text-muted-foreground">{{ description }}</p>
    <p v-if="disabled" class="flex items-center gap-1.5 text-xs text-muted-foreground">
      <LockIcon class="size-3.5" aria-hidden="true" />
      Semua isian dikunci karena undangan ditangguhkan admin.
    </p>
  </div>
</template>
