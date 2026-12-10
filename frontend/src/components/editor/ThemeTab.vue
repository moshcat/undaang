<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { toast } from 'vue-sonner'
import {
  LockIcon,
  MusicIcon,
  RotateCcwIcon,
  Trash2Icon,
  UploadIcon,
} from '@lucide/vue'
import { api, unwrap } from '@/api/client'
import { toUserMessage } from '@/api/errors'
import type { Theme } from '@/api/types'
import { uploadFile } from '@/api/upload'
import { usePlanError } from '@/composables/usePlanError'
import { mediaSrc } from '@/lib/media'
import { PLAN_LABELS } from '@/lib/labels'
import { lookupYouTube, youtubeId, youtubeUrl } from '@/lib/youtube'
import { useEditorStore } from '@/stores/editor'
import { cn } from 'cn'
import type { AcceptableValue } from 'reka-ui'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { Switch } from '@/components/ui/switch'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

const props = defineProps<{ disabled?: boolean }>()

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/
const ALLOWED_AUDIO_TYPES = new Set(['audio/mpeg', 'audio/mp4', 'audio/ogg'])
const MAX_MUSIC_BYTES = 10 * 1024 * 1024

const editor = useEditorStore()
const { handlePlanError } = usePlanError()

const themes = shallowRef<Theme[]>([])
const themesLoading = shallowRef(false)
const themesError = shallowRef<string | null>(null)

const themeId = shallowRef('')
const primaryColor = shallowRef('#000000')
const musicUrl = shallowRef<string | null>(null)
const showWishes = shallowRef(true)

const uploadingMusic = shallowRef(false)
const musicError = shallowRef<string | null>(null)
const youtubeLink = shallowRef('')
const checkingYouTube = shallowRef(false)
const musicVideoId = computed(() => (musicUrl.value ? youtubeId(musicUrl.value) : null))
const musicInputRef = useTemplateRef<HTMLInputElement>('musicInput')

function themeDefaultColor(id: string): string | null {
  return themes.value.find((theme) => theme.id === id)?.defaults.primary_color ?? null
}

function syncFromInvitation() {
  const inv = editor.invitation
  if (!inv) return
  themeId.value = inv.theme_id
  primaryColor.value = inv.settings.primary_color ?? themeDefaultColor(inv.theme_id) ?? '#000000'
  musicUrl.value = inv.settings.music_url
  showWishes.value = inv.settings.show_wishes
  musicError.value = null
  youtubeLink.value = ''
}

watch(() => editor.invitation, syncFromInvitation, { immediate: true })

async function loadThemes() {
  themesLoading.value = true
  themesError.value = null
  try {
    const { data } = await unwrap(api.GET('/api/v1/themes'))
    themes.value = data
    const inv = editor.invitation
    if (inv && inv.settings.primary_color === null && !editor.dirty) {
      primaryColor.value = themeDefaultColor(inv.theme_id) ?? primaryColor.value
    }
  } catch (err) {
    themesError.value = toUserMessage(err)
  } finally {
    themesLoading.value = false
  }
}

onMounted(() => {
  void loadThemes()
})

const selectedTheme = computed(
  () => themes.value.find((theme) => theme.id === themeId.value) ?? null,
)

function isThemeLocked(theme: Theme): boolean {
  const tiers = editor.invitation?.limits.theme_tiers
  return tiers ? !tiers.includes(theme.tier) : false
}

const lockedSelection = computed(() => {
  const theme = selectedTheme.value
  if (!theme || theme.id === editor.invitation?.theme_id) return null
  return isThemeLocked(theme) ? theme : null
})

function selectTheme(value: AcceptableValue) {
  if (typeof value !== 'string') return
  const previousDefault = themeDefaultColor(themeId.value)
  const nextDefault = themeDefaultColor(value)
  // A colour the user picked stays; a theme default follows the theme.
  if (nextDefault && primaryColor.value.toLowerCase() === previousDefault?.toLowerCase()) {
    primaryColor.value = nextDefault.toLowerCase()
  }
  themeId.value = value
}

const primaryColorError = computed(() => {
  const value = primaryColor.value.trim()
  if (!HEX_COLOR_RE.test(value)) {
    return 'Warna harus berformat #rrggbb (contoh: #8a9a5b).'
  }
  return null
})

const validPickerColor = computed(() => {
  const value = primaryColor.value.trim()
  return HEX_COLOR_RE.test(value) ? value : '#000000'
})

const canResetColor = computed(() => {
  const def = selectedTheme.value?.defaults.primary_color
  if (!def) return false
  return primaryColor.value.trim().toLowerCase() !== def.toLowerCase()
})

function onColorPickerInput(event: Event) {
  const target = event.target as HTMLInputElement
  primaryColor.value = target.value.toLowerCase()
}

