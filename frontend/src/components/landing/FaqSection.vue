<script setup lang="ts">
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'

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
      'Pilih paket di halaman upgrade, lalu bayar lewat DOKU. Nominal dihitung oleh backend, dan paket aktif setelah pembayaran dikonfirmasi.',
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
  <section id="faq" class="scroll-mt-20 border-t border-border">
    <div class="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
      <h2 id="faq-title" class="text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
        Pertanyaan yang sering muncul
      </h2>

      <Accordion type="single" collapsible class="mt-8 bg-card" aria-labelledby="faq-title">
        <AccordionItem v-for="faq in FAQS" :key="faq.value" :value="faq.value">
          <AccordionTrigger class="px-4 text-base">{{ faq.question }}</AccordionTrigger>
          <AccordionContent class="px-4 leading-relaxed text-muted-foreground">
            {{ faq.answer }}
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  </section>
</template>
