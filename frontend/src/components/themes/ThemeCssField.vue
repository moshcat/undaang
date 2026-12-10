<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue'
import { CheckIcon, Trash2Icon, UploadIcon } from '@lucide/vue'
import { bundleThemeCss, THEME_FILE_ACCEPT, ThemeFileError } from '@/lib/themeCss'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Spinner } from '@/components/ui/spinner'

const { saved, disabled = false } = defineProps<{
  /** The theme already has a stylesheet on the server. */
  saved: boolean
  disabled?: boolean
}>()
/** undefined: unchanged, null: remove, text: a new stylesheet. */
const css = defineModel<string | null | undefined>({ required: true })

const inputRef = useTemplateRef<HTMLInputElement>('fileInput')
const reading = shallowRef(false)
const error = shallowRef<string | null>(null)

const hasCss = computed(() => (css.value === undefined ? saved : css.value !== null))
const status = computed(() => {
  if (css.value) return `CSS baru siap disimpan (${Math.ceil(css.value.length / 1024)} KB).`
  if (hasCss.value) return 'Tema ini memakai CSS sendiri.'
  return 'Belum ada CSS. Tema memakai tampilan bawaan.'
})

async function onFiles(event: Event) {
  const input = event.target as HTMLInputElement
  const files = [...(input.files ?? [])]
  // Lets the same file be picked again after it was edited.
  input.value = ''
  if (files.length === 0) return
  error.value = null
  reading.value = true
  try {
    css.value = await bundleThemeCss(files)
  } catch (err) {
    error.value = err instanceof ThemeFileError ? err.message : 'File tidak bisa dibaca.'
  } finally {
    reading.value = false
  }
}

function remove() {
  css.value = saved ? null : undefined
  error.value = null
}
</script>

<template>
  <Field :data-invalid="!!error">
    <FieldLabel for="theme-css">Desain tema (opsional)</FieldLabel>
    <FieldDescription>
      Pilih file CSS bersama semua gambar dan fontnya sekaligus. Maksimal 1 MB.
    </FieldDescription>
    <input
      id="theme-css"
      ref="fileInput"
      type="file"
      multiple
      class="sr-only"
      tabindex="-1"
      :accept="THEME_FILE_ACCEPT"
      :disabled="disabled || reading"
      @change="onFiles"
    />
    <div class="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        :disabled="disabled || reading"
        @click="inputRef?.click()"
      >
        <Spinner v-if="reading" data-icon="inline-start" />
        <UploadIcon v-else data-icon="inline-start" aria-hidden="true" />
        {{ hasCss ? 'Ganti file' : 'Pilih file' }}
      </Button>
      <Button
        v-if="hasCss"
        type="button"
        variant="ghost"
        size="sm"
        :disabled="disabled || reading"
        @click="remove"
      >
        <Trash2Icon data-icon="inline-start" aria-hidden="true" />
        Hapus desain
      </Button>
    </div>
    <p class="flex items-center gap-1.5 text-sm text-muted-foreground" role="status">
      <CheckIcon v-if="hasCss" class="size-4 text-success" aria-hidden="true" />
      {{ status }}
    </p>
    <FieldError v-if="error" :errors="[error]" />
  </Field>
</template>
