<script setup lang="ts">
import { computed, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { toTypedSchema } from '@vee-validate/zod'
import { Field as VeeField, useFieldArray, useForm } from 'vee-validate'
import { toast } from 'vue-sonner'
import { z } from 'zod'
import {
  CreditCardIcon,
  LockIcon,
  PlusIcon,
  SparklesIcon,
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

watch(
  () => editor.invitation,
  (inv) => {
    if (!inv) return
    resetForm({
      values: {
        gift_accounts: inv.gift_accounts.map(fromInvitationGift),
      },
    })
  },
  { immediate: true },
)

watch(
  () => meta.value.dirty && !isLocked.value,
  (dirty) => {
    editor.setDirty(dirty)
  },
  { immediate: true },
)

function addAccount() {
  if (props.disabled || isLocked.value || fields.value.length >= MAX_GIFT_ACCOUNTS) return
  push(emptyGiftAccount())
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
    await editor.save({ gift_accounts: payload })
    toast.success('Daftar rekening tersimpan.')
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

    <div class="flex items-center justify-end gap-3 border-t pt-4">
      <p v-if="meta.dirty" class="text-xs text-muted-foreground">Ada perubahan belum disimpan</p>
      <Button type="submit" :disabled="disabled || isSubmitting || editor.saving">
        <Spinner v-if="isSubmitting || editor.saving" data-icon="inline-start" />
        Simpan Rekening
      </Button>
    </div>
  </form>
</template>
