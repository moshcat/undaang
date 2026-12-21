<script setup lang="ts">
import { RouterLink } from 'vue-router'
import amplop from '@/assets/landing/amplop.webp'

defineProps<{ ctaTo: string; isLoggedIn: boolean }>()

const year = new Date().getFullYear()

const LINKS = [
  { href: '#fitur', label: 'Fitur' },
  { href: '#tema', label: 'Tema' },
  { href: '#cara', label: 'Cara kerja' },
  { href: '#harga', label: 'Harga' },
  { href: '#faq', label: 'FAQ' },
]
</script>

<template>
  <footer class="landing-night bg-background text-foreground">
    <div class="mx-auto max-w-[90rem] px-4 pt-20 pb-8 sm:px-6 md:pt-28">
      <p class="text-3xl font-semibold tracking-tight">undaang</p>

      <div class="mt-14 grid items-end gap-12 md:grid-cols-2">
        <nav
          class="flex flex-col items-start font-display text-4xl md:text-5xl"
          aria-label="Navigasi footer"
        >
          <a
            v-for="link in LINKS"
            :key="link.href"
            :href="link.href"
            class="inline-flex min-h-12 items-center underline-offset-8 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >{{ link.label }}</a
          >
          <RouterLink
            v-if="!isLoggedIn"
            to="/login"
            class="inline-flex min-h-12 items-center underline-offset-8 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >Masuk</RouterLink
          >
          <RouterLink
            :to="ctaTo"
            class="inline-flex min-h-12 items-center underline-offset-8 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >{{ isLoggedIn ? 'Buka Dashboard' : 'Daftar Gratis' }}</RouterLink
          >
        </nav>
        <img
          :src="amplop"
          width="900"
          height="860"
          loading="lazy"
          alt="Gambar amplop terbuka dengan bunga yang tumbuh dari dalamnya"
          class="h-auto w-full max-w-md justify-self-center mix-blend-lighten md:justify-self-end"
        />
      </div>

      <div
        class="mt-12 flex flex-wrap justify-between gap-x-8 gap-y-2 border-t border-border pt-6 text-sm text-muted-foreground"
      >
        <p>Undangan pernikahan digital dengan RSVP dan tautan personal per tamu.</p>
        <p>© {{ year }} undaang</p>
      </div>
    </div>
  </footer>
</template>
