<script setup lang="ts">
import InkMark from './InkMark.vue'
import SectionHeading from './SectionHeading.vue'

const CIRCLES = [
  { label: 'Tautan personal', cx: 172, cy: 172, class: 'left-[9%] top-[24%]' },
  { label: 'RSVP', cx: 388, cy: 172, class: 'right-[9%] top-[24%]' },
  { label: 'Ucapan & doa', cx: 172, cy: 388, class: 'left-[9%] bottom-[24%]' },
  { label: 'Amplop digital', cx: 388, cy: 388, class: 'right-[9%] bottom-[24%]' },
]
</script>

<template>
  <section id="fitur" class="scroll-mt-20" aria-labelledby="fitur-title">
    <div class="mx-auto max-w-[90rem] px-4 pt-24 sm:px-6 md:pt-36">
      <SectionHeading id="fitur-title" label="Fitur">
        <span class="block">Kabar dari tamu</span>
        <span class="block pl-[0.7em]">tidak lagi tercecer</span>
        <span class="block pl-[0.7em]"
          >di
          <span class="relative inline-block"
            >grup chat<InkMark
              mark="underline"
              class="absolute top-[92%] left-0 w-full text-wash-sage" /></span
        ></span>
        <template #aside>
          <InkMark mark="star" class="mr-2 hidden w-16 text-wash-sky md:block" />
        </template>
      </SectionHeading>

      <div class="mt-20 grid items-center gap-14 md:mt-24 md:grid-cols-2 md:gap-10">
        <div class="max-w-md space-y-5 text-lg leading-relaxed md:ml-[12%]">
          <p>
            Setiap tamu mendapat tautan sendiri. Namanya tertulis di sampul, dan kamu tahu siapa
            yang sudah membuka undangan.
          </p>
          <p>
            Dari halaman yang sama tamu mengonfirmasi kehadiran, menyebut jumlah orang, dan menulis
            ucapan. Kamu membaca semuanya di dashboard.
          </p>
          <p>
            Tamu yang ingin mengirim hadiah tinggal menyalin nomor rekening atau e-wallet. Amplop
            digital tersedia mulai paket Basic.
          </p>
        </div>

        <div class="relative mx-auto aspect-square w-full max-w-[35rem]">
          <svg viewBox="0 0 560 560" fill="none" class="size-full" aria-hidden="true">
            <g v-for="(circle, index) in CIRCLES" :key="circle.label" stroke="currentColor">
              <ellipse
                :cx="circle.cx"
                :cy="circle.cy"
                rx="160"
                ry="157"
                stroke-width="3"
                :transform="`rotate(${index * 40} ${circle.cx} ${circle.cy})`"
              />
              <ellipse
                :cx="circle.cx + 1"
                :cy="circle.cy - 1"
                rx="157"
                ry="161"
                stroke-width="1.6"
                :transform="`rotate(${index * 65 + 20} ${circle.cx} ${circle.cy})`"
              />
            </g>
            <path
              d="M280 222l13 11 16-7 7 16 18-1 1 18 16 6-6 16 11 13-13 11 4 17-17 4-3 18-17-3-10 14-14-10-16 8-8-16-18 1-1-17-16-7 6-16-11-13 13-11-4-17 17-4 3-18 17 3z"
              transform="translate(-9 -8.5)"
              class="fill-wash-sage stroke-wash-sage"
              stroke-width="10"
              stroke-linejoin="round"
            />
          </svg>
          <ul class="text-[clamp(0.95rem,1.5vw,1.2rem)] leading-tight font-semibold">
            <li
              v-for="circle in CIRCLES"
              :key="circle.label"
              class="absolute w-[30%] text-center"
              :class="circle.class"
            >
              {{ circle.label }}
            </li>
          </ul>
          <p
            class="absolute top-1/2 left-1/2 -translate-1/2 text-sm font-semibold sm:text-base"
            aria-hidden="true"
          >
            undaang
          </p>
        </div>
      </div>
    </div>
  </section>
</template>
