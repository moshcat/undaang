<script setup lang="ts">
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import SectionHeading from './SectionHeading.vue'

const FAQS = [
  {
    value: 'paket-gratis',
    question: 'Apa saja yang didapat di paket gratis?',
    answer:
      'Tema gratis, kuota 50 tamu, 6 foto galeri, dan masa aktif 30 hari. Undangan paket gratis memakai watermark undaang.',
  },
  {
    value: 'naik-paket',
    question: 'Kapan sebaiknya pindah ke paket berbayar?',
    answer:
      'Saat tamu melewati 50 orang, butuh lebih dari 6 foto, atau ingin undangan tanpa watermark. Paket Basic menambah musik dan amplop digital. Premium menambah impor CSV tamu dan ekspor RSVP.',
  },
  {
    value: 'pembayaran',
    question: 'Bagaimana cara membayar paket?',
    answer:
      'Pilih paket di halaman upgrade, lalu bayar lewat DOKU. Paket aktif setelah pembayaran dikonfirmasi.',
  },
  {
    value: 'akun-tamu',
    question: 'Apakah tamu perlu punya akun untuk membuka undangan?',
    answer:
      'Tidak. Tamu cukup membuka tautan /u/alamat-undangan yang kamu bagikan, tanpa perlu mendaftar.',
  },
  {
    value: 'ubah-undangan',
    question: 'Bisakah undangan diubah setelah diterbitkan?',
    answer:
      'Bisa. Simpan perubahan di editor, lalu terbitkan lagi. Tautan yang sudah dibagikan tetap sama.',
  },
  {
    value: 'langganan',
    question: 'Apakah harga paket berlangganan?',
    answer:
      'Bukan. Setiap paket dibayar sekali untuk satu masa aktif: 30 hari untuk Gratis, 180 hari untuk Basic, dan 365 hari untuk Premium.',
  },
]
</script>

<template>
  <section id="faq" class="scroll-mt-20" aria-labelledby="faq-title">
    <div class="mx-auto max-w-[90rem] px-4 py-24 sm:px-6 md:py-36">
      <SectionHeading id="faq-title" label="FAQ">Yang sering ditanyakan</SectionHeading>

      <Accordion
        type="single"
        collapsible
        class="mt-10 ml-auto max-w-4xl rounded-none border-0 md:mt-16"
        aria-labelledby="faq-title"
      >
        <AccordionItem
          v-for="faq in FAQS"
          :key="faq.value"
          :value="faq.value"
          class="border-b data-open:bg-transparent"
        >
          <AccordionTrigger
            class="px-0 py-5 font-display text-2xl leading-tight font-normal md:text-3xl"
          >
            {{ faq.question }}
          </AccordionTrigger>
          <AccordionContent class="max-w-xl px-0 pb-6 text-base leading-relaxed">
            {{ faq.answer }}
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  </section>
</template>
