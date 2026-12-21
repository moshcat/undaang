<script setup lang="ts">
import { RouterLink } from 'vue-router'

defineProps<{ ctaTo: string; isLoggedIn: boolean }>()

const year = new Date().getFullYear()

const LINKS = [
  { href: '#fitur', label: 'Fitur' },
  { href: '#tema', label: 'Tema' },
  { href: '#harga', label: 'Harga' },
  { href: '#faq', label: 'FAQ' },
]
</script>

<template>
  <footer class="border-t border-border">
    <div
      class="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between"
    >
      <div>
        <p class="text-lg font-semibold tracking-tight text-foreground">undaang</p>
        <p class="mt-1 max-w-md text-sm text-muted-foreground">
          Undangan pernikahan digital dengan RSVP dan tautan personal per tamu.
        </p>
      </div>

      <nav class="flex flex-wrap items-center gap-x-4 text-sm" aria-label="Navigasi footer">
        <a
          v-for="link in LINKS"
          :key="link.href"
          :href="link.href"
          class="inline-flex min-h-11 items-center text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {{ link.label }}
        </a>
        <RouterLink
          v-if="!isLoggedIn"
          to="/login"
          class="inline-flex min-h-11 items-center text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Masuk
        </RouterLink>
        <RouterLink
          :to="ctaTo"
          class="inline-flex min-h-11 items-center text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {{ isLoggedIn ? 'Buka Dashboard' : 'Daftar Gratis' }}
        </RouterLink>
      </nav>
    </div>

    <div class="mx-auto w-full max-w-6xl px-4 pb-8 text-xs text-muted-foreground sm:px-6">
      © {{ year }} undaang
    </div>
  </footer>
</template>
