<script setup lang="ts">
import { watch } from 'vue'
import { toTypedSchema } from '@vee-validate/zod'
import { Field as VeeField, useFieldArray, useForm } from 'vee-validate'
import { toast } from 'vue-sonner'
import { z } from 'zod'
import {
  ArrowDownIcon,
  ArrowUpIcon,
  BookHeartIcon,
  PlusIcon,
  Trash2Icon,
} from '@lucide/vue'
import { fieldErrors, toUserMessage } from '@/api/errors'
import type { Invitation, UpdateInvitationBody } from '@/api/types'
import { usePlanError } from '@/composables/usePlanError'
import { useEditorStore } from '@/stores/editor'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'

const props = defineProps<{ disabled?: boolean }>()

const MAX_STORIES = 20
const MAX_TITLE_LENGTH = 100
const MAX_BODY_LENGTH = 2000
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

type StoryFormItem = {
  date: string
  title: string
  body: string
}

function toDateInput(raw: string | null): string {
  if (!raw) return ''
  const match = raw.match(/^(\d{4}-\d{2}-\d{2})/)
  if (match?.[1]) return match[1]
  const parsed = new Date(raw)
  if (Number.isNaN(parsed.getTime())) return ''
  return parsed.toISOString().slice(0, 10)
}

function fromInvitationStory(story: Invitation['stories'][number]): StoryFormItem {
  return {
    date: toDateInput(story.date),
    title: story.title,
    body: story.body,
  }
}

function emptyStory(): StoryFormItem {
  return {
    date: '',
    title: '',
    body: '',
  }
}

const storySchema = z.object({
  date: z
    .string()
    .trim()
    .refine((val) => val === '' || DATE_RE.test(val), 'Format tanggal harus YYYY-MM-DD'),
  title: z
    .string()
    .trim()
    .min(1, 'Judul momen wajib diisi')
    .max(MAX_TITLE_LENGTH, `Maksimal ${MAX_TITLE_LENGTH} karakter`),
  body: z.string().max(MAX_BODY_LENGTH, `Maksimal ${MAX_BODY_LENGTH} karakter`),
})

const schema = toTypedSchema(
  z.object({
    stories: z.array(storySchema).max(MAX_STORIES, `Maksimal ${MAX_STORIES} cerita`),
  }),
)

const editor = useEditorStore()
const { handlePlanError } = usePlanError()

const { handleSubmit, isSubmitting, meta, resetForm, setErrors } = useForm<{
  stories: StoryFormItem[]
}>({
  validationSchema: schema,
  initialValues: { stories: [] },
})

const { fields, push, remove, swap } = useFieldArray<StoryFormItem>('stories')