function resetPrimaryColor() {
  const def = selectedTheme.value?.defaults.primary_color
  if (!def) return
  primaryColor.value = def.toLowerCase()
}

const musicLocked = computed(() => !editor.invitation?.limits.music)

const isDirty = computed(() => {
  const inv = editor.invitation
  if (!inv) return false
  const savedColor = (
    inv.settings.primary_color ??
    themeDefaultColor(inv.theme_id) ??
    '#000000'
  ).toLowerCase()
  return (
    themeId.value !== inv.theme_id ||
    primaryColor.value.trim().toLowerCase() !== savedColor ||
    musicUrl.value !== inv.settings.music_url ||
    showWishes.value !== inv.settings.show_wishes
  )
})

watch(
  isDirty,
  (dirty) => {
    editor.setDirty(dirty)
  },
  { immediate: true },
)

watch(
  [themeId, validPickerColor, isDirty],
  ([id, color, dirty]) => {
    editor.setThemePreview(dirty ? { themeId: id, primaryColor: color } : null)
  },
  { immediate: true },
)

onBeforeUnmount(() => editor.setThemePreview(null))

function triggerMusicPicker() {
  if (props.disabled || musicLocked.value || uploadingMusic.value) return
  musicInputRef.value?.click()
}

async function onMusicSelected(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  musicError.value = null

  if (!ALLOWED_AUDIO_TYPES.has(file.type)) {
    const msg = 'Format audio harus MP3, M4A (MP4), atau OGG.'
    musicError.value = msg
    toast.error(msg)
    input.value = ''
    return
  }

  if (file.size > MAX_MUSIC_BYTES) {
    const msg = 'Ukuran file musik maksimal 10 MB.'
    musicError.value = msg
    toast.error(msg)
    input.value = ''
    return
  }

  const inv = editor.invitation
  if (!inv) return

  uploadingMusic.value = true
  try {
    const url = await uploadFile(inv.id, 'music', file)
    musicUrl.value = url
    toast.success('Musik latar diunggah. Klik Simpan untuk menerapkan.')
  } catch (err) {
    if (!handlePlanError(err, inv.id)) {
      const msg = toUserMessage(err)
      musicError.value = msg
      toast.error(msg)
    }
  } finally {
    uploadingMusic.value = false
    input.value = ''
  }
}

async function applyYouTube() {
  if (props.disabled || musicLocked.value || checkingYouTube.value) return
  musicError.value = null
  const id = youtubeId(youtubeLink.value)
  if (!id) {
    musicError.value = 'Tempel tautan video YouTube yang lengkap.'
    return
  }
  checkingYouTube.value = true
  const result = await lookupYouTube(id)
  checkingYouTube.value = false
  if (!result.ok) {
    musicError.value = result.message
    return
  }
  musicUrl.value = youtubeUrl(id)
  youtubeLink.value = ''
  toast.success(`Musik: ${result.title}. Klik Simpan untuk menerapkan.`)
}

function removeMusic() {
  musicUrl.value = null
  musicError.value = null
}

async function onSave() {
  if (props.disabled || !editor.invitation || primaryColorError.value || !themeId.value) return
  if (lockedSelection.value) return
  try {
    await editor.save({
      theme_id: themeId.value,
      settings: {
        primary_color: primaryColor.value.trim().toLowerCase(),
        music_url: musicUrl.value,
        show_wishes: showWishes.value,
      },
    })
    toast.success('Pengaturan tema tersimpan.')
  } catch (err) {
    if (!handlePlanError(err)) {
      toast.error(toUserMessage(err))
    }
  }
}
</script>

