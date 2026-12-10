<script setup lang="ts">
import { shallowRef, watch } from 'vue'
import { Field as VeeField, useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import { toast } from 'vue-sonner'
import { z } from 'zod'
import { LockIcon } from '@lucide/vue'
import { api, unwrap } from '@/api/client'
import { ApiError, fieldErrors, toUserMessage } from '@/api/errors'
import type { Theme } from '@/api/types'
import { PLAN_LABELS } from '@/lib/labels'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from '@/components/ui/input-group'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ 'update:open': [open: boolean]; created: [id: string] }>()

// Same rule as the backend: 3–60 characters, lowercase letters, digits and single dashes.
const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/

const schema = toTypedSchema(
  z.object({
    slug: z
      .string()
      .min(3, 'Minimal 3 karakter')
      .max(60, 'Maksimal 60 karakter')
      .regex(SLUG_PATTERN, 'Pakai huruf kecil, angka, dan tanda hubung'),
    theme_id: z.string().min(1, 'Pilih tema dulu'),
    groom: z.string().max(100, 'Maksimal 100 karakter'),
    bride: z.string().max(100, 'Maksimal 100 karakter'),
  }),
)

type CreateForm = { slug: string; theme_id: string; groom: string; bride: string }

const { handleSubmit, isSubmitting, setErrors, resetForm, values, setFieldValue } =
  useForm<CreateForm>({
    validationSchema: schema,
    initialValues: { slug: '', theme_id: '', groom: '', bride: '' },
  })

/**
 * Lowercase, spaces to dashes, drop anything that is not a letter, digit or dash.
 * Runs on every keystroke, so a trailing dash stays: the next letter is still to come.
 */
function normalizeSlug(value: string) {
  return value
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-{2,}/g, '-')
    .replace(/^-+/, '')
}

watch(
  () => values.slug,
  (value) => {
    // Closing the dialog unmounts its fields, which clears their values.
    if (!value) return
    const normalized = normalizeSlug(value)
    if (normalized !== value) setFieldValue('slug', normalized)
  },
)

const themes = shallowRef<Theme[]>([])
const themesLoading = shallowRef(false)
const themesError = shallowRef<string | null>(null)

async function loadThemes() {
  themesLoading.value = true
  themesError.value = null
  try {
    const { data } = await unwrap(api.GET('/api/v1/themes'))
    themes.value = data
    const firstFree = data.find((theme) => theme.tier === 'free')
    if (!values.theme_id && firstFree) setFieldValue('theme_id', firstFree.id)
  } catch (err) {
    themesError.value = toUserMessage(err)
  } finally {
    themesLoading.value = false
  }
}

watch(
  () => props.open,
  (open) => {
    if (!open) return
    resetForm()
    void loadThemes()
  },
  { immediate: true },
)

