<script setup lang="ts">
import meja from '@/assets/landing/meja.webp'
</script>

<template>
  <section class="mx-auto max-w-[90rem] px-4 pt-24 text-center sm:px-6 md:pt-40">
    <h2
      class="mx-auto max-w-[13em] font-display text-[clamp(2.6rem,7.4vw,6.25rem)] leading-none text-balance"
    >
      Tamu cukup membuka tautannya.
    </h2>
    <p class="mx-auto mt-6 max-w-md text-lg leading-relaxed text-pretty">
      Tidak perlu akun dan tidak perlu memasang aplikasi. Undangannya terbuka langsung di browser
      ponsel.
    </p>
    <img
      :src="meja"
      width="1300"
      height="820"
      loading="lazy"
      alt="Gambar tinta meja jamuan dengan amplop undangan di atas setiap piring"
      class="mx-auto mt-10 h-auto w-full max-w-4xl mix-blend-multiply"
    />
  </section>
</template>
