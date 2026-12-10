<script setup lang="ts">
import { watch } from 'vue'
import { toTypedSchema } from '@vee-validate/zod'
import { Field as VeeField, useFieldArray, useForm } from 'vee-validate'
import { toast } from 'vue-sonner'
import { z } from 'zod'
import { CalendarIcon, PlusIcon, Trash2Icon } from '@lucide/vue'
import { fieldErrors, toUserMessage } from '@/api/errors'
import type { Invitation, UpdateInvitationBody } from '@/api/types'
import { usePlanError } from '@/composables/usePlanError'
import { EVENT_TYPE_LABELS } from '@/lib/labels'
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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'

const props = defineProps<{ disabled?: boolean }>()

const MAX_EVENTS = 10
const EVENT_TYPES = ['akad', 'pemberkatan', 'resepsi'] as const
type EventType = (typeof EVENT_TYPES)[number]

type EventFormItem = {
  type: EventType
  date: string
  start_time: string
  end_time: string
  venue: string
  address: string
  maps_url: string
}

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

function toLocalDate(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

function toLocalTime(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`
}

function combineToIso(dateStr: string, timeStr: string): string {
  return new Date(`${dateStr}T${timeStr}:00`).toISOString()
}

function toEventType(raw: string): EventType {
  return (EVENT_TYPES as readonly string[]).includes(raw) ? (raw as EventType) : 'akad'
}

function fromInvitationEvent(ev: Invitation['events'][number]): EventFormItem {
  return {
    type: toEventType(ev.type),
    date: toLocalDate(ev.start_at),
    start_time: toLocalTime(ev.start_at),
    end_time: toLocalTime(ev.end_at),
    venue: ev.venue,
    address: ev.address,
    maps_url: ev.maps_url ?? '',
  }
}

function emptyEvent(): EventFormItem {
  return {
    type: 'akad',
    date: '',
    start_time: '09:00',
    end_time: '',
    venue: '',
    address: '',
    maps_url: '',
  }
}

const eventSchema = z
  .object({
    type: z.enum(EVENT_TYPES),
    date: z.string().min(1, 'Tanggal wajib diisi'),
    start_time: z.string().min(1, 'Jam mulai wajib diisi'),
    end_time: z.string(),
    venue: z.string().trim().min(1, 'Nama tempat wajib diisi').max(200, 'Maksimal 200 karakter'),
    address: z.string().max(500, 'Maksimal 500 karakter'),
    maps_url: z.string().trim(),
  })
  .superRefine((ev, ctx) => {
    if (ev.date && ev.start_time) {
      const start = new Date(`${ev.date}T${ev.start_time}:00`)
      if (Number.isNaN(start.getTime())) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['date'],
          message: 'Tanggal atau jam mulai tidak valid',
        })
      } else if (ev.end_time) {
        const end = new Date(`${ev.date}T${ev.end_time}:00`)
        if (Number.isNaN(end.getTime())) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['end_time'],
            message: 'Jam selesai tidak valid',
          })
        } else if (end.getTime() < start.getTime()) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['end_time'],
            message: 'Jam selesai tidak boleh sebelum jam mulai',
          })
        }
      }
    }

    if (ev.maps_url) {
      const parsed = z.string().url().safeParse(ev.maps_url)
      if (!parsed.success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['maps_url'],
          message: 'Link Google Maps harus berupa URL yang valid',
        })
      }
    }
  })

const schema = toTypedSchema(
  z.object({
    events: z.array(eventSchema).max(MAX_EVENTS, `Maksimal ${MAX_EVENTS} acara`),
  }),
)

const editor = useEditorStore()
const { handlePlanError } = usePlanError()

const { handleSubmit, isSubmitting, meta, resetForm, setErrors } = useForm<{
  events: EventFormItem[]
}>({
  validationSchema: schema,
  initialValues: { events: [] },
})

const { fields, push, remove } = useFieldArray<EventFormItem>('events')

watch(
  () => editor.invitation,
  (inv) => {
    if (!inv) return
    resetForm({
      values: {
        events: inv.events.map(fromInvitationEvent),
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

function addEvent() {
  if (props.disabled || fields.value.length >= MAX_EVENTS) return
  push(emptyEvent())
}

function mapServerErrors(raw: Record<string, string>): Record<string, string> {
  const mapped: Record<string, string> = {}
  for (const [path, message] of Object.entries(raw)) {
    const normalized = path
      .replace(/\.start_at$/, '.start_time')
      .replace(/\.end_at$/, '.end_time')
    mapped[normalized] = message
  }
  return mapped
}

const onSubmit = handleSubmit(async (form) => {
  if (props.disabled) return
  const payload: NonNullable<UpdateInvitationBody['events']> = form.events.map((ev) => ({
    type: ev.type,
    start_at: combineToIso(ev.date, ev.start_time),
    end_at: ev.end_time ? combineToIso(ev.date, ev.end_time) : null,
    venue: ev.venue.trim(),
    address: ev.address.trim(),
    maps_url: ev.maps_url.trim() || null,
  }))

  try {
    await editor.save({ events: payload })
    toast.success('Daftar acara tersimpan.')
  } catch (err) {
    const errors = mapServerErrors(fieldErrors(err))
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
        <h2 class="text-base font-semibold">Daftar Acara</h2>
        <p class="text-sm text-muted-foreground">
          {{ fields.length }} / {{ MAX_EVENTS }} acara ditambahkan.
        </p>
      </div>

      <Button
        type="button"
        variant="outline"
        size="sm"
        :disabled="disabled || fields.length >= MAX_EVENTS"
        @click="addEvent"
      >
        <PlusIcon data-icon="inline-start" />
        Tambah Acara
      </Button>
    </div>

    <Empty v-if="!fields.length" class="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <CalendarIcon aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>Belum ada acara</EmptyTitle>
        <EmptyDescription>
          Tambahkan akad nikah, pemberkatan, atau resepsi sebelum menerbitkan undangan.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button type="button" variant="outline" :disabled="disabled" @click="addEvent">
          <PlusIcon data-icon="inline-start" />
          Tambah Acara
        </Button>
      </EmptyContent>
    </Empty>

    <div v-else class="flex flex-col gap-4">
      <Card v-for="(item, idx) in fields" :key="item.key">
        <CardHeader>
          <CardTitle class="text-base">
            Acara {{ idx + 1 }} — {{ EVENT_TYPE_LABELS[item.value.type] }}
          </CardTitle>
          <CardAction>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              :disabled="disabled"
              :aria-label="`Hapus acara ${idx + 1}`"
              @click="remove(idx)"
            >
              <Trash2Icon data-icon="inline-start" />
              Hapus
            </Button>
          </CardAction>
        </CardHeader>

        <CardContent>
          <FieldGroup>
            <div class="grid gap-4 sm:grid-cols-2">
              <VeeField v-slot="{ field, errors }" :name="`events.${idx}.type`">
                <Field :data-invalid="!!errors.length">
                  <FieldLabel :for="`event-type-${idx}`">Jenis acara</FieldLabel>
                  <Select
                    :model-value="field.value"
                    :disabled="disabled"
                    @update:model-value="field.onChange"
                  >
                    <SelectTrigger
                      :id="`event-type-${idx}`"
                      class="w-full"
                      :aria-invalid="!!errors.length"
                    >
                      <SelectValue placeholder="Pilih jenis acara" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectItem v-for="t in EVENT_TYPES" :key="t" :value="t">
                          {{ EVENT_TYPE_LABELS[t] }}
                        </SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                  <FieldError :errors="errors" />
                </Field>
              </VeeField>

              <VeeField v-slot="{ field, errors }" :name="`events.${idx}.date`">
                <Field :data-invalid="!!errors.length">
                  <FieldLabel :for="`event-date-${idx}`">Tanggal</FieldLabel>
                  <Input
                    :id="`event-date-${idx}`"
                    v-bind="field"
                    type="date"
                    :disabled="disabled"
                    :aria-invalid="!!errors.length"
                  />
                  <FieldError :errors="errors" />
                </Field>
              </VeeField>
            </div>

            <div class="grid gap-4 sm:grid-cols-2">
              <VeeField v-slot="{ field, errors }" :name="`events.${idx}.start_time`">
                <Field :data-invalid="!!errors.length">
                  <FieldLabel :for="`event-start-${idx}`">Jam mulai</FieldLabel>
                  <Input
                    :id="`event-start-${idx}`"
                    v-bind="field"
                    type="time"
                    :disabled="disabled"
                    :aria-invalid="!!errors.length"
                  />
                  <FieldError :errors="errors" />
                </Field>
              </VeeField>

              <VeeField v-slot="{ field, errors }" :name="`events.${idx}.end_time`">
                <Field :data-invalid="!!errors.length">
                  <FieldLabel :for="`event-end-${idx}`">
                    Jam selesai
                    <span class="font-normal text-muted-foreground">(opsional)</span>
                  </FieldLabel>
                  <Input
                    :id="`event-end-${idx}`"
                    v-bind="field"
                    type="time"
                    :disabled="disabled"
                    :aria-invalid="!!errors.length"
                  />
                  <FieldError :errors="errors" />
                </Field>
              </VeeField>
            </div>

            <VeeField v-slot="{ field, errors }" :name="`events.${idx}.venue`">
              <Field :data-invalid="!!errors.length">
                <FieldLabel :for="`event-venue-${idx}`">Nama tempat</FieldLabel>
                <Input
                  :id="`event-venue-${idx}`"
                  v-bind="field"
                  type="text"
                  maxlength="200"
                  placeholder="Contoh: Masjid Agung Al-Azhar"
                  :disabled="disabled"
                  :aria-invalid="!!errors.length"
                />
                <FieldError :errors="errors" />
              </Field>
            </VeeField>

            <VeeField v-slot="{ field, errors }" :name="`events.${idx}.address`">
              <Field :data-invalid="!!errors.length">
                <FieldLabel :for="`event-address-${idx}`">Alamat lengkap</FieldLabel>
                <Textarea
                  :id="`event-address-${idx}`"
                  v-bind="field"
                  rows="2"
                  maxlength="500"
                  placeholder="Jl. Sisingamangaraja, Kebayoran Baru, Jakarta Selatan"
                  :disabled="disabled"
                  :aria-invalid="!!errors.length"
                />
                <FieldError :errors="errors" />
              </Field>
            </VeeField>

            <VeeField v-slot="{ field, errors }" :name="`events.${idx}.maps_url`">
              <Field :data-invalid="!!errors.length">
                <FieldLabel :for="`event-maps-${idx}`">
                  Link Google Maps (opsional)
                </FieldLabel>
                <Input
                  :id="`event-maps-${idx}`"
                  v-bind="field"
                  type="url"
                  placeholder="Tempel link Google Maps"
                  :disabled="disabled"
                  :aria-invalid="!!errors.length"
                />
                <FieldDescription>
                  Tempel tautan lokasi agar tamu bisa membuka navigasi langsung.
                </FieldDescription>
                <FieldError :errors="errors" />
              </Field>
            </VeeField>
          </FieldGroup>
        </CardContent>
      </Card>
    </div>

    <div class="flex justify-end">
      <Button type="submit" :disabled="disabled || isSubmitting || editor.saving">
        <Spinner v-if="isSubmitting || editor.saving" />
        Simpan Acara
      </Button>
    </div>
  </form>
</template>
