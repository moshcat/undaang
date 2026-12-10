<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, useTemplateRef, watch } from 'vue'
import type { PublicInvitation, PublicRsvp } from '@/api/types'
import Couple from './sections/Couple.vue'
import Countdown from './sections/Countdown.vue'
import Cover from './sections/Cover.vue'
import Events from './sections/Events.vue'
import Footer from './sections/Footer.vue'
import Gallery from './sections/Gallery.vue'
import Gifts from './sections/Gifts.vue'
import MusicToggle from './sections/MusicToggle.vue'
import RsvpForm from './sections/RsvpForm.vue'
import Stories from './sections/Stories.vue'
import Wishes from './sections/Wishes.vue'
import { MailOpenIcon } from '@lucide/vue'
import { useThemeDesign } from '@/composables/useThemeDesign'
import type { ThemeDesign } from '@/lib/themeFiles'
import { Button } from '@/components/ui/button'
import { parseTemplate, templateData, TemplateNodes } from './template'
import { getThemeVariant } from './themes'
import { themeVars } from './themeVars'

const { invitation, preview = false, design = null } = defineProps<{
  invitation: PublicInvitation
  preview?: boolean
  /** A theme design that has not been saved yet, shown instead of the theme's own. */
  design?: ThemeDesign | null
}>()

const opened = shallowRef(preview)
const wishes = ref<PublicRsvp[]>([])

watch(
  () => invitation.wishes,
  (list) => {
    wishes.value = [...list]
  },
  { immediate: true },
)

const bodyRef = useTemplateRef<HTMLElement>('bodySection')
const musicRef = useTemplateRef<InstanceType<typeof MusicToggle>>('musicToggle')

const {
  scopeId,
  styleSheet,
  layout,
  loading: themeLoading,
} = useThemeDesign(
  () => invitation.theme,
  () => design,
)

const template = computed(() => (layout.value ? parseTemplate(layout.value) : null))
const data = computed(() => templateData(invitation))

const variant = computed(() => getThemeVariant(invitation.theme?.code))

// Invitation colors come from data, so pick the text color that stays readable on them.
function readableForeground(color: string) {
  const hex = color.trim().replace(/^#/, '')
  const full = hex.length === 3 ? [...hex].map((char) => char + char).join('') : hex
  if (!/^[0-9a-f]{6}$/i.test(full)) return undefined

  const [r, g, b] = [0, 2, 4].map((offset) => {
    const value = Number.parseInt(full.slice(offset, offset + 2), 16) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
  const contrastWithBlack = (luminance + 0.05) / 0.05
  const contrastWithWhite = 1.05 / (luminance + 0.05)
  return contrastWithBlack >= contrastWithWhite ? '#000000' : '#ffffff'
}

const rootStyle = computed((): Record<string, string> | undefined => {
  const color = invitation.settings.primary_color ?? invitation.theme?.defaults.primary_color
  const style: Record<string, string> = themeVars(invitation)
  if (color) {
    style['--primary'] = color
    const foreground = readableForeground(color)
    if (foreground) style['--primary-foreground'] = foreground
  }
  if (variant.value.mutedForeground) style['--muted-foreground'] = variant.value.mutedForeground
  return Object.keys(style).length > 0 ? style : undefined
})

const coupleTitle = computed(() => {
  const groom = invitation.couple.groom.nickname || invitation.couple.groom.name || 'Mempelai Pria'
  const bride =
    invitation.couple.bride.nickname || invitation.couple.bride.name || 'Mempelai Wanita'
  return `${groom} & ${bride}`
})

const firstEventDate = computed(() => invitation.events[0]?.start_at ?? null)

async function openInvitation() {
  opened.value = true
  // Started inside the click itself, or the browser may refuse to play sound.
  void musicRef.value?.start()
  await nextTick()
  bodyRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function addWish(wish: PublicRsvp) {
  wishes.value = [wish, ...wishes.value]
}
</script>

<template>
  <!-- Hidden rather than absent while the theme loads, so the page never flashes another look. -->
  <div
    class="inv-page min-h-svh w-full"
    :class="[variant.page, themeLoading && 'invisible']"
    :style="rootStyle"
    :data-theme-scope="scopeId"
  >
    <component :is="'style'" v-if="styleSheet">{{ styleSheet }}</component>
    <main class="inv-main mx-auto min-h-svh w-full max-w-md shadow-sm">
      <template v-if="template">
        <TemplateNodes :nodes="template.cover" :data="data">
          <template #buka>
            <Button v-if="!opened" type="button" size="lg" @click="openInvitation">
              <MailOpenIcon data-icon="inline-start" aria-hidden="true" />
              Buka Undangan
            </Button>
          </template>
        </TemplateNodes>
        <div v-if="opened" ref="bodySection">
          <TemplateNodes :nodes="template.body" :data="data">
            <template #mempelai>
              <Couple :couple="invitation.couple" :variant="variant" />
            </template>
            <template #hitung-mundur>
              <Countdown v-if="firstEventDate" :target-iso="firstEventDate" :variant="variant" />
            </template>
            <template #acara>
              <Events :events="invitation.events" :couple-title="coupleTitle" :variant="variant" />
            </template>
            <template #galeri>
              <Gallery :gallery="invitation.gallery" :variant="variant" />
            </template>
            <template #cerita>
              <Stories :stories="invitation.stories" :variant="variant" />
            </template>
            <template #amplop>
              <Gifts
                :accounts="invitation.gift_accounts"
                :qris-url="invitation.gift_qris_url"
                :variant="variant"
              />
            </template>
            <template #rsvp>
              <RsvpForm
                :slug="invitation.slug"
                :guest="invitation.guest"
                :variant="variant"
                :preview="preview"
                @wish-added="addWish"
              />
            </template>
            <template #ucapan>
              <Wishes v-if="invitation.settings.show_wishes" :wishes="wishes" :variant="variant" />
            </template>
          </TemplateNodes>
          <p v-if="invitation.watermark" class="inv-watermark py-4 text-center text-[11px]">
            Dibuat dengan undaang
          </p>
        </div>
      </template>

      <template v-else>
      <Cover
        :couple="invitation.couple"
        :guest="invitation.guest"
        :first-event-date="firstEventDate"
        :opened="opened"
        :variant="variant"
        @open="openInvitation"
      />

      <div v-if="opened" ref="bodySection">
        <Couple :couple="invitation.couple" :variant="variant" />

        <Countdown v-if="firstEventDate" :target-iso="firstEventDate" :variant="variant" />

        <Events :events="invitation.events" :couple-title="coupleTitle" :variant="variant" />

        <Gallery :gallery="invitation.gallery" :variant="variant" />

        <Stories :stories="invitation.stories" :variant="variant" />

        <Gifts
          :accounts="invitation.gift_accounts"
          :qris-url="invitation.gift_qris_url"
          :variant="variant"
        />

        <RsvpForm
          :slug="invitation.slug"
          :guest="invitation.guest"
          :variant="variant"
          :preview="preview"
          @wish-added="addWish"
        />

        <Wishes v-if="invitation.settings.show_wishes" :wishes="wishes" :variant="variant" />

        <Footer :couple-title="coupleTitle" :watermark="invitation.watermark" :variant="variant" />
      </div>
      </template>
    </main>

    <MusicToggle
      v-if="invitation.settings.music_url"
      ref="musicToggle"
      :music-url="invitation.settings.music_url"
      :visible="opened"
      :preview="preview"
    />
  </div>
</template>
