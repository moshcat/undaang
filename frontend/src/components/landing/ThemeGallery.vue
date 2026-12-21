<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowLeftIcon, ArrowRightIcon, CircleAlertIcon, PaletteIcon } from '@lucide/vue'
import type { Plan, Theme } from '@/api/types'
import { PLAN_LABELS } from '@/lib/labels'
import ThemeThumbnail from '@/components/themes/ThemeThumbnail.vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import InkMark from './InkMark.vue'
import SectionHeading from './SectionHeading.vue'

const { themes } = defineProps<{
  themes: Theme[]
  loading: boolean
  error: string | null
  ctaTo: string
}>()
const emit = defineEmits<{ retry: [] }>()

const WASHES = ['bg-wash-sky', 'bg-wash-rose', 'bg-wash-peach', 'bg-wash-sage', 'bg-wash-lemon']

const TIER_NOTES: Record<Plan, string> = {
  free: 'Bisa dipakai di semua paket, termasuk Gratis.',
  basic: 'Bisa dipakai mulai paket Basic.',
  premium: 'Bisa dipakai di paket Premium.',
}

const active = shallowRef(0)

function turn(step: number) {
  active.value = (active.value + step + themes.length) % themes.length
}

/** The chosen card lies flat on top; the next two stick out from under it. */
const deck = computed(() =>
  themes.map((theme, index) => {
    const depth = (index - active.value + themes.length) % themes.length
    const pose =
      depth === 0
        ? 'rotate(0deg)'
        : depth === 1
          ? 'translate(5%, 3%) rotate(6deg)'
          : depth === 2
            ? 'translate(-2%, 1%) rotate(-5deg)'
            : 'rotate(0deg) scale(0.94)'
    return {
      theme,
      depth,
      wash: WASHES[index % WASHES.length],
      style: { transform: pose, zIndex: themes.length - depth },
    }
  }),
)
</script>

<template>
  <section id="tema" class="scroll-mt-20" aria-labelledby="tema-title">
    <div class="mx-auto max-w-[90rem] px-4 pt-24 sm:px-6 md:pt-36">
      <SectionHeading id="tema-title" label="Tema">
        <span class="block">Pilih sampulnya,</span>
        <span class="block pl-[0.9em]"
          >ganti
          <span class="relative isolate inline-block"
            ><span
              class="absolute inset-x-[-0.08em] top-[48%] bottom-[8%] -z-10 -rotate-1 rounded-[40%_12%_50%_18%] bg-wash-sky"
              aria-hidden="true"
            />warnanya</span
          ></span
        >
      </SectionHeading>

      <div v-if="loading" class="mx-auto mt-16 max-w-4xl" aria-busy="true">
        <p class="sr-only" role="status">Memuat tema</p>
        <Skeleton class="aspect-[4/5] w-full rounded-none sm:aspect-[9/5]" />
      </div>

      <Alert v-else-if="error" variant="destructive" class="mt-12">
        <CircleAlertIcon aria-hidden="true" />
        <AlertTitle>Tema gagal dimuat</AlertTitle>
        <AlertDescription>
          <p>{{ error }}</p>
          <Button variant="outline" size="sm" class="mt-3" @click="emit('retry')">Coba lagi</Button>
        </AlertDescription>
      </Alert>

      <Empty v-else-if="!themes.length" class="mt-12">
        <EmptyHeader>
          <EmptyMedia variant="icon"><PaletteIcon aria-hidden="true" /></EmptyMedia>
          <EmptyTitle>Belum ada tema aktif</EmptyTitle>
          <EmptyDescription>
            Admin belum mengaktifkan tema. Coba muat ulang sebentar lagi.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" @click="emit('retry')">Muat ulang</Button>
        </EmptyContent>
      </Empty>

      <template v-else>
        <ul class="mx-auto mt-16 grid max-w-4xl px-4 sm:px-8 md:mt-24" aria-live="polite">
          <li
            v-for="{ theme, depth, wash, style } in deck"
            :key="theme.id"
            class="col-start-1 row-start-1 transition-transform duration-500 ease-out motion-reduce:transition-none"
            :style="style"
            :inert="depth > 0"
            :aria-hidden="depth > 0"
          >
            <Card class="h-full rounded-none py-0 shadow-none ring-0" :class="wash">
              <CardContent class="grid h-full gap-0 p-0 sm:grid-cols-[2fr_3fr]">
                <div class="aspect-[3/4] w-full overflow-hidden max-sm:max-h-80">
                  <ThemeThumbnail :theme="theme" />
                </div>
                <div
                  class="flex flex-col gap-5 p-5 transition-opacity duration-300 sm:p-8"
                  :class="depth > 0 && 'opacity-0'"
                >
                  <div class="flex items-start justify-between gap-4">
                    <h3 class="font-display text-[clamp(2.2rem,4.6vw,3.6rem)] leading-[0.98]">
                      {{ theme.name }}
                    </h3>
                    <Badge variant="outline" class="mt-1 border-foreground text-foreground">
                      {{ PLAN_LABELS[theme.tier].label }}
                    </Badge>
                  </div>
                  <p class="max-w-sm text-base leading-relaxed">
                    {{ TIER_NOTES[theme.tier] }} Warna utama, foto, dan isi undangan bisa kamu ganti
                    kapan saja lewat editor.
                  </p>
                  <div class="mt-auto flex flex-wrap items-center justify-between gap-4">
                    <p class="flex items-center gap-2 text-sm">
                      <span
                        class="size-6 rounded-full border border-foreground"
                        :style="{ backgroundColor: theme.defaults.primary_color }"
                        aria-hidden="true"
                      />
                      Warna bawaan
                    </p>
                    <Button class="h-11 px-5" as-child>
                      <RouterLink :to="ctaTo">Mulai buat undangan</RouterLink>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </li>
        </ul>

        <div
          v-if="themes.length > 1"
          class="relative z-10 mt-16 flex items-center justify-center gap-3 md:mt-20"
        >
          <Button
            variant="outline"
            size="icon"
            class="size-11"
            aria-label="Tema sebelumnya"
            @click="turn(-1)"
          >
            <ArrowLeftIcon />
          </Button>
          <p class="min-w-16 text-center text-sm tabular-nums">
            {{ active + 1 }} / {{ themes.length }}
          </p>
          <Button
            variant="outline"
            size="icon"
            class="size-11"
            aria-label="Tema berikutnya"
            @click="turn(1)"
          >
            <ArrowRightIcon />
          </Button>
        </div>
      </template>

      <div class="relative mx-auto mt-20 grid max-w-5xl gap-10 md:mt-28 md:grid-cols-2">
        <p class="max-w-sm text-lg leading-relaxed">
          Sampul, acara, cerita, galeri, dan amplop punya tempat sendiri di tiap tema. Bagian yang
          tidak kamu isi tidak ditampilkan ke tamu.
        </p>
        <InkMark mark="star" class="hidden w-20 justify-self-center text-wash-lemon md:block" />
        <InkMark mark="spring" class="hidden w-44 justify-self-center text-wash-sage md:block" />
        <p class="max-w-sm text-lg leading-relaxed">
          Undangan masih bisa diubah setelah terbit. Simpan perubahan di editor, dan tautan yang
          sudah kamu bagikan tetap sama.
        </p>
      </div>
    </div>
  </section>
</template>
