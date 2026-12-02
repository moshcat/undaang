<script setup lang="ts">
import type { PublicInvitation } from '@/api/types'
import { formatDate } from '@/lib/format'
import type { ThemeVariant } from '../themes'

const { stories, variant } = defineProps<{
  stories: PublicInvitation['stories']
  variant: ThemeVariant
}>()
</script>

<template>
  <section v-if="stories.length > 0" class="px-5 py-10">
    <div class="text-center">
      <p class="text-xs font-medium tracking-[0.2em] uppercase opacity-70">Kisah Cinta</p>
      <h2 class="mt-1 text-2xl font-semibold" :class="variant.heading">Perjalanan Kami</h2>
    </div>

    <ol class="relative mt-6 ml-3 flex flex-col gap-5 border-l pl-5" :class="variant.divider">
      <li v-for="(story, index) in stories" :key="`${story.title}-${index}`" class="relative">
        <span
          class="absolute top-1.5 -left-[25px] size-2.5 rounded-full bg-primary ring-4 ring-background"
          aria-hidden="true"
        />
        <div class="rounded-2xl p-4" :class="variant.surface">
          <p v-if="story.date" class="text-xs font-medium" :class="variant.accentText">
            {{ formatDate(story.date) }}
          </p>
          <h3 class="mt-0.5 text-base font-semibold" :class="variant.heading">
            {{ story.title }}
          </h3>
          <p v-if="story.body" class="mt-1.5 text-sm leading-relaxed whitespace-pre-line opacity-80">
            {{ story.body }}
          </p>
        </div>
      </li>
    </ol>
  </section>
</template>

