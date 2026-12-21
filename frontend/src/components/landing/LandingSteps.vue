<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { Button } from '@/components/ui/button'
import InkMark from './InkMark.vue'
import SectionHeading from './SectionHeading.vue'

defineProps<{ ctaTo: string }>()

const STEPS = [
  {
    title: 'Pilih tema',
    body: 'Daftar dengan email, beri alamat undangan, lalu pilih sampul dan warnanya.',
    class: 'md:col-start-3',
  },
  {
    title: 'Isi undangan',
    body: 'Tulis nama mempelai, acara, dan cerita. Unggah foto ke galeri.',
    class: 'md:col-start-7',
  },
  {
    title: 'Masukkan tamu',
    body: 'Tambahkan nama satu per satu, atau impor CSV di paket Premium. Tiap nama mendapat tautannya sendiri.',
    class: 'md:col-start-5',
  },
  {
    title: 'Terbitkan dan bagikan',
    body: 'Kirim tautannya lewat WhatsApp, lalu pantau RSVP dan ucapan yang masuk.',
    class: 'md:col-start-9',
  },
]
</script>

<template>
  <section id="cara" class="scroll-mt-20" aria-labelledby="cara-title">
    <div class="mx-auto max-w-[90rem] px-4 pt-24 sm:px-6 md:pt-36">
      <SectionHeading id="cara-title" label="Cara kerja">
        <span class="block">Dari sampul kosong</span>
        <span class="block pl-[0.7em]"
          >sampai
          <span class="relative inline-block"
            >ke tamu<InkMark
              mark="underline"
              class="absolute top-[92%] left-0 w-full text-wash-sky" /></span
        ></span>
        <template #aside>
          <Button variant="outline" class="h-11 px-6" as-child>
            <RouterLink :to="ctaTo">Mulai sekarang</RouterLink>
          </Button>
        </template>
      </SectionHeading>

      <ol class="mt-20 grid gap-x-6 gap-y-12 sm:grid-cols-2 md:mt-28 md:grid-cols-12 md:gap-y-20">
        <li
          v-for="(step, index) in STEPS"
          :key="step.title"
          class="md:col-span-4"
          :class="step.class"
        >
          <p class="font-display text-4xl" aria-hidden="true">[ 0{{ index + 1 }} ]</p>
          <h3 class="mt-4 text-lg font-semibold">{{ step.title }}</h3>
          <p class="mt-1 max-w-xs text-base leading-relaxed">{{ step.body }}</p>
        </li>
      </ol>
    </div>
  </section>
</template>