<template>
  <form class="flex flex-col gap-6" novalidate @submit.prevent="onSave">
    <Card>
      <CardHeader>
        <CardTitle>Tema Undangan</CardTitle>
        <CardDescription>
          Pilih tampilan undangan. Tema di luar paket aktif tetap bisa dipilih untuk pratinjau.
        </CardDescription>
      </CardHeader>

      <CardContent class="flex flex-col gap-4">
        <div v-if="themesLoading" class="grid gap-3 sm:grid-cols-2" aria-busy="true">
          <p class="sr-only" role="status">Memuat daftar tema</p>
          <Skeleton v-for="n in 4" :key="n" class="h-28 rounded-xl" />
        </div>

        <Alert v-else-if="themesError" variant="destructive">
          <AlertTitle>Gagal memuat tema</AlertTitle>
          <AlertDescription class="flex flex-wrap items-center gap-2">
            <span>{{ themesError }}</span>
            <Button type="button" variant="outline" size="sm" @click="loadThemes">
              Coba lagi
            </Button>
          </AlertDescription>
        </Alert>

        <p v-else-if="!themes.length" class="text-sm text-muted-foreground">
          Belum ada tema aktif tersedia.
        </p>

        <RadioGroup
          v-else
          :model-value="themeId"
          :disabled="disabled"
          aria-label="Pilih tema undangan"
          class="grid gap-3 sm:grid-cols-2"
          @update:model-value="selectTheme"
        >
          <Label
            v-for="theme in themes"
            :key="theme.id"
            :for="`editor-theme-${theme.id}`"
            :class="
              cn(
                'flex cursor-pointer flex-col gap-3 rounded-xl border p-3.5 text-sm font-normal transition-colors select-none',
                themeId === theme.id ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/40',
                disabled && 'cursor-not-allowed opacity-60',
              )
            "
          >
            <div class="flex items-start justify-between gap-2">
              <div class="flex min-w-0 items-center gap-2.5">
                <RadioGroupItem :id="`editor-theme-${theme.id}`" :value="theme.id" />
                <div class="min-w-0">
                  <p class="truncate font-medium">{{ theme.name }}</p>
                  <p class="text-xs text-muted-foreground">
                    Paket {{ PLAN_LABELS[theme.tier].label }}
                  </p>
                </div>
              </div>
              <Badge v-if="isThemeLocked(theme)" variant="secondary" class="shrink-0">
                Butuh paket {{ PLAN_LABELS[theme.tier].label }}
              </Badge>
            </div>

            <div class="flex items-center gap-2.5">
              <img
                v-if="theme.preview_url"
                :src="theme.preview_url"
                :alt="`Pratinjau ${theme.name}`"
                class="h-12 w-20 rounded-md border object-cover"
                loading="lazy"
              />
              <div
                v-else
                class="flex h-12 w-20 items-center justify-center rounded-md border"
                :style="{ backgroundColor: theme.defaults.primary_color }"
              >
                <span class="rounded bg-background/85 px-1.5 py-0.5 font-mono text-[10px] text-foreground">
                  {{ theme.defaults.primary_color }}
                </span>
              </div>
              <div class="flex min-w-0 flex-col gap-0.5 text-xs text-muted-foreground">
                <span class="flex items-center gap-1.5">
                  <span
                    class="inline-block size-3 rounded-full border"
                    :style="{ backgroundColor: theme.defaults.primary_color }"
                    aria-hidden="true"
                  />
                  <span class="font-mono">{{ theme.defaults.primary_color }}</span>
                </span>
                <span v-if="theme.defaults.font" class="truncate">
                  Font: {{ theme.defaults.font }}
                </span>
              </div>
            </div>
          </Label>
        </RadioGroup>

        <Alert v-if="lockedSelection && editor.invitation">
          <LockIcon aria-hidden="true" />
          <AlertTitle>Hanya pratinjau</AlertTitle>
          <AlertDescription class="flex flex-col items-start gap-3">
            <p>
              Tema {{ lockedSelection.name }} butuh paket
              {{ PLAN_LABELS[lockedSelection.tier].label }} untuk disimpan dan diterbitkan.
            </p>
            <Button size="sm" variant="outline" as-child>
              <RouterLink
                :to="{ name: 'invitation-upgrade', params: { id: editor.invitation.id } }"
              >
                Upgrade paket
              </RouterLink>
            </Button>
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>

    <Card>
      <CardHeader>
        <CardTitle>Pengaturan Tampilan &amp; Audio</CardTitle>
        <CardDescription>
          Sesuaikan warna aksen utama, musik latar, dan visibilitas buku ucapan.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <FieldGroup>
          <Field :data-invalid="!!primaryColorError">
            <FieldLabel for="primary-color-hex">Warna utama</FieldLabel>
            <div class="flex flex-wrap items-center gap-2">
              <input
                type="color"
                aria-label="Pemilih warna utama"
                :value="validPickerColor"
                :disabled="disabled"
                class="h-9 w-12 cursor-pointer rounded-md border border-input bg-background p-1 disabled:cursor-not-allowed disabled:opacity-50"
                @input="onColorPickerInput"
              />
              <Input
                id="primary-color-hex"
                v-model="primaryColor"
                type="text"
                maxlength="7"
                placeholder="#8a9a5b"
                autocomplete="off"
                spellcheck="false"
                class="w-32 font-mono"
                :disabled="disabled"
                :aria-invalid="!!primaryColorError"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                :disabled="disabled || !canResetColor"
                @click="resetPrimaryColor"
              >
                <RotateCcwIcon data-icon="inline-start" />
                Reset ke default
              </Button>
            </div>
            <FieldDescription v-if="selectedTheme">
              Default tema {{ selectedTheme.name }}:
              <span class="font-mono">{{ selectedTheme.defaults.primary_color }}</span>
            </FieldDescription>
            <FieldError v-if="primaryColorError" :errors="[primaryColorError]" />
          </Field>

          <Separator />

          <Field :data-invalid="!!musicError" :data-disabled="musicLocked || disabled">
            <div class="flex items-center justify-between gap-2">
              <FieldLabel for="music-upload" class="flex items-center gap-1.5">
                <MusicIcon class="size-4 text-muted-foreground" aria-hidden="true" />
                Musik latar
                <LockIcon
                  v-if="musicLocked"
                  class="size-3.5 text-muted-foreground"
                  aria-hidden="true"
                />
              </FieldLabel>
              <Badge v-if="musicLocked" variant="secondary">Butuh paket Basic / Premium</Badge>
            </div>

            <input
              id="music-upload"
              ref="musicInput"
              type="file"
              accept="audio/mpeg,audio/mp4,audio/ogg,.mp3,.m4a,.ogg"
              class="sr-only"
              :disabled="disabled || musicLocked || uploadingMusic"
              @change="onMusicSelected"
            />

            <div v-if="musicLocked" class="flex flex-wrap items-center gap-3">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger as-child>
                    <span tabindex="0" class="inline-flex">
                      <Button type="button" variant="outline" size="sm" disabled>
                        <LockIcon data-icon="inline-start" />
                        Unggah musik
                      </Button>
                    </span>
                  </TooltipTrigger>
                  <TooltipContent>
                    Musik latar tersedia di paket Basic dan Premium.
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>

              <RouterLink
                v-if="editor.invitation"
                :to="{ name: 'invitation-upgrade', params: { id: editor.invitation.id } }"
                class="text-sm font-medium text-primary underline-offset-4 hover:underline"
              >
                Upgrade paket
              </RouterLink>
            </div>

            <div v-else class="flex flex-col gap-3">
              <div class="flex flex-col gap-2 sm:flex-row">
                <Input
                  v-model="youtubeLink"
                  type="url"
                  inputmode="url"
                  placeholder="Tempel tautan YouTube"
                  aria-label="Tautan YouTube"
                  :disabled="disabled || checkingYouTube"
                  @keydown.enter.prevent="applyYouTube"
                />
                <Button
                  type="button"
                  variant="outline"
                  :disabled="disabled || checkingYouTube || !youtubeLink.trim()"
                  @click="applyYouTube"
                >
                  <Spinner v-if="checkingYouTube" data-icon="inline-start" />
                  Pakai lagu
                </Button>
              </div>

              <div class="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  :disabled="disabled || uploadingMusic"
                  @click="triggerMusicPicker"
                >
                  <Spinner v-if="uploadingMusic" />
                  <UploadIcon v-else data-icon="inline-start" />
                  {{ musicUrl ? 'Ganti musik' : 'Unggah musik' }}
                </Button>

                <Button
                  v-if="musicUrl"
                  type="button"
                  variant="ghost"
                  size="sm"
                  :disabled="disabled || uploadingMusic"
                  @click="removeMusic"
                >
                  <Trash2Icon data-icon="inline-start" />
                  Hapus
                </Button>
              </div>

              <iframe
                v-if="musicVideoId"
                :src="`https://www.youtube-nocookie.com/embed/${musicVideoId}`"
                title="Pratinjau lagu"
                class="aspect-video w-full max-w-md rounded-xl"
                loading="lazy"
                referrerpolicy="strict-origin-when-cross-origin"
                allow="encrypted-media"
              />
              <audio v-else-if="musicUrl" controls :src="mediaSrc(musicUrl)" class="h-10 w-full max-w-md" />
            </div>

            <FieldDescription>
              Tempel tautan YouTube, atau unggah MP3, M4A, atau OGG maksimal 10 MB.
            </FieldDescription>
            <FieldError v-if="musicError" :errors="[musicError]" />
          </Field>

          <Separator />

          <Field orientation="horizontal">
            <FieldContent>
              <FieldLabel for="show-wishes">Tampilkan buku ucapan</FieldLabel>
              <FieldDescription>
                Tamu dapat menulis ucapan dan doa pada halaman undangan.
              </FieldDescription>
            </FieldContent>
            <Switch id="show-wishes" v-model="showWishes" :disabled="disabled" />
          </Field>
        </FieldGroup>
      </CardContent>

      <CardFooter class="justify-end border-t pt-4">
        <Button
          type="submit"
          :disabled="
            disabled ||
            editor.saving ||
            uploadingMusic ||
            !!primaryColorError ||
            !themeId ||
            !!lockedSelection
          "
        >
          <Spinner v-if="editor.saving" />
          Simpan Pengaturan
        </Button>
      </CardFooter>
    </Card>
  </form>
</template>
