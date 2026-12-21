<script setup lang="ts">
import { computed, ref } from 'vue'
import { Field as VeeField, useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import { useRoute } from 'vue-router'
import { toast } from 'vue-sonner'
import { z } from 'zod'
import { CheckCircle2Icon, SendIcon, TriangleAlertIcon } from '@lucide/vue'
import { api, unwrap } from '@/api/client'
import { ApiError, fieldErrors, toUserMessage } from '@/api/errors'
import type { Attendance, PublicInvitation, PublicRsvp, PublicRsvpBody } from '@/api/types'
import { ATTENDANCE_LABELS } from '@/lib/labels'
import type { ThemeVariant } from '../themes'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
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
  FieldLegend,
  FieldSet,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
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

const { slug, guest, variant, preview = false } = defineProps<{
  slug: string
  guest: PublicInvitation['guest']
  variant: ThemeVariant
  preview?: boolean
}>()

const emit = defineEmits<{ 'wish-added': [wish: PublicRsvp] }>()

const ATTENDANCE_OPTIONS: Attendance[] = ['hadir', 'tidak_hadir', 'ragu']

const route = useRoute()

const to = computed(() => {
  const raw = route.query.to
  return typeof raw === 'string' ? raw.trim() : ''
})

const maxPax = computed(() => (guest ? Math.max(1, guest.pax_quota) : 10))
const paxOptions = computed(() => Array.from({ length: maxPax.value }, (_, index) => index + 1))

type RsvpFormValues = {
  name: string
  attendance: Attendance
  pax: number
  message: string
}

// Same limits as the backend: name ≤100, pax within the quota (10 without a guest), message ≤500.
const schema = toTypedSchema(
  z.object({
    name: guest
      ? z.string()
      : z.string().trim().min(1, 'Nama wajib diisi').max(100, 'Maksimal 100 karakter'),
    attendance: z.enum(['hadir', 'tidak_hadir', 'ragu']),
    pax: z
      .number({ invalid_type_error: 'Pilih jumlah orang' })
      .int('Jumlah orang harus bilangan bulat')
      .min(1, 'Minimal 1 orang')
      .max(maxPax.value, `Maksimal ${maxPax.value} orang`),
    message: z.string().max(500, 'Maksimal 500 karakter'),
  }),
)

const { handleSubmit, isSubmitting, setErrors, values } = useForm<RsvpFormValues>({
  validationSchema: schema,
  initialValues: { name: '', attendance: 'hadir', pax: 1, message: '' },
})

const submitted = ref<PublicRsvp | null>(null)
const rateLimitMessage = ref<string | null>(null)

const showPax = computed(() => values.attendance !== 'tidak_hadir')
const messageLength = computed(() => values.message.length)
const formDisabled = computed(() => preview || isSubmitting.value)

function maxPaxFromError(err: unknown): number | null {
  if (!(err instanceof ApiError) || err.status !== 400) return null
  const details = err.details as { max_pax?: unknown } | undefined
  return typeof details?.max_pax === 'number' ? details.max_pax : null
}

const onSubmit = handleSubmit(async (form) => {
  if (preview) return

  rateLimitMessage.value = null
  const body: PublicRsvpBody = {
    attendance: form.attendance,
    pax: form.attendance === 'tidak_hadir' ? 0 : form.pax,
    message: form.message.trim(),
  }
  if (!guest) body.name = form.name.trim()
  if (to.value) body.to = to.value

  try {
    const { data } = await unwrap(
      api.POST('/api/v1/public/invitations/{slug}/rsvps', {
        params: { path: { slug } },
        body,
      }),
    )
    submitted.value = data
    toast.success('RSVP dan ucapanmu sudah terkirim.')
    if (data.message.trim() !== '') emit('wish-added', data)
  } catch (err) {
    if (err instanceof ApiError && err.status === 429) {
      const message = 'Terlalu banyak percobaan. Tunggu beberapa menit, lalu coba lagi, ya.'
      rateLimitMessage.value = message
      toast.error(message)
      return
    }

    const serverMaxPax = maxPaxFromError(err)
    if (serverMaxPax !== null) {
      setErrors({ pax: `Maksimal ${serverMaxPax} orang untuk tautan ini.` })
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
  <section class="inv-section inv-rsvp px-5 py-10">
    <div class="inv-head text-center">
      <p class="inv-eyebrow text-xs font-medium tracking-[0.2em] uppercase opacity-70">
        Konfirmasi Kehadiran
      </p>
      <h2 class="inv-title mt-1 text-2xl font-semibold" :class="variant.heading">RSVP &amp; Ucapan</h2>
    </div>

    <Card v-if="submitted" class="inv-card mt-6" :class="variant.surface">
      <CardHeader class="justify-items-center text-center">
        <span
          class="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary"
        >
          <CheckCircle2Icon class="size-6" aria-hidden="true" />
        </span>
        <CardTitle>Terima kasih, {{ submitted.name }}</CardTitle>
        <CardDescription>
          Konfirmasi kehadiran dan ucapanmu sudah tersimpan.
          <template v-if="submitted.attendance === 'hadir'">
            Kami menantikan kedatanganmu bersama {{ submitted.pax }} orang.
          </template>
          <template v-else-if="submitted.attendance === 'ragu'">
            Terima kasih sudah mengabari. Semoga kamu bisa hadir.
          </template>
          <template v-else>Terima kasih sudah memberi kabar.</template>
        </CardDescription>
      </CardHeader>

      <CardContent v-if="submitted.message">
        <p class="rounded-2xl bg-muted/60 px-4 py-3 text-center text-sm whitespace-pre-line opacity-85">
          {{ submitted.message }}
        </p>
      </CardContent>
    </Card>

    <Card v-else class="inv-card mt-6" :class="variant.surface">
      <CardContent>
        <form class="flex flex-col gap-6" novalidate @submit="onSubmit">
          <FieldGroup>
            <p v-if="guest" class="text-sm opacity-75">
              Kamu mengisi sebagai
              <span class="font-semibold">{{ guest.name }}</span>.
            </p>

            <VeeField v-else v-slot="{ field, errors }" name="name">
              <Field :data-invalid="!!errors.length">
                <FieldLabel for="rsvp-name">Nama</FieldLabel>
                <Input
                  id="rsvp-name"
                  v-bind="field"
                  type="text"
                  autocomplete="name"
                  maxlength="100"
                  placeholder="Nama lengkap"
                  :disabled="formDisabled"
                  :aria-invalid="!!errors.length"
                />
                <FieldError :errors="errors" />
              </Field>
            </VeeField>

            <VeeField v-slot="{ field, errors }" name="attendance">
              <FieldSet :data-invalid="!!errors.length">
                <FieldLegend variant="label">Kehadiran</FieldLegend>
                <RadioGroup
                  :model-value="field.value"
                  :disabled="formDisabled"
                  @update:model-value="field.onChange"
                >
                  <Label
                    v-for="attendance in ATTENDANCE_OPTIONS"
                    :key="attendance"
                    :for="`rsvp-attendance-${attendance}`"
                    class="flex items-center gap-3 rounded-2xl border p-3 text-sm font-normal select-none"
                    :class="[
                      field.value === attendance ? 'border-primary bg-primary/5' : 'border-border',
                      formDisabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
                    ]"
                  >
                    <RadioGroupItem
                      :id="`rsvp-attendance-${attendance}`"
                      :value="attendance"
                    />
                    <span>{{ ATTENDANCE_LABELS[attendance].label }}</span>
                  </Label>
                </RadioGroup>
                <FieldError :errors="errors" />
              </FieldSet>
            </VeeField>

            <!-- Without keep-value, hiding this field drops `pax` and validation then fails out of sight. -->
            <VeeField v-if="showPax" v-slot="{ field, errors }" name="pax" keep-value>
              <Field :data-invalid="!!errors.length">
                <FieldLabel for="rsvp-pax">Jumlah orang</FieldLabel>
                <Select
                  :model-value="field.value"
                  :disabled="formDisabled"
                  @update:model-value="field.onChange"
                >
                  <SelectTrigger
                    id="rsvp-pax"
                    class="w-full"
                    :aria-invalid="!!errors.length"
                  >
                    <SelectValue placeholder="Pilih jumlah orang" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem v-for="count in paxOptions" :key="count" :value="count">
                        {{ count }} orang
                      </SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
                <FieldDescription v-if="guest">
                  Maksimal {{ maxPax }} orang sesuai kuota tamu.
                </FieldDescription>
                <FieldError :errors="errors" />
              </Field>
            </VeeField>

            <VeeField v-slot="{ field, errors }" name="message">
              <Field :data-invalid="!!errors.length">
                <FieldLabel for="rsvp-message">Ucapan &amp; doa</FieldLabel>
                <Textarea
                  id="rsvp-message"
                  v-bind="field"
                  rows="4"
                  maxlength="500"
                  placeholder="Tulis doa dan ucapan untuk mempelai…"
                  :disabled="formDisabled"
                  :aria-invalid="!!errors.length"
                />
                <div class="flex items-start justify-between gap-3">
                  <FieldDescription>Opsional, maksimal 500 karakter.</FieldDescription>
                  <span
                    class="shrink-0 text-xs tabular-nums"
                    :class="
                      messageLength > 500 ? 'text-destructive' : 'text-muted-foreground'
                    "
                  >
                    {{ messageLength }}/500
                  </span>
                </div>
                <FieldError :errors="errors" />
              </Field>
            </VeeField>

            <Alert v-if="rateLimitMessage" variant="destructive">
              <TriangleAlertIcon aria-hidden="true" />
              <AlertTitle>Belum bisa mengirim</AlertTitle>
              <AlertDescription>{{ rateLimitMessage }}</AlertDescription>
            </Alert>

            <p v-if="preview" class="text-xs opacity-70">
              Form dinonaktifkan di pratinjau.
            </p>

            <Button type="submit" class="w-full" :disabled="formDisabled">
              <Spinner v-if="isSubmitting" />
              <SendIcon v-else data-icon="inline-start" aria-hidden="true" />
              Kirim RSVP
            </Button>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  </section>
</template>
