<script setup lang="ts">
import { shallowRef, watch } from 'vue'
import { toTypedSchema } from '@vee-validate/zod'
import { Field as VeeField, useForm } from 'vee-validate'
import { toast } from 'vue-sonner'
import { z } from 'zod'
import { Trash2Icon, UploadIcon, UserIcon } from '@lucide/vue'
import { fieldErrors, toUserMessage } from '@/api/errors'
import type { Invitation } from '@/api/types'
import { uploadFile } from '@/api/upload'
import { usePlanError } from '@/composables/usePlanError'
import { useEditorStore } from '@/stores/editor'
import { mediaSrc } from '@/lib/media'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'

const props = defineProps<{ disabled?: boolean }>()

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_PHOTO_BYTES = 5 * 1024 * 1024

type SideKey = 'groom' | 'bride'

const SIDES: readonly {
  key: SideKey
  title: string
  description: string
  parentsPlaceholder: string
}[] = [
  {
    key: 'groom',
    title: 'Mempelai Pria',
    description: 'Data dan foto mempelai pria.',
    parentsPlaceholder: 'Putra dari Bapak ... & Ibu ...',
  },
  {
    key: 'bride',
    title: 'Mempelai Wanita',
    description: 'Data dan foto mempelai wanita.',
    parentsPlaceholder: 'Putri dari Bapak ... & Ibu ...',
  },
]

const personSchema = z.object({
  name: z.string().max(100, 'Maksimal 100 karakter'),
  nickname: z.string().max(50, 'Maksimal 50 karakter'),
  parents: z.string().max(200, 'Maksimal 200 karakter'),
  photo_url: z.string().nullable(),
})

const schema = toTypedSchema(
  z.object({
    groom: personSchema,
    bride: personSchema,
  }),
)

function emptyPerson(): Invitation['couple']['groom'] {
  return { name: '', nickname: '', parents: '', photo_url: null }
}

const editor = useEditorStore()
const { handlePlanError } = usePlanError()

const { handleSubmit, isSubmitting, meta, resetForm, setErrors, setFieldValue, values } =
  useForm({
    validationSchema: schema,
    initialValues: {
      groom: emptyPerson(),
      bride: emptyPerson(),
    },
  })

