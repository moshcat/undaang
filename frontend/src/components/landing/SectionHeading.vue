<script setup lang="ts">
defineProps<{ id: string; label: string }>()
</script>

<template>
  <div>
    <p class="flex items-center gap-2 border-b border-border pb-3 text-sm">
      <span class="size-1.5 rounded-full bg-foreground" aria-hidden="true" />
      {{ label }}
    </p>
    <div class="mt-4 flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
      <h2 :id="id" class="font-display text-[clamp(2.4rem,6vw,4.75rem)] leading-[1.02]">
        <slot />
      </h2>
      <slot name="aside" />
    </div>
  </div>
</template>
