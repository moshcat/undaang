<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue'
import { CheckIcon, Trash2Icon, UploadIcon } from '@lucide/vue'
import {
  bundleThemeFiles,
  THEME_FILE_ACCEPT,
  type ThemeDesign,
  ThemeFileError,
} from '@/lib/themeFiles'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Spinner } from '@/components/ui/spinner'

const { saved, disabled = false } = defineProps<{
  /** The theme already has a design on the server. */
  saved: boolean
  disabled?: boolean
}>()
/** null: unchanged. Otherwise what to save; both parts null removes the design. */
const design = defineModel<ThemeDesign | null>({ required: true })

const inputRef = useTemplateRef<HTMLInputElement>('fileInput')
const reading = shallowRef(false)
const error = shallowRef<string | null>(null)

const hasDesign = computed(() =>
  design.value ? design.value.css !== null || design.value.html !== null : saved,
)
const status = computed(() => {
  if (!hasDesign.value) return 'Belum ada desain. Tema memakai tampilan bawaan.'
  if (!design.value) return 'Tema ini memakai desain sendiri.'
  const { css, html } = design.value
  const size = Math.ceil(((css?.length ?? 0) + (html?.length ?? 0)) / 1024)
  const parts = [html && 'HTML', css && 'CSS'].filter(Boolean).join(' + ')
  return `${parts} baru siap disimpan (${size} KB).`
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
    design.value = await bundleThemeFiles(files)
  } catch (err) {
    error.value = err instanceof ThemeFileError ? err.message : 'File tidak bisa dibaca.'
  } finally {
    reading.value = false
  }
}

function remove() {
  design.value = saved ? { css: null, html: null } : null
  error.value = null
}
</script>

<template>
  <Field :data-invalid="!!error">
    <FieldLabel for="theme-design">Desain tema (opsional)</FieldLabel>
    <FieldDescription>
      Pilih file CSS, HTML, gambar, dan font temanya sekaligus. Maksimal 1 MB.
    </FieldDescription>
    <input
      id="theme-design"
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
        {{ hasDesign ? 'Ganti file' : 'Pilih file' }}
      </Button>
      <Button
        v-if="hasDesign"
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
      <CheckIcon v-if="hasDesign" class="size-4 text-success" aria-hidden="true" />
      {{ status }}
    </p>
    <FieldError v-if="error" :errors="[error]" />
  </Field>
</template>
