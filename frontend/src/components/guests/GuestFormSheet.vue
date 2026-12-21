<script setup lang="ts">
import { computed, watch } from 'vue'
import { Field as VeeField, useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import { toast } from 'vue-sonner'
import { z } from 'zod'
import { api, unwrap } from '@/api/client'
import { fieldErrors, toUserMessage } from '@/api/errors'
import type { Guest, GuestBody } from '@/api/types'
import { usePlanError } from '@/composables/usePlanError'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Spinner } from '@/components/ui/spinner'

const props = defineProps<{
  open: boolean
  invitationId: string
  guest: Guest | null
}>()

const emit = defineEmits<{
  'update:open': [open: boolean]
  saved: [guest: Guest]
}>()

const PHONE_PATTERN = /^\+?[0-9 -]{6,20}$/
const PAX_OPTIONS = Array.from({ length: 20 }, (_, index) => index + 1)

type GuestFormValues = {
  name: string
  phone: string
  group: string
  pax_quota: number
}

const schema = toTypedSchema(
  z.object({
    name: z.string().trim().min(1, 'Nama wajib diisi').max(100, 'Maksimal 100 karakter'),
    phone: z
      .string()
      .trim()
      .max(20, 'Maksimal 20 karakter')
      .refine(
        (value) => value === '' || PHONE_PATTERN.test(value),
        'Nomor WhatsApp tidak valid (6–20 digit, boleh + dan spasi)',
      ),
    group: z.string().trim().max(50, 'Maksimal 50 karakter'),
    pax_quota: z
      .number({ invalid_type_error: 'Pilih kuota orang' })
      .int('Kuota orang harus bilangan bulat')
      .min(1, 'Minimal 1 orang')
      .max(20, 'Maksimal 20 orang'),
  }),
)

const { handleSubmit, isSubmitting, resetForm, setErrors } = useForm<GuestFormValues>({
  validationSchema: schema,
  initialValues: { name: '', phone: '', group: '', pax_quota: 2 },
})

const isEdit = computed(() => props.guest !== null)

function initialValues(): GuestFormValues {
  return {
    name: props.guest?.name ?? '',
    phone: props.guest?.phone ?? '',
    group: props.guest?.group ?? '',
    pax_quota: props.guest?.pax_quota ?? 2,
  }
}

watch(
  [() => props.open, () => props.guest?.id],
  ([open]) => {
    if (!open) return
    setErrors({})
    resetForm({ values: initialValues() })
  },
  { immediate: true },
)

const { handlePlanError } = usePlanError()

const onSubmit = handleSubmit(async (form) => {
  if (!props.invitationId) return

  const body: GuestBody = {
    name: form.name.trim(),
    phone: form.phone.trim() || null,
    group: form.group.trim() || null,
    pax_quota: form.pax_quota,
  }

  try {
    const { data } = props.guest
      ? await unwrap(
          api.PUT('/api/v1/invitations/{id}/guests/{guestId}', {
            params: { path: { id: props.invitationId, guestId: props.guest.id } },
            body,
          }),
        )
      : await unwrap(
          api.POST('/api/v1/invitations/{id}/guests', {
            params: { path: { id: props.invitationId } },
            body,
          }),
        )

    toast.success(props.guest ? `Perubahan data ${data.name} disimpan` : `${data.name} ditambahkan`)
    emit('saved', data)
  } catch (err) {
    if (handlePlanError(err, props.invitationId)) return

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
  <Sheet :open="open" @update:open="emit('update:open', $event)">
    <SheetContent side="right" class="w-full overflow-hidden sm:max-w-md">
      <SheetHeader>
        <SheetTitle>{{ isEdit ? 'Edit tamu' : 'Tambah tamu' }}</SheetTitle>
        <SheetDescription>
          {{
            isEdit
              ? 'Perbarui data tamu. Tautan personal tetap sama.'
              : 'Setiap tamu mendapat tautan personal yang bisa dibagikan.'
          }}
        </SheetDescription>
      </SheetHeader>

      <form class="flex min-h-0 flex-1 flex-col" novalidate @submit="onSubmit">
        <div class="flex-1 overflow-y-auto px-4 py-2">
          <FieldGroup>
            <VeeField v-slot="{ field, errors }" name="name">
              <Field :data-invalid="!!errors.length">
                <FieldLabel for="guest-name">Nama</FieldLabel>
                <Input
                  id="guest-name"
                  v-bind="field"
                  type="text"
                  autocomplete="name"
                  maxlength="100"
                  placeholder="Nama tamu"
                  :disabled="isSubmitting"
                  :aria-invalid="!!errors.length"
                />
                <FieldError :errors="errors" />
              </Field>
            </VeeField>

            <VeeField v-slot="{ field, errors }" name="phone">
              <Field :data-invalid="!!errors.length">
                <FieldLabel for="guest-phone">
                  Nomor WhatsApp
                  <span class="font-normal text-muted-foreground">(opsional)</span>
                </FieldLabel>
                <Input
                  id="guest-phone"
                  v-bind="field"
                  type="tel"
                  autocomplete="tel"
                  maxlength="20"
                  placeholder="+62 812-3456-7890"
                  :disabled="isSubmitting"
                  :aria-invalid="!!errors.length"
                />
                <FieldDescription>Dipakai untuk tombol bagikan ke WhatsApp.</FieldDescription>
                <FieldError :errors="errors" />
              </Field>
            </VeeField>

            <VeeField v-slot="{ field, errors }" name="group">
              <Field :data-invalid="!!errors.length">
                <FieldLabel for="guest-group">
                  Grup
                  <span class="font-normal text-muted-foreground">(opsional)</span>
                </FieldLabel>
                <Input
                  id="guest-group"
                  v-bind="field"
                  type="text"
                  maxlength="50"
                  placeholder="Keluarga, teman kantor, …"
                  :disabled="isSubmitting"
                  :aria-invalid="!!errors.length"
                />
                <FieldError :errors="errors" />
              </Field>
            </VeeField>

            <VeeField v-slot="{ field, errors }" name="pax_quota">
              <Field :data-invalid="!!errors.length">
                <FieldLabel for="guest-pax">Kuota orang</FieldLabel>
                <Select
                  :model-value="field.value"
                  :disabled="isSubmitting"
                  @update:model-value="field.onChange"
                >
                  <SelectTrigger id="guest-pax" class="w-full" :aria-invalid="!!errors.length">
                    <SelectValue placeholder="Pilih kuota orang" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem v-for="count in PAX_OPTIONS" :key="count" :value="count">
                        {{ count }} orang
                      </SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
                <FieldDescription>Jumlah maksimal orang yang boleh dibawa tamu.</FieldDescription>
                <FieldError :errors="errors" />
              </Field>
            </VeeField>
          </FieldGroup>
        </div>

        <SheetFooter class="flex-row justify-end gap-2 border-t">
          <Button
            type="button"
            variant="outline"
            :disabled="isSubmitting"
            @click="emit('update:open', false)"
          >
            Batal
          </Button>
          <Button type="submit" :disabled="isSubmitting">
            <Spinner v-if="isSubmitting" />
            {{ isEdit ? 'Simpan perubahan' : 'Tambah tamu' }}
          </Button>
        </SheetFooter>
      </form>
    </SheetContent>
  </Sheet>
</template>
