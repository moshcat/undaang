<script setup lang="ts">
import { ClipboardCheckIcon, GiftIcon, LinkIcon } from '@lucide/vue'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

const FEATURES = [
  {
    icon: LinkIcon,
    title: 'Tautan personal untuk tiap tamu',
    body: 'Setiap tamu mendapat alamat sendiri, jadi kamu tahu siapa yang sudah membuka undangan.',
  },
  {
    icon: ClipboardCheckIcon,
    title: 'RSVP dan ucapan di satu halaman',
    body: 'Konfirmasi kehadiran dan pesan tamu terkumpul rapi, tanpa perlu mencatat ulang dari chat.',
  },
  {
    icon: GiftIcon,
    title: 'Amplop digital',
    body: 'Cantumkan rekening atau e-wallet untuk tamu yang ingin mengirim hadiah.',
    note: 'Tersedia di paket Basic ke atas.',
  },
]
</script>

<template>
  <section id="fitur" class="scroll-mt-20 border-t border-border bg-muted/40">
    <div class="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
      <h2
        id="fitur-title"
        class="text-2xl font-semibold tracking-tight text-foreground md:text-3xl"
      >
        Yang bisa kamu atur
      </h2>
      <p class="mt-2 max-w-2xl text-muted-foreground">
        Tiga hal yang paling sering ditanyakan tamu, semuanya ada di undangan yang sama.
      </p>

      <ul class="mt-8 grid gap-4 md:grid-cols-3" aria-labelledby="fitur-title">
        <li v-for="feature in FEATURES" :key="feature.title">
          <Card class="h-full">
            <CardHeader>
              <div
                class="flex size-10 items-center justify-center rounded-xl bg-muted text-foreground"
              >
                <component :is="feature.icon" class="size-5" aria-hidden="true" />
              </div>
              <CardTitle>{{ feature.title }}</CardTitle>
            </CardHeader>
            <CardContent>
              <p class="text-sm leading-relaxed text-muted-foreground">{{ feature.body }}</p>
              <p v-if="feature.note" class="mt-3 text-xs text-muted-foreground">
                {{ feature.note }}
              </p>
            </CardContent>
          </Card>
        </li>
      </ul>
    </div>
  </section>
</template>
