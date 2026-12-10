<script setup lang="ts">
import { SmartphoneIcon } from '@lucide/vue'
</script>

<template>
  <!-- Phone frame placeholder; the real rendered invitation replaces the screen in T-12. -->
  <div class="mx-auto w-full max-w-[320px]">
    <div class="rounded-[2rem] border-8 border-foreground/90 bg-foreground/90 p-1 shadow-xl">
      <div
        class="relative flex aspect-[9/18] flex-col items-center justify-center gap-3 overflow-hidden rounded-[1.35rem] bg-background px-6 text-center"
      >
        <span class="absolute top-2 h-1.5 w-14 rounded-full bg-foreground/20" aria-hidden="true" />
        <SmartphoneIcon class="size-8 text-muted-foreground" aria-hidden="true" />
        <p class="text-sm font-medium">Pratinjau undangan</p>
        <p class="text-xs text-muted-foreground">
          Tampilan undanganmu akan muncul di bingkai ini setelah data disimpan.
        </p>
      </div>
    </div>
  </div>
</template>
