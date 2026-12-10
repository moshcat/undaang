<script setup lang="ts">
import { onBeforeUnmount, shallowRef, watch } from 'vue'
import { PauseIcon, PlayIcon } from '@lucide/vue'
import { mediaSrc } from '@/lib/media'
import { Button } from '@/components/ui/button'

const { musicUrl, preview } = defineProps<{
  musicUrl: string
  preview?: boolean
}>()

const playing = shallowRef(false)
let audio: HTMLAudioElement | null = null

function ensureAudio(): HTMLAudioElement {
  if (!audio) {
    audio = new Audio(mediaSrc(musicUrl))
    audio.loop = true
    audio.addEventListener('ended', () => {
      playing.value = false
    })
  }
  return audio
}

watch(
  () => musicUrl,
  (nextUrl) => {
    if (!audio) return
    const wasPlaying = playing.value
    audio.pause()
    audio.src = mediaSrc(nextUrl)
    if (wasPlaying) {
      void audio.play().catch(() => {
        playing.value = false
      })
    }
  },
)

async function start() {
  if (preview) return
  try {
    await ensureAudio().play()
    playing.value = true
  } catch {
    playing.value = false
  }
}

function toggle() {
  if (preview) return
  const player = ensureAudio()
  if (playing.value) {
    player.pause()
    playing.value = false
  } else {
    void start()
  }
}

onBeforeUnmount(() => {
  if (audio) {
    audio.pause()
    audio.src = ''
    audio = null
  }
})

defineExpose({ start })
</script>

<template>
  <div class="fixed right-4 bottom-4 z-40">
    <Button
      type="button"
      size="icon"
      variant="secondary"
      class="size-11 rounded-full shadow-lg"
      :aria-label="playing ? 'Jeda musik' : 'Putar musik'"
      @click="toggle"
    >
      <PauseIcon v-if="playing" class="size-4" aria-hidden="true" />
      <PlayIcon v-else class="size-4" aria-hidden="true" />
    </Button>
  </div>
</template>