const onSubmit = handleSubmit(async (form) => {
  try {
    const { data } = await unwrap(
      api.POST('/api/v1/invitations', {
        body: {
          slug: form.slug,
          theme_id: form.theme_id,
          couple: {
            groom: { name: form.groom.trim(), nickname: '', parents: '', photo_url: null },
            bride: { name: form.bride.trim(), nickname: '', parents: '', photo_url: null },
          },
        },
      }),
    )
    toast.success('Undangan dibuat. Lengkapi detailnya di editor.')
    emit('created', data.id)
  } catch (err) {
    if (err instanceof ApiError && err.code === 'CONFLICT') {
      setErrors({ slug: 'Alamat ini sudah dipakai' })
      return
    }
    const errors = fieldErrors(err)
    if (Object.keys(errors).length > 0) {
      setErrors(errors)
      return
    }
    toast.error(toUserMessage(err))
  }
})
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Buat Undangan Baru</DialogTitle>
        <DialogDescription>
          Tentukan alamat undangan dan temanya. Semua isian lain bisa diubah di editor.
        </DialogDescription>
      </DialogHeader>

      <form class="flex flex-col gap-6" novalidate @submit="onSubmit">
        <FieldGroup>
          <VeeField v-slot="{ field, errors }" name="slug">
            <Field :data-invalid="!!errors.length">
              <FieldLabel for="invitation-slug">Alamat undangan</FieldLabel>
              <InputGroup>
                <InputGroupAddon align="inline-start">
                  <InputGroupText>undaang.id/u/</InputGroupText>
                </InputGroupAddon>
                <InputGroupInput
                  id="invitation-slug"
                  v-bind="field"
                  placeholder="raka-dan-sinta"
                  autocomplete="off"
                  autocapitalize="none"
                  spellcheck="false"
                  :aria-invalid="!!errors.length"
                />
              </InputGroup>
              <FieldDescription>
                Huruf kecil, angka, dan tanda hubung. 3–60 karakter.
              </FieldDescription>
              <FieldError :errors="errors" />
            </Field>
          </VeeField>

          <VeeField v-slot="{ field, errors }" name="theme_id">
            <Field :data-invalid="!!errors.length">
              <FieldLabel id="theme-label">Tema</FieldLabel>

              <div v-if="themesLoading" class="grid gap-2" aria-busy="true">
                <p class="sr-only" role="status">Memuat tema</p>
                <Skeleton v-for="n in 3" :key="n" class="h-16 rounded-2xl" />
              </div>

              <p v-else-if="themesError" class="text-sm text-muted-foreground">
                {{ themesError }}
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  class="h-auto p-0"
                  @click="loadThemes"
                >
                  Coba lagi
                </Button>
              </p>

              <p v-else-if="!themes.length" class="text-sm text-muted-foreground">
                Belum ada tema aktif. Coba lagi nanti.
              </p>

              <RadioGroup
                v-else
                :model-value="field.value"
                aria-labelledby="theme-label"
                class="grid gap-2"
                @update:model-value="field.onChange"
              >
                <Label
                  v-for="theme in themes"
                  :key="theme.id"
                  :for="`theme-${theme.id}`"
                  class="flex items-center gap-3 rounded-2xl border p-3 text-sm font-normal select-none"
                  :class="[
                    field.value === theme.id ? 'border-primary bg-primary/5' : 'border-border',
                    theme.tier === 'free' ? 'cursor-pointer' : 'cursor-not-allowed opacity-60',
                  ]"
                >
                  <RadioGroupItem
                    :id="`theme-${theme.id}`"
                    :value="theme.id"
                    :disabled="theme.tier !== 'free'"
                  />
                  <span class="flex min-w-0 flex-1 items-center justify-between gap-2">
                    <span class="truncate">{{ theme.name }}</span>
                    <Badge
                      :variant="PLAN_LABELS[theme.tier].variant"
                      :class="PLAN_LABELS[theme.tier].class"
                    >
                      {{ PLAN_LABELS[theme.tier].label }}
                    </Badge>
                  </span>
                  <LockIcon
                    v-if="theme.tier !== 'free'"
                    class="size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <span v-if="theme.tier !== 'free'" class="sr-only">
                    Terkunci, butuh paket berbayar
                  </span>
                </Label>
              </RadioGroup>

              <FieldDescription>
                Tema Basic dan Premium terkunci sampai undangan di-upgrade.
              </FieldDescription>
              <FieldError :errors="errors" />
            </Field>
          </VeeField>

          <div class="grid gap-4 sm:grid-cols-2">
            <VeeField v-slot="{ field, errors }" name="groom">
              <Field :data-invalid="!!errors.length">
                <FieldLabel for="groom-name">
                  Nama mempelai pria
                  <span class="font-normal text-muted-foreground">(opsional)</span>
                </FieldLabel>
                <Input
                  id="groom-name"
                  v-bind="field"
                  placeholder="Raka Pratama"
                  autocomplete="off"
                  :aria-invalid="!!errors.length"
                />
                <FieldError :errors="errors" />
              </Field>
            </VeeField>

            <VeeField v-slot="{ field, errors }" name="bride">
              <Field :data-invalid="!!errors.length">
                <FieldLabel for="bride-name">
                  Nama mempelai wanita
                  <span class="font-normal text-muted-foreground">(opsional)</span>
                </FieldLabel>
                <Input
                  id="bride-name"
                  v-bind="field"
                  placeholder="Sinta Dewi"
                  autocomplete="off"
                  :aria-invalid="!!errors.length"
                />
                <FieldError :errors="errors" />
              </Field>
            </VeeField>
          </div>
        </FieldGroup>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            :disabled="isSubmitting"
            @click="emit('update:open', false)"
          >
            Batal
          </Button>
          <Button type="submit" :disabled="isSubmitting || themesLoading">
            <Spinner v-if="isSubmitting" />
            Buat undangan
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
