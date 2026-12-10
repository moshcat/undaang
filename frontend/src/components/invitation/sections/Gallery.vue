<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import type { PublicInvitation } from '@/api/types'
import type { ThemeVariant } from '../themes'
import { mediaSrc } from '@/lib/media'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'

const { gallery, variant } = defineProps<{
  gallery: PublicInvitation['gallery']
  variant: ThemeVariant
}>()

const sortedGallery = computed(() => [...gallery].sort((a, b) => a.order - b.order))

const activePhoto = shallowRef<PublicInvitation['gallery'][number] | null>(null)
</script>

<template>
  <section v-if="sortedGallery.length > 0" class="inv-section inv-gallery px-5 py-10">
    <div class="inv-head text-center">
      <p class="inv-eyebrow text-xs font-medium tracking-[0.2em] uppercase opacity-70">Galeri</p>
      <h2 class="inv-title mt-1 text-2xl font-semibold" :class="variant.heading">Momen Bahagia</h2>
    </div>

    <div class="inv-grid mt-6 grid grid-cols-2 gap-3">
      <button
        v-for="(item, index) in sortedGallery"
        :key="`${item.url}-${index}`"
        type="button"
        class="group relative aspect-square overflow-hidden rounded-xl bg-muted text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        @click="activePhoto = item"
      >
        <img
          :src="mediaSrc(item.url)"
          :alt="item.caption || `Foto galeri ${index + 1}`"
          loading="lazy"
          class="size-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </button>
    </div>

    <Dialog :open="activePhoto !== null" @update:open="(open) => !open && (activePhoto = null)">
      <DialogContent class="max-w-md p-3 sm:p-4">
        <DialogTitle class="sr-only">Pratinjau foto galeri</DialogTitle>
        <DialogDescription class="sr-only">
          {{ activePhoto?.caption || 'Foto galeri undangan' }}
        </DialogDescription>
        <img
          v-if="activePhoto"
          :src="mediaSrc(activePhoto.url)"
          :alt="activePhoto.caption || 'Foto galeri'"
          class="max-h-[75svh] w-full rounded-lg object-contain"
        />
        <p v-if="activePhoto?.caption" class="mt-2 text-center text-sm text-muted-foreground">
          {{ activePhoto.caption }}
        </p>
      </DialogContent>
    </Dialog>
  </section>
</template>

