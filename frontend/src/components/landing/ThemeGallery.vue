<script setup lang="ts">
import { CircleAlertIcon, PaletteIcon } from '@lucide/vue'
import type { Theme } from '@/api/types'
import { PLAN_LABELS } from '@/lib/labels'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { AspectRatio } from '@/components/ui/aspect-ratio'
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

defineProps<{ themes: Theme[]; loading: boolean; error: string | null }>()
const emit = defineEmits<{ retry: [] }>()
</script>

<template>
  <section id="tema" class="scroll-mt-20 border-t border-border">
    <div class="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
      <h2 id="tema-title" class="text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
        Galeri tema
      </h2>
      <p class="mt-2 max-w-2xl text-muted-foreground">
        Pilih tampilan yang paling cocok dengan acaramu. Tema bertanda Basic atau Premium bisa
        dipakai setelah upgrade.
      </p>

      <div v-if="loading" class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
        <p class="sr-only" role="status">Memuat tema</p>
        <Card v-for="n in 3" :key="n">
          <CardContent class="flex flex-col gap-3">
            <Skeleton class="aspect-[4/3] w-full" />
            <Skeleton class="h-4 w-1/2" />
            <Skeleton class="h-4 w-1/3" />
          </CardContent>
        </Card>
      </div>

      <Alert v-else-if="error" variant="destructive" class="mt-8">
        <CircleAlertIcon aria-hidden="true" />
        <AlertTitle>Tema gagal dimuat</AlertTitle>
        <AlertDescription>
          <p>{{ error }}</p>
          <Button variant="outline" size="sm" class="mt-3" @click="emit('retry')">
            Coba lagi
          </Button>
        </AlertDescription>
      </Alert>

      <Empty v-else-if="!themes.length" class="mt-8">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <PaletteIcon aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>Belum ada tema aktif</EmptyTitle>
          <EmptyDescription>
            Admin belum mengaktifkan tema. Coba muat ulang sebentar lagi.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" @click="emit('retry')">Muat ulang</Button>
        </EmptyContent>
      </Empty>

      <ul v-else class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <li v-for="theme in themes" :key="theme.id">
          <Card class="h-full">
            <CardContent class="flex flex-col gap-3">
              <AspectRatio
                :ratio="4 / 3"
                class="overflow-hidden rounded-xl border border-border bg-muted"
              >
                <img
                  v-if="theme.preview_url"
                  :src="theme.preview_url"
                  :alt="`Pratinjau tema ${theme.name}`"
                  class="h-full w-full object-cover"
                  loading="lazy"
                />
                <div v-else class="flex h-full items-center justify-center text-muted-foreground">
                  <PaletteIcon class="size-10" aria-hidden="true" />
                </div>
              </AspectRatio>
              <div class="flex items-center justify-between gap-3">
                <p class="text-sm font-medium text-foreground">{{ theme.name }}</p>
                <Badge
                  :variant="PLAN_LABELS[theme.tier].variant"
                  :class="PLAN_LABELS[theme.tier].class"
                >
                  {{ PLAN_LABELS[theme.tier].label }}
                </Badge>
              </div>
            </CardContent>
          </Card>
        </li>
      </ul>
    </div>
  </section>
</template>
