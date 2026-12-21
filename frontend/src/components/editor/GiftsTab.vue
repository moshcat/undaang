<script setup lang="ts">
import { computed, shallowRef, useTemplateRef, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { toTypedSchema } from '@vee-validate/zod'
import { Field as VeeField, useFieldArray, useForm } from 'vee-validate'
import { toast } from 'vue-sonner'
import { z } from 'zod'
import {
  CreditCardIcon,
  LockIcon,
  PlusIcon,
  QrCodeIcon,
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
import { Button } from '@/components/ui/button'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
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

const props = defineProps<{ disabled?: boolean }>()

const MAX_GIFT_ACCOUNTS = 5
const MAX_BANK_LENGTH = 50
const MAX_ACCOUNT_NAME_LENGTH = 100
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_QRIS_BYTES = 5 * 1024 * 1024
const ACCOUNT_NO_RE = /^[0-9 -]{4,40}$/

type GiftAccountFormItem = {
  bank: string
  account_no: string
  account_name: string
}

function fromInvitationGift(
  account: Invitation['gift_accounts'][number],
): GiftAccountFormItem {
  return {
    bank: account.bank,
    account_no: account.account_no,
    account_name: account.account_name,
  }
}

function emptyGiftAccount(): GiftAccountFormItem {
  return {
    bank: '',
    account_no: '',
    account_name: '',
  }
}

const giftAccountSchema = z.object({
  bank: z
    .string()
    .trim()
    .min(1, 'Nama bank wajib diisi')
    .max(MAX_BANK_LENGTH, `Maksimal ${MAX_BANK_LENGTH} karakter`),
  account_no: z
    .string()
    .trim()
    .regex(ACCOUNT_NO_RE, 'Nomor rekening harus 4–40 karakter (angka, spasi, atau -)'),
  account_name: z
    .string()
    .trim()
    .min(1, 'Nama pemilik rekening wajib diisi')
    .max(MAX_ACCOUNT_NAME_LENGTH, `Maksimal ${MAX_ACCOUNT_NAME_LENGTH} karakter`),
})

const schema = toTypedSchema(
  z.object({
    gift_accounts: z
      .array(giftAccountSchema)
      .max(MAX_GIFT_ACCOUNTS, `Maksimal ${MAX_GIFT_ACCOUNTS} rekening`),
  }),
)

const editor = useEditorStore()
const { handlePlanError } = usePlanError()

const isLocked = computed(() => !editor.invitation?.limits.gift_accounts)

const { handleSubmit, isSubmitting, meta, resetForm, setErrors } = useForm<{
  gift_accounts: GiftAccountFormItem[]
}>({
  validationSchema: schema,
  initialValues: { gift_accounts: [] },
})

const { fields, push, remove } = useFieldArray<GiftAccountFormItem>('gift_accounts')

const qrisUrl = shallowRef<string | null>(null)
const qrisError = shallowRef<string | null>(null)
const uploadingQris = shallowRef(false)
const qrisInputRef = useTemplateRef<HTMLInputElement>('qrisInput')

const isDirty = computed(
  () => meta.value.dirty || qrisUrl.value !== (editor.invitation?.gift_qris_url ?? null),
)

watch(
  () => editor.invitation,
  (inv) => {
    if (!inv) return
    qrisUrl.value = inv.gift_qris_url
    qrisError.value = null
    resetForm({
      values: {
        gift_accounts: inv.gift_accounts.map(fromInvitationGift),
      },
    })
  },
  { immediate: true },
)

watch(
  () => isDirty.value && !isLocked.value,
  (dirty) => {
    editor.setDirty(dirty)
  },
  { immediate: true },
)

function addAccount() {
  if (props.disabled || isLocked.value || fields.value.length >= MAX_GIFT_ACCOUNTS) return
  push(emptyGiftAccount())
}

async function onQrisSelected(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  const inv = editor.invitation
  if (!file || !inv) return

  qrisError.value = null
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    qrisError.value = 'Format gambar harus JPG, PNG, atau WebP.'
    return
  }
  if (file.size > MAX_QRIS_BYTES) {
    qrisError.value = 'Ukuran gambar maksimal 5 MB.'
    return
  }

  uploadingQris.value = true
  try {
    qrisUrl.value = await uploadFile(inv.id, 'qris', file)
    toast.success('QRIS diunggah. Klik Simpan untuk menerapkan.')
  } catch (err) {
    if (!handlePlanError(err, inv.id)) toast.error(toUserMessage(err))
  } finally {
    uploadingQris.value = false
  }
}

const onSubmit = handleSubmit(async (form) => {
  if (props.disabled || isLocked.value) return
  const payload: NonNullable<UpdateInvitationBody['gift_accounts']> = form.gift_accounts.map(
    (item) => ({
      bank: item.bank.trim(),
      account_no: item.account_no.trim(),
      account_name: item.account_name.trim(),
    }),
  )

  try {
    await editor.save({ gift_accounts: payload, gift_qris_url: qrisUrl.value })
    toast.success('Amplop digital tersimpan.')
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
  <Card v-if="isLocked">
    <CardHeader>
      <div class="flex items-center gap-2">
        <LockIcon class="size-4 text-muted-foreground" aria-hidden="true" />
        <CardTitle class="text-base">Amplop Digital Tersedia di Paket Basic</CardTitle>
      </div>
      <CardDescription>
        Tampilkan nomor rekening bank atau dompet digital agar tamu dapat mengirimkan tanda kasih
        secara langsung.
      </CardDescription>
    </CardHeader>
    <CardFooter>
      <Button v-if="editor.invitation" as-child>
        <RouterLink :to="{ name: 'invitation-upgrade', params: { id: editor.invitation.id } }">
          <SparklesIcon data-icon="inline-start" />
          Upgrade Paket
        </RouterLink>
      </Button>
    </CardFooter>
  </Card>

  <form v-else class="flex flex-col gap-6" novalidate @submit="onSubmit">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="text-base font-semibold">Amplop Digital</h2>
        <p class="text-sm text-muted-foreground">
          {{ fields.length }} / {{ MAX_GIFT_ACCOUNTS }} rekening ditambahkan.
        </p>
      </div>

      <Button
        type="button"
        variant="outline"
        size="sm"
        :disabled="disabled || fields.length >= MAX_GIFT_ACCOUNTS"
        @click="addAccount"
      >
        <PlusIcon data-icon="inline-start" />
        Tambah Rekening
      </Button>
    </div>

    <Empty v-if="fields.length === 0" class="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <CreditCardIcon />
        </EmptyMedia>
        <EmptyTitle>Belum ada rekening</EmptyTitle>
        <EmptyDescription>
          Tambahkan rekening bank atau e-wallet untuk fitur amplop digital di undangan.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button type="button" variant="outline" :disabled="disabled" @click="addAccount">
          <PlusIcon data-icon="inline-start" />
          Tambah Rekening Pertama
        </Button>
      </EmptyContent>
    </Empty>

    <div v-else class="flex flex-col gap-4">
      <Card v-for="(field, index) in fields" :key="field.key">
        <CardHeader>
          <CardTitle class="text-base">Rekening {{ index + 1 }}</CardTitle>
          <CardAction>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              :disabled="disabled"
              :aria-label="`Hapus rekening ${index + 1}`"
              @click="remove(index)"
            >
              <Trash2Icon class="text-destructive" />
            </Button>
          </CardAction>
        </CardHeader>

        <CardContent>
          <FieldGroup>
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <VeeField v-slot="{ componentField, errors }" :name="`gift_accounts.${index}.bank`">
                <Field :data-invalid="errors.length > 0">
                  <FieldLabel :for="`gift-${index}-bank`">Bank / E-Wallet</FieldLabel>
                  <Input
                    :id="`gift-${index}-bank`"
                    v-bind="componentField"
                    type="text"
                    :maxlength="MAX_BANK_LENGTH"
                    placeholder="Contoh: BCA, Mandiri, GoPay"
                    :disabled="disabled"
                    :aria-invalid="errors.length > 0"
                  />
                  <FieldError v-if="errors.length > 0" :errors="errors" />
                </Field>
              </VeeField>

              <VeeField
                v-slot="{ componentField, errors }"
                :name="`gift_accounts.${index}.account_no`"
              >
                <Field :data-invalid="errors.length > 0">
                  <FieldLabel :for="`gift-${index}-account-no`">Nomor Rekening</FieldLabel>
                  <Input
                    :id="`gift-${index}-account-no`"
                    v-bind="componentField"
                    type="text"
                    maxlength="40"
                    placeholder="Contoh: 1234567890"
                    :disabled="disabled"
                    :aria-invalid="errors.length > 0"
                  />
                  <FieldError v-if="errors.length > 0" :errors="errors" />
                </Field>
              </VeeField>
            </div>

            <VeeField
              v-slot="{ componentField, errors }"
              :name="`gift_accounts.${index}.account_name`"
            >
              <Field :data-invalid="errors.length > 0">
                <FieldLabel :for="`gift-${index}-account-name`">Atas Nama</FieldLabel>
                <Input
                  :id="`gift-${index}-account-name`"
                  v-bind="componentField"
                  type="text"
                  :maxlength="MAX_ACCOUNT_NAME_LENGTH"
                  placeholder="Nama pemilik rekening"
                  :disabled="disabled"
                  :aria-invalid="errors.length > 0"
                />
                <FieldError v-if="errors.length > 0" :errors="errors" />
              </Field>
            </VeeField>
          </FieldGroup>
        </CardContent>
      </Card>
    </div>

    <Card>
      <CardHeader>
        <CardTitle class="text-base">QRIS</CardTitle>
        <CardDescription>Tamu dapat memindai kode ini dari halaman undangan.</CardDescription>
      </CardHeader>
      <CardContent>
        <Field :data-invalid="!!qrisError">
          <input
            id="gift-qris"
            ref="qrisInput"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            class="sr-only"
            aria-label="Unggah gambar QRIS"
            tabindex="-1"
            :disabled="disabled || uploadingQris"
            @change="onQrisSelected"
          />
          <img
            v-if="qrisUrl"
            :src="mediaSrc(qrisUrl)"
            alt="Kode QRIS tersimpan"
            class="max-w-48 rounded-xl border object-contain"
          />
          <div class="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              :disabled="disabled || uploadingQris"
              @click="qrisInputRef?.click()"
            >
              <Spinner v-if="uploadingQris" data-icon="inline-start" />
              <UploadIcon v-else-if="qrisUrl" data-icon="inline-start" />
              <QrCodeIcon v-else data-icon="inline-start" />
              {{ qrisUrl ? 'Ganti QRIS' : 'Unggah QRIS' }}
            </Button>
            <Button
              v-if="qrisUrl"
              type="button"
              variant="ghost"
              size="sm"
              :disabled="disabled || uploadingQris"
              @click="qrisUrl = null"
            >
              <Trash2Icon data-icon="inline-start" />
              Hapus QRIS
            </Button>
          </div>
          <FieldDescription>Format JPG, PNG, atau WebP, maksimal 5 MB.</FieldDescription>
          <FieldError v-if="qrisError" :errors="[qrisError]" />
        </Field>
      </CardContent>
    </Card>

    <div class="flex items-center justify-end gap-3 border-t pt-4">
      <p v-if="isDirty" class="text-xs text-muted-foreground">Ada perubahan belum disimpan</p>
      <Button type="submit" :disabled="disabled || isSubmitting || uploadingQris || editor.saving">
        <Spinner v-if="isSubmitting || editor.saving" data-icon="inline-start" />
        Simpan Amplop Digital
      </Button>
    </div>
  </form>
</template>
