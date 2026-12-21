<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import { MenuIcon } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'

defineProps<{ ctaTo: string; isLoggedIn: boolean }>()

const open = ref(false)

const SECTIONS = [
  { href: '#fitur', label: 'Fitur' },
  { href: '#tema', label: 'Tema' },
  { href: '#cara', label: 'Cara kerja' },
  { href: '#harga', label: 'Harga' },
  { href: '#faq', label: 'FAQ' },
]
</script>

<template>
  <header class="sticky top-0 z-40 bg-background">
    <div
      class="mx-auto flex h-16 w-full max-w-[90rem] items-center justify-between gap-4 px-4 sm:px-6"
    >
      <RouterLink
        to="/"
        class="text-xl font-semibold tracking-tight text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        undaang
      </RouterLink>

      <nav
        class="hidden items-center gap-1 md:absolute md:left-1/2 md:flex md:-translate-x-1/2"
        aria-label="Navigasi utama"
      >
        <a
          v-for="section in SECTIONS"
          :key="section.href"
          :href="section.href"
          class="rounded-md px-3 py-2 text-base text-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {{ section.label }}
        </a>
      </nav>

      <div class="hidden items-center gap-2 md:flex">
        <Button v-if="!isLoggedIn" variant="ghost" as-child>
          <RouterLink to="/login">Masuk</RouterLink>
        </Button>
        <Button as-child>
          <RouterLink :to="ctaTo">{{ isLoggedIn ? 'Buka Dashboard' : 'Daftar Gratis' }}</RouterLink>
        </Button>
      </div>

      <Sheet v-model:open="open">
        <SheetTrigger as-child>
          <Button variant="ghost" size="icon-lg" class="size-11 md:hidden" aria-label="Buka menu">
            <MenuIcon />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" class="landing w-72">
          <SheetHeader>
            <SheetTitle>Menu</SheetTitle>
            <SheetDescription>Navigasi halaman beranda undaang.</SheetDescription>
          </SheetHeader>

          <nav class="flex flex-col gap-1 px-4" aria-label="Navigasi utama">
            <a
              v-for="section in SECTIONS"
              :key="section.href"
              :href="section.href"
              class="rounded-md px-3 py-3 text-base text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              @click="open = false"
            >
              {{ section.label }}
            </a>
          </nav>

          <div class="mt-auto flex flex-col gap-2 p-4">
            <Button v-if="!isLoggedIn" variant="outline" size="lg" class="h-11" as-child>
              <RouterLink to="/login" @click="open = false">Masuk</RouterLink>
            </Button>
            <Button size="lg" class="h-11" as-child>
              <RouterLink :to="ctaTo" @click="open = false">
                {{ isLoggedIn ? 'Buka Dashboard' : 'Daftar Gratis' }}
              </RouterLink>
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  </header>
</template>
