<script setup lang="ts">
import { computed, shallowRef, useTemplateRef, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { toTypedSchema } from '@vee-validate/zod'
import { Field as VeeField, useFieldArray, useForm } from 'vee-validate'
import { toast } from 'vue-sonner'
import { z } from 'zod'
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ImageIcon,
  SparklesIcon,
  Trash2Icon,
  UploadIcon,
} from '@lucide/vue'
import { fieldErrors, toUserMessage } from '@/api/errors'
import type { Invitation, UpdateInvitationBody } from '@/api/types'
import { uploadFile } from '@/api/upload'
import { usePlanError } from '@/composables/usePlanError'
import { useEditorStore } from '@/stores/editor'
import { mediaSrc } from '@/lib/media'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter } from '@/components/ui/card'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { Field, FieldError } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'

const props = defineProps<{ disabled?: boolean }>()

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_PHOTO_BYTES = 5 * 1024 * 1024
const MAX_CAPTION_LENGTH = 200

type GalleryFormItem = {
  url: string
  caption: string
}

function toGalleryFormItems(gallery: Invitation['gallery']): GalleryFormItem[] {
  return [...gallery]
    .sort((a, b) => a.order - b.order)
    .map((item) => ({
      url: item.url,
      caption: item.caption,
    }))
}

function buildPayload(items: GalleryFormItem[]): NonNullable<UpdateInvitationBody['gallery']> {
  return items.map((item, index) => ({
    url: item.url,
    caption: item.caption.trim(),
    order: index,
  }))
}

const galleryItemSchema = z.object({
  url: z.string().url(),
  caption: z.string().max(MAX_CAPTION_LENGTH, `Maksimal ${MAX_CAPTION_LENGTH} karakter`),
})

const schema = toTypedSchema(
  z.object({
    gallery: z.array(galleryItemSchema),
  }),
)

const editor = useEditorStore()
const { handlePlanError } = usePlanError()

const { handleSubmit, isSubmitting, meta, resetForm, setErrors, values } = useForm<{
  gallery: GalleryFormItem[]
}>({
  validationSchema: schema,
  initialValues: { gallery: [] },
})

const { fields, remove, swap } = useFieldArray<GalleryFormItem>('gallery')

watch(
  () => editor.invitation,
  (inv) => {
    if (!inv) return
    resetForm({
      values: {
        gallery: toGalleryFormItems(inv.gallery),
      },
    })
  },
  { immediate: true },
)

watch(
  () => meta.value.dirty,
  (dirty) => {
    editor.setDirty(dirty)
  },
  { immediate: true },
)

const fileInputRef = useTemplateRef<HTMLInputElement>('fileInput')
const uploadingIndex = shallowRef(0)
const uploadingTotal = shallowRef(0)
const isUploading = computed(() => uploadingTotal.value > 0)

const galleryLimit = computed(() => editor.invitation?.limits.gallery_limit ?? 0)
const isFull = computed(() => fields.value.length >= galleryLimit.value)
const remainingSlots = computed(() => Math.max(0, galleryLimit.value - fields.value.length))

function openFilePicker() {
  if (props.disabled || isUploading.value || isFull.value) return
  fileInputRef.value?.click()
}

async function onFilesSelected(event: Event) {
  const input = event.target as HTMLInputElement
  const selected = Array.from(input.files ?? [])
  input.value = ''

  if (selected.length === 0) return

  const inv = editor.invitation
  if (!inv) return

  const validFiles: File[] = []
  for (const file of selected) {
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      toast.error(`"${file.name}" bukan format JPG, PNG, atau WebP.`)
      continue
    }
    if (file.size > MAX_PHOTO_BYTES) {
      toast.error(`"${file.name}" melebihi batas 5 MB.`)
      continue
    }
    validFiles.push(file)
  }

  if (validFiles.length === 0) return

  const slots = remainingSlots.value
  if (slots <= 0) {
    toast.error('Kuota galeri sudah penuh.')
    return
  }

  const filesToUpload = validFiles.slice(0, slots)
  if (validFiles.length > slots) {
    toast.warning(
      `Hanya ${slots} slot tersisa; ${validFiles.length - slots} foto lainnya dilewati.`,
    )
  }

  uploadingTotal.value = filesToUpload.length
  uploadingIndex.value = 0

  const uploaded: GalleryFormItem[] = []
  try {
    for (let i = 0; i < filesToUpload.length; i++) {
      const file = filesToUpload[i]
      if (!file) continue
      uploadingIndex.value = i + 1
      try {
        const url = await uploadFile(inv.id, 'gallery', file)
        uploaded.push({ url, caption: '' })
      } catch (err) {
        if (handlePlanError(err, inv.id)) break
        toast.error(`Gagal mengunggah "${file.name}": ${toUserMessage(err)}`)
      }
    }

    if (uploaded.length === 0) return

    const nextGallery = buildPayload([...(values.gallery ?? []), ...uploaded])
    try {
      await editor.save({ gallery: nextGallery })
      toast.success(`${uploaded.length} foto berhasil diunggah dan disimpan.`)
    } catch (err) {
      const errors = fieldErrors(err)
      if (Object.keys(errors).length > 0) setErrors(errors)
      if (!handlePlanError(err, inv.id)) toast.error(toUserMessage(err))
    }
  } finally {
    uploadingTotal.value = 0
    uploadingIndex.value = 0
  }
}