watch(
  () => editor.invitation,
  (inv) => {
    if (!inv) return
    resetForm({
      values: {
        groom: { ...inv.couple.groom },
        bride: { ...inv.couple.bride },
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

const uploadingSide = shallowRef<SideKey | null>(null)
const photoErrors = shallowRef<Record<SideKey, string | null>>({ groom: null, bride: null })

function pickPhoto(side: SideKey) {
  if (props.disabled || uploadingSide.value !== null) return
  const input = document.getElementById(`couple-photo-${side}`) as HTMLInputElement | null
  input?.click()
}

async function onPhotoSelected(side: SideKey, event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  photoErrors.value = { ...photoErrors.value, [side]: null }

  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    const msg = 'Format foto harus JPG, PNG, atau WebP.'
    photoErrors.value = { ...photoErrors.value, [side]: msg }
    toast.error(msg)
    input.value = ''
    return
  }

  if (file.size > MAX_PHOTO_BYTES) {
    const msg = 'Ukuran foto maksimal 5 MB.'
    photoErrors.value = { ...photoErrors.value, [side]: msg }
    toast.error(msg)
    input.value = ''
    return
  }

  const inv = editor.invitation
  if (!inv) return

  uploadingSide.value = side
  try {
    const url = await uploadFile(inv.id, 'couple', file)
    setFieldValue(`${side}.photo_url`, url)
    toast.success('Foto diunggah. Klik Simpan untuk menerapkan.')
  } catch (err) {
    if (!handlePlanError(err, inv.id)) {
      const msg = toUserMessage(err)
      photoErrors.value = { ...photoErrors.value, [side]: msg }
      toast.error(msg)
    }
  } finally {
    uploadingSide.value = null
    input.value = ''
  }
}

function removePhoto(side: SideKey) {
  setFieldValue(`${side}.photo_url`, null)
  photoErrors.value = { ...photoErrors.value, [side]: null }
}

const onSubmit = handleSubmit(async (form) => {
  if (props.disabled) return
  try {
    await editor.save({
      couple: {
        groom: {
          name: form.groom.name.trim(),
          nickname: form.groom.nickname.trim(),
          parents: form.groom.parents.trim(),
          photo_url: form.groom.photo_url,
        },
        bride: {
          name: form.bride.name.trim(),
          nickname: form.bride.nickname.trim(),
          parents: form.bride.parents.trim(),
          photo_url: form.bride.photo_url,
        },
      },
    })
    toast.success('Data mempelai tersimpan.')
  } catch (err) {
    const errors = fieldErrors(err)
    if (Object.keys(errors).length > 0) setErrors(errors)
    if (!handlePlanError(err)) toast.error(toUserMessage(err))
  }
})
</script>

<template>
  <form class="flex flex-col gap-6" novalidate @submit="onSubmit">
    <div class="grid gap-6 md:grid-cols-2">
      <Card v-for="side in SIDES" :key="side.key">
        <CardHeader>
          <CardTitle>{{ side.title }}</CardTitle>
          <CardDescription>{{ side.description }}</CardDescription>
        </CardHeader>

        <CardContent>
          <FieldGroup>
            <Field :data-invalid="!!photoErrors[side.key]">
              <FieldLabel :for="`couple-photo-${side.key}`">Foto</FieldLabel>
              <div class="flex items-center gap-4">
                <Avatar size="lg">
                  <AvatarImage
                    v-if="values[side.key]?.photo_url"
                    :src="mediaSrc(values[side.key]!.photo_url!)"
                    :alt="`Foto ${side.title}`"
                  />
                  <AvatarFallback>
                    <UserIcon class="size-4 text-muted-foreground" aria-hidden="true" />
                  </AvatarFallback>
                </Avatar>

                <input
                  :id="`couple-photo-${side.key}`"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                  class="sr-only"
                  :disabled="disabled || uploadingSide !== null"
                  @change="onPhotoSelected(side.key, $event)"
                />

                <div class="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    :disabled="disabled || uploadingSide !== null"
                    @click="pickPhoto(side.key)"
                  >
                    <Spinner v-if="uploadingSide === side.key" />
                    <UploadIcon v-else data-icon="inline-start" />
                    {{ values[side.key]?.photo_url ? 'Ganti foto' : 'Unggah foto' }}
                  </Button>

                  <Button
                    v-if="values[side.key]?.photo_url"
                    type="button"
                    variant="ghost"
                    size="sm"
                    :disabled="disabled || uploadingSide !== null"
                    @click="removePhoto(side.key)"
                  >
                    <Trash2Icon data-icon="inline-start" />
                    Hapus
                  </Button>
                </div>
              </div>
              <FieldDescription>JPG, PNG, atau WebP, maksimal 5 MB.</FieldDescription>
              <FieldError v-if="photoErrors[side.key]" :errors="[photoErrors[side.key]!]" />
            </Field>

            <VeeField v-slot="{ field, errors }" :name="`${side.key}.name`">
              <Field :data-invalid="!!errors.length">
                <FieldLabel :for="`${side.key}-name`">Nama lengkap</FieldLabel>
                <Input
                  :id="`${side.key}-name`"
                  v-bind="field"
                  type="text"
                  maxlength="100"
                  placeholder="Contoh: Raka Pratama"
                  :disabled="disabled"
                  :aria-invalid="!!errors.length"
                />
                <FieldError :errors="errors" />
              </Field>
            </VeeField>

            <VeeField v-slot="{ field, errors }" :name="`${side.key}.nickname`">
              <Field :data-invalid="!!errors.length">
                <FieldLabel :for="`${side.key}-nickname`">Nama panggilan</FieldLabel>
                <Input
                  :id="`${side.key}-nickname`"
                  v-bind="field"
                  type="text"
                  maxlength="50"
                  placeholder="Contoh: Raka"
                  :disabled="disabled"
                  :aria-invalid="!!errors.length"
                />
                <FieldError :errors="errors" />
              </Field>
            </VeeField>

            <VeeField v-slot="{ field, errors }" :name="`${side.key}.parents`">
              <Field :data-invalid="!!errors.length">
                <FieldLabel :for="`${side.key}-parents`">Orang tua</FieldLabel>
                <Input
                  :id="`${side.key}-parents`"
                  v-bind="field"
                  type="text"
                  maxlength="200"
                  :placeholder="side.parentsPlaceholder"
                  :disabled="disabled"
                  :aria-invalid="!!errors.length"
                />
                <FieldError :errors="errors" />
              </Field>
            </VeeField>
          </FieldGroup>
        </CardContent>
      </Card>
    </div>

    <div class="flex justify-end">
      <Button type="submit" :disabled="disabled || isSubmitting || editor.saving || uploadingSide !== null">
        <Spinner v-if="isSubmitting || editor.saving" />
        Simpan Mempelai
      </Button>
    </div>
  </form>
</template>