watch(
  () => editor.invitation,
  (inv) => {
    if (!inv) return
    resetForm({
      values: {
        stories: inv.stories.map(fromInvitationStory),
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

function addStory() {
  if (props.disabled || fields.value.length >= MAX_STORIES) return
  push(emptyStory())
}

function moveUp(index: number) {
  if (props.disabled || index <= 0) return
  swap(index, index - 1)
}

function moveDown(index: number) {
  if (props.disabled || index >= fields.value.length - 1) return
  swap(index, index + 1)
}

const onSubmit = handleSubmit(async (form) => {
  if (props.disabled) return
  const payload: NonNullable<UpdateInvitationBody['stories']> = form.stories.map((story) => ({
    date: story.date.trim() || null,
    title: story.title.trim(),
    body: story.body.trim(),
  }))

  try {
    await editor.save({ stories: payload })
    toast.success('Daftar cerita tersimpan.')
  } catch (err) {
    const errors = fieldErrors(err)
    if (Object.keys(errors).length > 0) {
      setErrors(errors)
    }
    if (!handlePlanError(err)) toast.error(toUserMessage(err))
  }
})
</script>

<template>
  <form class="flex flex-col gap-6" novalidate @submit="onSubmit">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="text-base font-semibold">Kisah Cinta</h2>
        <p class="text-sm text-muted-foreground">
          {{ fields.length }} / {{ MAX_STORIES }} momen ditambahkan.
        </p>
      </div>

      <Button
        type="button"
        variant="outline"
        size="sm"
        :disabled="disabled || fields.length >= MAX_STORIES"
        @click="addStory"
      >
        <PlusIcon data-icon="inline-start" />
        Tambah Cerita
      </Button>
    </div>

    <Empty v-if="fields.length === 0" class="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <BookHeartIcon />
        </EmptyMedia>
        <EmptyTitle>Belum ada cerita</EmptyTitle>
        <EmptyDescription>
          Bagikan momen perjalanan kalian, misalnya pertama bertemu, lamaran, atau menuju pelaminan.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button type="button" variant="outline" :disabled="disabled" @click="addStory">
          <PlusIcon data-icon="inline-start" />
          Tambah Cerita Pertama
        </Button>
      </EmptyContent>
    </Empty>

    <div v-else class="flex flex-col gap-4">
      <Card v-for="(field, index) in fields" :key="field.key">
        <CardHeader>
          <CardTitle class="text-base">Momen {{ index + 1 }}</CardTitle>
          <CardAction class="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              :disabled="disabled || index === 0"
              :aria-label="`Naikkan urutan momen ${index + 1}`"
              @click="moveUp(index)"
            >
              <ArrowUpIcon />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              :disabled="disabled || index === fields.length - 1"
              :aria-label="`Turunkan urutan momen ${index + 1}`"
              @click="moveDown(index)"
            >
              <ArrowDownIcon />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              :disabled="disabled"
              :aria-label="`Hapus momen ${index + 1}`"
              @click="remove(index)"
            >
              <Trash2Icon class="text-destructive" />
            </Button>
          </CardAction>
        </CardHeader>

        <CardContent>
          <FieldGroup>
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <VeeField v-slot="{ componentField, errors }" :name="`stories.${index}.date`">
                <Field :data-invalid="errors.length > 0">
                  <FieldLabel :for="`story-${index}-date`">Tanggal (opsional)</FieldLabel>
                  <Input
                    :id="`story-${index}-date`"
                    v-bind="componentField"
                    type="date"
                    :disabled="disabled"
                    :aria-invalid="errors.length > 0"
                  />
                  <FieldError v-if="errors.length > 0" :errors="errors" />
                </Field>
              </VeeField>

              <VeeField v-slot="{ componentField, errors }" :name="`stories.${index}.title`">
                <Field class="sm:col-span-2" :data-invalid="errors.length > 0">
                  <FieldLabel :for="`story-${index}-title`">Judul Momen</FieldLabel>
                  <Input
                    :id="`story-${index}-title`"
                    v-bind="componentField"
                    type="text"
                    :maxlength="MAX_TITLE_LENGTH"
                    placeholder="Contoh: Pertama Kali Bertemu"
                    :disabled="disabled"
                    :aria-invalid="errors.length > 0"
                  />
                  <FieldError v-if="errors.length > 0" :errors="errors" />
                </Field>
              </VeeField>
            </div>

            <VeeField v-slot="{ componentField, errors }" :name="`stories.${index}.body`">
              <Field :data-invalid="errors.length > 0">
                <FieldLabel :for="`story-${index}-body`">Cerita</FieldLabel>
                <Textarea
                  :id="`story-${index}-body`"
                  v-bind="componentField"
                  rows="3"
                  :maxlength="MAX_BODY_LENGTH"
                  placeholder="Ceritakan singkat momen spesial ini..."
                  :disabled="disabled"
                  :aria-invalid="errors.length > 0"
                />
                <FieldDescription>Maksimal {{ MAX_BODY_LENGTH }} karakter.</FieldDescription>
                <FieldError v-if="errors.length > 0" :errors="errors" />
              </Field>
            </VeeField>
          </FieldGroup>
        </CardContent>
      </Card>
    </div>

    <div class="flex items-center justify-end gap-3 border-t pt-4">
      <p v-if="meta.dirty" class="text-xs text-muted-foreground">Ada perubahan belum disimpan</p>
      <Button type="submit" :disabled="disabled || isSubmitting || editor.saving">
        <Spinner v-if="isSubmitting || editor.saving" data-icon="inline-start" />
        Simpan Cerita
      </Button>
    </div>
  </form>
</template>