function moveUp(index: number) {
  if (props.disabled || isUploading.value || index <= 0) return
  swap(index, index - 1)
}

function moveDown(index: number) {
  if (props.disabled || isUploading.value || index >= fields.value.length - 1) return
  swap(index, index + 1)
}

function removePhoto(index: number) {
  if (props.disabled || isUploading.value) return
  remove(index)
}

const onSubmit = handleSubmit(async (form) => {
  if (props.disabled || isUploading.value) return
  const inv = editor.invitation
  if (!inv) return

  try {
    await editor.save({ gallery: buildPayload(form.gallery) })
    toast.success('Galeri tersimpan.')
  } catch (err) {
    const errors = fieldErrors(err)
    if (Object.keys(errors).length > 0) setErrors(errors)
    if (!handlePlanError(err, inv.id)) toast.error(toUserMessage(err))
  }
})
</script>

<template>
  <form class="flex flex-col gap-6" novalidate @submit="onSubmit">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="text-base font-semibold">Galeri Foto</h2>
        <p class="text-sm text-muted-foreground">
          {{ fields.length }} / {{ galleryLimit }} foto (JPG, PNG, WebP, maks 5 MB per foto).
        </p>
      </div>

      <div class="flex items-center gap-2">
        <input
          ref="fileInput"
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          class="sr-only"
          :disabled="disabled || isUploading || isFull"
          @change="onFilesSelected"
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          :disabled="disabled || isUploading || isFull"
          @click="openFilePicker"
        >
          <Spinner v-if="isUploading" data-icon="inline-start" />
          <UploadIcon v-else data-icon="inline-start" />
          <span v-if="isUploading">Mengunggah {{ uploadingIndex }}/{{ uploadingTotal }}...</span>
          <span v-else>Unggah Foto</span>
        </Button>
      </div>
    </div>

    <Alert v-if="isFull">
      <SparklesIcon />
      <AlertTitle>Kuota galeri sudah penuh</AlertTitle>
      <AlertDescription class="flex flex-wrap items-center justify-between gap-2">
        <span>
          Paket saat ini maksimal {{ galleryLimit }} foto. Hapus foto yang ada atau upgrade paket
          untuk menambah lebih banyak.
        </span>
        <RouterLink
          v-if="editor.invitation"
          :to="{ name: 'invitation-upgrade', params: { id: editor.invitation.id } }"
          class="font-medium text-primary underline-offset-4 hover:underline"
        >
          Upgrade paket
        </RouterLink>
      </AlertDescription>
    </Alert>

    <Empty v-if="fields.length === 0" class="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <ImageIcon />
        </EmptyMedia>
        <EmptyTitle>Belum ada foto di galeri</EmptyTitle>
        <EmptyDescription>
          Pilih satu atau beberapa foto sekaligus untuk ditampilkan di undangan.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button
          type="button"
          variant="outline"
          :disabled="disabled || isUploading || isFull"
          @click="openFilePicker"
        >
          <UploadIcon data-icon="inline-start" />
          Unggah Foto
        </Button>
      </EmptyContent>
    </Empty>

    <div v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Card v-for="(field, index) in fields" :key="field.key" class="overflow-hidden py-0">
        <div class="relative aspect-[4/3] w-full overflow-hidden bg-muted">
          <img
            :src="mediaSrc(field.value.url)"
            :alt="field.value.caption || `Foto galeri ${index + 1}`"
            loading="lazy"
            class="h-full w-full object-cover"
          />
          <span
            class="absolute top-2 left-2 rounded-md bg-background/85 px-2 py-0.5 text-xs font-medium backdrop-blur-sm"
          >
            #{{ index + 1 }}
          </span>
        </div>

        <CardContent class="p-3">
          <VeeField v-slot="{ componentField, errors }" :name="`gallery.${index}.caption`">
            <Field :data-invalid="errors.length > 0">
              <Input
                v-bind="componentField"
                type="text"
                :maxlength="MAX_CAPTION_LENGTH"
                placeholder="Keterangan foto (opsional)"
                :disabled="disabled || isUploading"
                :aria-label="`Keterangan foto ${index + 1}`"
              />
              <FieldError v-if="errors.length > 0" :errors="errors" />
            </Field>
          </VeeField>
        </CardContent>

        <CardFooter class="flex items-center justify-between gap-1 border-t px-3 py-2">
          <div class="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              :disabled="disabled || isUploading || index === 0"
              :aria-label="`Naikkan urutan foto ${index + 1}`"
              @click="moveUp(index)"
            >
              <ArrowUpIcon />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              :disabled="disabled || isUploading || index === fields.length - 1"
              :aria-label="`Turunkan urutan foto ${index + 1}`"
              @click="moveDown(index)"
            >
              <ArrowDownIcon />
            </Button>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            :disabled="disabled || isUploading"
            :aria-label="`Hapus foto ${index + 1}`"
            @click="removePhoto(index)"
          >
            <Trash2Icon class="text-destructive" />
          </Button>
        </CardFooter>
      </Card>
    </div>

    <div class="flex items-center justify-end gap-3 border-t pt-4">
      <p v-if="meta.dirty" class="text-xs text-muted-foreground">Ada perubahan belum disimpan</p>
      <Button type="submit" :disabled="disabled || isSubmitting || isUploading || editor.saving">
        <Spinner v-if="isSubmitting || editor.saving" data-icon="inline-start" />
        Simpan Galeri
      </Button>
    </div>
  </form>
</template>
