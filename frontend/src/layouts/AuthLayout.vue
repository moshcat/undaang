<script setup lang="ts">
// Two-column page from the shadcn-vue `login-02` / `signup-02` blocks.
import { RouterLink, RouterView } from 'vue-router'
import gerbang from '@/assets/landing/gerbang.webp'
</script>

<template>
  <div class="grid min-h-svh lg:grid-cols-2">
    <div class="flex flex-col gap-4 p-6 md:p-10">
      <div class="flex justify-center gap-2 md:justify-start">
        <RouterLink to="/" class="text-lg font-semibold text-primary">undaang</RouterLink>
      </div>
      <div class="flex flex-1 items-center justify-center">
        <div class="w-full max-w-xs">
          <RouterView />
        </div>
      </div>
    </div>
    <div class="landing relative hidden bg-muted lg:block">
      <img
        :src="gerbang"
        alt=""
        class="absolute inset-0 size-full object-cover object-[50%_60%] mix-blend-multiply"
      />
    </div>
  </div>
</template>
