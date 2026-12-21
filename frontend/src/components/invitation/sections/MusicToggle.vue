<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { PauseIcon, PlayIcon } from '@lucide/vue'
import { mediaSrc } from '@/lib/media'
import { createYouTubeMusic, youtubeId } from '@/lib/youtube'
import { Button } from '@/components/ui/button'

const { musicUrl, visible, preview } = defineProps<{
  musicUrl: string
  /** The music loads while the cover is still showing; the button appears once it is open. */
  visible: boolean
  preview?: boolean
}>()

type Music = { play: () => void | Promise<void>; pause: () => void; stop: () => void }

const playing = shallowRef(false)
const videoId = computed(() => youtubeId(musicUrl))
const youtubeHost = useTemplateRef<HTMLElement>('youtubeHost')

let music: Promise<Music> | null = null

function createAudio(): Music {
  const audio = new Audio(mediaSrc(musicUrl))
  audio.loop = true
  audio.preload = 'auto'
  audio.addEventListener('play', () => (playing.value = true))
  audio.addEventListener('pause', () => (playing.value = false))
  return {
    play: () => audio.play(),
    pause: () => audio.pause(),
    stop: () => {
      audio.pause()
      audio.src = ''
    },
  }
}

async function createYouTube(id: string): Promise<Music> {
  if (!youtubeHost.value) throw new Error('The music player is not on the page')
  const player = await createYouTubeMusic(youtubeHost.value, id, (value) => {
    playing.value = value
  })
  return {
    play: () => player.play(),
    pause: () => player.pause(),
    stop: () => player.destroy(),
  }
}

function prepare(): Promise<Music> {
  if (music) return music
  const loading = videoId.value ? createYouTube(videoId.value) : Promise.resolve(createAudio())
  music = loading
  // A failed load must not stick: the next click tries again.
  loading.catch(() => {
    if (music === loading) music = null
  })
  return loading
}

async function start() {
  if (preview) return
  try {
    await (await prepare()).play()
  } catch {
    playing.value = false
  }
}

async function toggle() {
  if (preview) return
  if (!playing.value) return start()
  try {
    ;(await music)?.pause()
  } catch {
    playing.value = false
  }
}

function stop() {
  music?.then((current) => current.stop()).catch(() => {})
  music = null
  playing.value = false
}

watch(() => musicUrl, stop)
onMounted(() => {
  if (!preview) void prepare().catch(() => {})
})
onBeforeUnmount(stop)

defineExpose({ start })
</script>

<template>
  <div class="fixed right-4 bottom-4 z-40">
    <!-- Only the sound is wanted. Hidden with opacity: a player with display none does not play. -->
    <div
      v-if="videoId && !preview"
      ref="youtubeHost"
      class="pointer-events-none absolute right-0 bottom-0 size-px overflow-hidden opacity-0"
      aria-hidden="true"
      inert
    />
    <Button
      v-if="visible"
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

