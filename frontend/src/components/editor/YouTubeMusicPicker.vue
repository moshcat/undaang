<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { toast } from 'vue-sonner'
import { SearchIcon, TriangleAlertIcon } from '@lucide/vue'
import { api, unwrap } from '@/api/client'
import { toUserMessage } from '@/api/errors'
import type { Song } from '@/api/types'
import { lookupYouTube, youtubeId, youtubeUrl } from '@/lib/youtube'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { FieldError } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'

const { disabled = false } = defineProps<{ disabled?: boolean }>()
const emit = defineEmits<{ pick: [url: string] }>()

const query = shallowRef('')
const inputError = shallowRef<string | null>(null)
const songs = shallowRef<Song[] | null>(null)
const searching = shallowRef(false)
const searchError = shallowRef<string | null>(null)
const checkingId = shallowRef<string | null>(null)

const busy = computed(() => searching.value || checkingId.value !== null)

function formatDuration(seconds: number) {
  const total = Math.round(seconds)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

async function pick(id: string) {
  if (disabled || busy.value) return
  inputError.value = null
  checkingId.value = id
  const result = await lookupYouTube(id)
  checkingId.value = null
  if (!result.ok) {
    inputError.value = result.message
    return
  }
  emit('pick', youtubeUrl(id))
  query.value = ''
  songs.value = null
  toast.success(`Musik: ${result.title}. Klik Simpan untuk menerapkan.`)
}

async function search(text: string) {
  searching.value = true
  searchError.value = null
  songs.value = null
  try {
    const { data } = await unwrap(
      api.GET('/api/v1/music/search', { params: { query: { q: text } } }),
    )
    songs.value = data
  } catch (err) {
    searchError.value = toUserMessage(err)
  } finally {
    searching.value = false
  }
}

function submit() {
  if (disabled || busy.value) return
  inputError.value = null
  const text = query.value.trim()
  const id = youtubeId(text)
  if (id) return pick(id)
  if (/^https?:\/\//i.test(text)) {
    inputError.value = 'Tempel tautan video YouTube yang lengkap.'
    return
  }
  if (text.length < 2) {
    inputError.value = 'Ketik minimal 2 huruf.'
    return
  }
  return search(text)
}
</script>

<template>
  <div class="flex flex-col gap-3">
    <div class="flex flex-col gap-2 sm:flex-row">
      <Input
        v-model="query"
        type="text"
        maxlength="100"
        placeholder="Judul lagu atau tautan YouTube"
        aria-label="Cari lagu"
        :disabled="disabled || busy"
        @keydown.enter.prevent="submit"
      />
      <Button
        type="button"
        variant="outline"
        :disabled="disabled || busy || !query.trim()"
        @click="submit"
      >
        <Spinner v-if="searching" data-icon="inline-start" />
        <SearchIcon v-else data-icon="inline-start" aria-hidden="true" />
        Cari lagu
      </Button>
    </div>
    <FieldError v-if="inputError" :errors="[inputError]" />

    <div v-if="searching" class="flex flex-col gap-2" aria-busy="true">
      <p class="sr-only" role="status">Mencari lagu</p>
      <Skeleton v-for="n in 4" :key="n" class="h-16 rounded-xl" />
    </div>

    <Alert v-else-if="searchError" variant="destructive">
      <TriangleAlertIcon aria-hidden="true" />
      <AlertTitle>Gagal mencari lagu</AlertTitle>
      <AlertDescription class="flex flex-col items-start gap-3">
        <p>{{ searchError }}</p>
        <Button type="button" variant="outline" size="sm" @click="submit">Coba lagi</Button>
      </AlertDescription>
    </Alert>

    <p v-else-if="songs && songs.length === 0" class="text-sm text-muted-foreground">
      Lagu tidak ditemukan. Coba tambahkan nama penyanyinya.
    </p>

    <ul v-else-if="songs" class="flex flex-col gap-2" aria-label="Hasil pencarian lagu">
      <li
        v-for="song in songs"
        :key="song.id"
        class="flex items-center gap-3 rounded-xl border p-2"
      >
        <img
          :src="`https://i.ytimg.com/vi/${song.id}/mqdefault.jpg`"
          alt=""
          loading="lazy"
          class="aspect-video w-20 shrink-0 rounded-lg object-cover"
        />
        <div class="min-w-0 flex-1">
          <p class="truncate text-sm font-medium">{{ song.title }}</p>
          <p class="truncate text-xs text-muted-foreground">
            {{ song.channel }}
            <template v-if="song.duration"> · {{ formatDuration(song.duration) }}</template>
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          :aria-label="`Pakai ${song.title}`"
          :disabled="disabled || busy"
          @click="pick(song.id)"
        >
          <Spinner v-if="checkingId === song.id" data-icon="inline-start" />
          Pakai
        </Button>
      </li>
    </ul>
  </div>
</template>
