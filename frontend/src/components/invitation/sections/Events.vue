<script setup lang="ts">
import { CalendarPlusIcon, ClockIcon, MapPinIcon } from '@lucide/vue'
import type { PublicInvitation } from '@/api/types'
import { formatDateTime } from '@/lib/format'
import { EVENT_TYPE_LABELS } from '@/lib/labels'
import type { ThemeVariant } from '../themes'
import { Button } from '@/components/ui/button'

const { events, coupleTitle, variant } = defineProps<{
  events: PublicInvitation['events']
  coupleTitle: string
  variant: ThemeVariant
}>()

function eventLabel(type: string): string {
  return EVENT_TYPE_LABELS[type as keyof typeof EVENT_TYPE_LABELS] ?? type
}

function toGCalStamp(date: Date): string {
  return date
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '')
}

function calendarUrl(ev: PublicInvitation['events'][number]): string {
  const start = new Date(ev.start_at)
  const end = ev.end_at ? new Date(ev.end_at) : new Date(start.getTime() + 2 * 60 * 60 * 1000)
  const title = `${eventLabel(ev.type)} - ${coupleTitle}`
  const location = [ev.venue, ev.address].filter(Boolean).join(', ')
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${toGCalStamp(start)}/${toGCalStamp(end)}`,
    location,
  })
  return `https://calendar.google.com/calendar/render?${params.toString()}`
}
</script>

<template>
  <section v-if="events.length > 0" class="inv-section inv-events px-5 py-10">
    <div class="inv-head text-center">
      <p class="inv-eyebrow text-xs font-medium tracking-[0.2em] uppercase opacity-70">Rangkaian Acara</p>
      <h2 class="inv-title mt-1 text-2xl font-semibold" :class="variant.heading">Jadwal &amp; Lokasi</h2>
    </div>

    <div class="inv-list mt-6 flex flex-col gap-4">
      <article
        v-for="(ev, idx) in events"
        :key="ev.id || idx"
        class="inv-card rounded-2xl p-5"
        :class="variant.surface"
      >
        <p class="text-xs font-semibold tracking-wider uppercase" :class="variant.accentText">
          {{ eventLabel(ev.type) }}
        </p>

        <div class="mt-3 flex items-start gap-2.5 text-sm">
          <ClockIcon class="mt-0.5 size-4 shrink-0 opacity-70" aria-hidden="true" />
          <div>
            <p class="font-medium">{{ formatDateTime(ev.start_at) }}</p>
            <p v-if="ev.end_at" class="text-xs opacity-75">s/d {{ formatDateTime(ev.end_at) }}</p>
          </div>
        </div>

        <div class="mt-3 flex items-start gap-2.5 text-sm">
          <MapPinIcon class="mt-0.5 size-4 shrink-0 opacity-70" aria-hidden="true" />
          <div>
            <p class="font-medium">{{ ev.venue }}</p>
            <p v-if="ev.address" class="mt-0.5 text-xs leading-relaxed opacity-75">
              {{ ev.address }}
            </p>
          </div>
        </div>

        <div class="mt-4 flex flex-wrap gap-2">
          <Button v-if="ev.maps_url" as-child variant="outline" size="sm" class="text-foreground">
            <a :href="ev.maps_url" target="_blank" rel="noopener noreferrer">
              <MapPinIcon data-icon="inline-start" aria-hidden="true" />
              Lihat Lokasi
            </a>
          </Button>
          <Button as-child variant="secondary" size="sm">
            <a :href="calendarUrl(ev)" target="_blank" rel="noopener noreferrer">
              <CalendarPlusIcon data-icon="inline-start" aria-hidden="true" />
              Simpan ke Kalender
            </a>
          </Button>
        </div>
      </article>
    </div>
  </section>
</template>
