<script setup lang="ts">
import { mediaSrc } from '@/lib/media'
import { computed } from 'vue'
import { HeartIcon, UserIcon } from '@lucide/vue'
import type { PublicInvitation } from '@/api/types'
import type { ThemeVariant } from '../themes'

const { couple, variant } = defineProps<{
  couple: PublicInvitation['couple']
  variant: ThemeVariant
}>()

const persons = computed(() => [
  { key: 'groom', role: 'Mempelai Pria', data: couple.groom },
  { key: 'bride', role: 'Mempelai Wanita', data: couple.bride },
])
</script>

<template>
  <section class="inv-section inv-couple px-5 py-10">
    <div class="inv-head text-center">
      <p class="inv-eyebrow text-xs font-medium tracking-[0.2em] uppercase opacity-70">Mempelai</p>
      <h2 class="inv-title mt-1 text-2xl font-semibold" :class="variant.heading">
        Pasangan yang Berbahagia
      </h2>
    </div>

    <div class="mt-6 flex flex-col gap-5">
      <div
        v-for="person in persons"
        :key="person.key"
        class="inv-card flex flex-col items-center rounded-2xl p-6 text-center"
        :class="variant.surface"
      >
        <div
          class="inv-photo flex size-24 items-center justify-center overflow-hidden rounded-full bg-muted ring-2 ring-primary/25"
        >
          <img
            v-if="person.data.photo_url"
            :src="mediaSrc(person.data.photo_url)"
            :alt="person.data.name || person.role"
            loading="lazy"
            class="size-full object-cover"
          />
          <UserIcon v-else class="size-10 text-muted-foreground" aria-hidden="true" />
        </div>

        <span class="mt-4 text-xs font-medium tracking-wider uppercase" :class="variant.accentText">
          {{ person.role }}
        </span>
        <h3 class="mt-1 text-xl font-semibold" :class="variant.heading">
          {{ person.data.name || '-' }}
        </h3>
        <p v-if="person.data.nickname" class="text-sm opacity-75">
          ({{ person.data.nickname }})
        </p>
        <p v-if="person.data.parents" class="mt-3 text-xs leading-relaxed opacity-75">
          {{ person.data.parents }}
        </p>
      </div>
    </div>

    <div class="mt-4 flex justify-center">
      <HeartIcon class="size-4 opacity-40" aria-hidden="true" />
    </div>
  </section>
</template>

