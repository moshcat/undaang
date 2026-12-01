<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { Button } from '@/components/ui/button'

defineProps<{ ctaTo: string }>()
</script>

<template>
  <section class="mx-auto w-full max-w-4xl px-4 py-16 text-center sm:px-6 md:py-24">
    <h1
      class="text-balance text-3xl font-semibold tracking-tight text-foreground sm:text-4xl md:text-5xl"
    >
      Undangan pernikahan digital, satu tautan untuk semua tamu
    </h1>
    <p
      class="mx-auto mt-4 max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground md:text-lg"
    >
      Susun undangan, kirim tautan personal ke tiap tamu, lalu kumpulkan konfirmasi kehadiran dan
      ucapan di satu tempat.
    </p>

    <div class="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
      <Button size="lg" class="h-11 w-full sm:w-auto" as-child>
        <RouterLink :to="ctaTo">Buat Undangan Gratis</RouterLink>
      </Button>
      <Button variant="outline" size="lg" class="h-11 w-full sm:w-auto" as-child>
        <a href="#tema">Lihat tema</a>
      </Button>
    </div>

    <p class="mt-4 text-sm text-muted-foreground">
      Mulai gratis. Paket berbayar dibayar sekali, bukan langganan.
    </p>
  </section>
</template>
