<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { ArrowDownIcon } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import bunga from '@/assets/landing/bunga.webp'
import buket from '@/assets/landing/buket.webp'
import mejaResepsi from '@/assets/landing/meja-resepsi.webp'
import ponsel from '@/assets/landing/ponsel.webp'
import pohon from '@/assets/landing/pohon.webp'
import pohonKecil from '@/assets/landing/pohon-kecil.webp'

defineProps<{ ctaTo: string }>()

const PHOTOS = [
  { src: ponsel, class: 'left-4 top-4 w-[38%] aspect-square md:left-[5%] md:top-6 md:w-[22%]' },
  { src: mejaResepsi, class: 'right-0 top-0 w-[44%] aspect-[3/2] md:w-[23%]' },
  { src: bunga, class: 'left-0 bottom-0 w-[47%] aspect-[6/5] md:left-[11%] md:w-[22%]' },
  {
    src: buket,
    class: 'right-4 bottom-6 w-[40%] aspect-[6/5] md:right-[6%] md:bottom-10 md:w-[22%]',
  },
]
</script>

<template>
  <section>
    <div
      class="relative mx-auto max-w-[90rem] px-4 pt-44 pb-52 sm:px-6 sm:pt-72 sm:pb-80 md:pt-[11vw] md:pb-[27vw] lg:pb-[21vw] xl:pt-40 xl:pb-72"
    >
      <img
        v-for="(photo, index) in PHOTOS"
        :key="photo.src"
        :src="photo.src"
        alt=""
        class="hero-photo absolute object-cover"
        :class="photo.class"
        :style="{ animationDelay: `${120 + index * 110}ms` }"
      />

      <h1
        class="relative mx-auto w-fit font-display text-[clamp(3.1rem,9.2vw,8.5rem)] leading-[0.98]"
      >
        <span class="block">Satu tautan</span>
        <span class="block pl-[0.6em] md:pl-[1.2em]">untuk tiap tamu</span>
      </h1>

      <div
        class="relative mx-auto mt-6 flex max-w-md flex-col items-center gap-6 text-center md:mt-10"
      >
        <p class="text-pretty text-lg leading-snug">
          Undangan pernikahan digital dengan RSVP, buku ucapan, dan amplop digital dalam satu
          halaman.
        </p>
        <div class="flex flex-wrap items-center justify-center gap-3">
          <Button size="lg" class="h-12 px-6 text-base" as-child>
            <RouterLink :to="ctaTo">Buat Undangan Gratis</RouterLink>
          </Button>
          <Button variant="outline" size="lg" class="h-12 px-6 text-base" as-child>
            <a href="#tema">Lihat tema <ArrowDownIcon aria-hidden="true" /></a>
          </Button>
        </div>
      </div>
    </div>

    <div class="relative mx-auto max-w-6xl overflow-x-clip pt-12 md:pt-0">
      <p
        class="mx-auto max-w-[19rem] text-center font-display text-3xl leading-[1.08] md:absolute md:inset-x-0 md:top-[23%] md:z-10 md:max-w-[36%] md:text-[clamp(1.6rem,3.1vw,2.7rem)]"
      >
        Kamu menyusun undangannya sekali. Tiap tamu membukanya dengan namanya sendiri.
      </p>
      <img
        :src="pohon"
        :srcset="`${pohonKecil} 1100w, ${pohon} 2000w`"
        sizes="(min-width: 72rem) 72rem, (min-width: 48rem) 100vw, 135vw"
        width="2000"
        height="1420"
        alt="Gambar tinta pohon beringin yang digantungi amplop undangan dan lampion, dengan meja jamuan, pura, gereja, masjid, dan joglo di bawahnya"
        class="relative left-1/2 mt-6 h-auto w-[135%] max-w-none -translate-x-1/2 mix-blend-multiply md:mt-0 md:w-full"
      />
    </div>
  </section>
</template>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .hero-photo {
    animation: settle 0.8s cubic-bezier(0.2, 0.7, 0.2, 1) backwards;
  }

  @keyframes settle {
    from {
      clip-path: inset(0 0 100% 0);
      transform: translateY(1.5rem);
    }

    to {
      clip-path: inset(0);
    }
  }
}
</style>
