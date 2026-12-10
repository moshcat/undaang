<script setup lang="ts">
import { computed, onMounted, shallowRef } from 'vue'
import { toTypedSchema } from '@vee-validate/zod'
import { Field as VeeField, useForm } from 'vee-validate'
import { toast } from 'vue-sonner'
import { z } from 'zod'
import {
  PaletteIcon,
  PencilIcon,
  PlusIcon,
  RefreshCwIcon,
  TriangleAlertIcon,
} from '@lucide/vue'
import { api, unwrap } from '@/api/client'
import { ApiError, fieldErrors, toUserMessage } from '@/api/errors'
import type { Plan, Theme, ThemeBody } from '@/api/types'
import { PLAN_LABELS } from '@/lib/labels'
import type { ThemeDesign } from '@/lib/themeFiles'
import PageHeader from '@/components/PageHeader.vue'
import ThemeDesignField from '@/components/themes/ThemeDesignField.vue'
import ThemePreview from '@/components/themes/ThemePreview.vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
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
  FieldContent,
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

const TIERS: readonly Plan[] = ['free', 'basic', 'premium']
const CODE_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/
// A literal `//` in a template attribute trips vue-tsc's slot-scope inference, so bind it.
const PREVIEW_URL_PLACEHOLDER = 'https://...'

const schema = toTypedSchema(
  z.object({
    code: z
      .string()
      .trim()
      .toLowerCase()
      .min(1, 'Kode tema wajib diisi')
      .max(50, 'Maksimal 50 karakter')
      .regex(CODE_RE, 'Gunakan huruf kecil, angka, dan tanda hubung (kebab-case)'),
    name: z
      .string()
      .trim()
      .min(1, 'Nama tema wajib diisi')
      .max(100, 'Maksimal 100 karakter'),
    tier: z.enum(['free', 'basic', 'premium']),
    preview_url: z
      .string()
      .trim()
      .refine((val) => val === '' || z.string().url().safeParse(val).success, {
        message: 'URL pratinjau tidak valid',
      }),
    primary_color: z
      .string()
      .trim()
      .regex(HEX_COLOR_RE, 'Warna harus berformat #rrggbb (contoh: #8a9a5b)'),
    font: z.string().trim().max(100, 'Maksimal 100 karakter'),
    is_active: z.boolean(),
  }),
)

const themes = shallowRef<Theme[]>([])
const loading = shallowRef(true)
const error = shallowRef<string | null>(null)

const sheetOpen = shallowRef(false)
const editingTheme = shallowRef<Theme | null>(null)
/** null: unchanged. Otherwise what to save; both parts null removes the design. */
const design = shallowRef<ThemeDesign | null>(null)

const { handleSubmit, isSubmitting, resetForm, setErrors, setFieldError, setFieldValue, values } =
  useForm({
    validationSchema: schema,
    initialValues: {
      code: '',
      name: '',
      tier: 'free' as Plan,
      preview_url: '',
      primary_color: '#8a9a5b',
      font: '',
      is_active: true,
    },
  })

const previewTheme = computed(() => ({
  code: values.code ?? '',
  name: values.name ?? '',
  defaults: {
    primary_color: HEX_COLOR_RE.test(values.primary_color ?? '')
      ? (values.primary_color as string)
      : '#8a9a5b',
    font: null,
  },
  css_url: editingTheme.value?.css_url ?? null,
  html_url: editingTheme.value?.html_url ?? null,
}))

async function loadThemes() {
  loading.value = true
  error.value = null
  try {
    const { data } = await unwrap(api.GET('/api/v1/themes'))
    themes.value = data
  } catch (err) {
    themes.value = []
    error.value = toUserMessage(err)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void loadThemes()
})

function openCreate() {
  editingTheme.value = null
  design.value = null
  resetForm({
    values: {
      code: '',
      name: '',
      tier: 'free',
      preview_url: '',
      primary_color: '#8a9a5b',
      font: '',
      is_active: true,
    },
  })
  sheetOpen.value = true
}

function openEdit(theme: Theme) {
  editingTheme.value = theme
  design.value = null
  resetForm({
    values: {
      code: theme.code,
      name: theme.name,
      tier: theme.tier,
      preview_url: theme.preview_url ?? '',
      primary_color: theme.defaults.primary_color,
      font: theme.defaults.font ?? '',
      is_active: theme.is_active,
    },
  })
  sheetOpen.value = true
}

function onColorPickerInput(event: Event) {
  const target = event.target as HTMLInputElement
  setFieldValue('primary_color', target.value.toLowerCase())
}

function normalizeServerErrors(raw: Record<string, string>): Record<string, string> {
  const mapped: Record<string, string> = {}
  for (const [path, message] of Object.entries(raw)) {
    const normalized = path
      .replace(/^defaults\.primary_color$/, 'primary_color')
      .replace(/^defaults\.font$/, 'font')
    mapped[normalized] = message
  }
  return mapped
}

const onSubmit = handleSubmit(async (form) => {
  const payload: ThemeBody = {
    code: form.code.trim().toLowerCase(),
    name: form.name.trim(),
    tier: form.tier,
    preview_url: form.preview_url.trim() || null,
    defaults: {
      primary_color: form.primary_color.trim().toLowerCase(),
      font: form.font.trim() || null,
    },
    is_active: form.is_active,
    ...design.value,
  }

  try {
    if (editingTheme.value) {
      await unwrap(
        api.PUT('/api/v1/admin/themes/{id}', {
          params: { path: { id: editingTheme.value.id } },
          body: payload,
        }),
      )
      toast.success('Tema berhasil diperbarui.')
    } else {
      await unwrap(
        api.POST('/api/v1/admin/themes', {
          body: payload,
        }),
      )
      toast.success('Tema baru berhasil ditambahkan.')
    }
    sheetOpen.value = false
    await loadThemes()
  } catch (err) {
    if (err instanceof ApiError && err.status === 409) {
      setFieldError('code', 'Kode tema sudah dipakai.')
      return
    }
    const errors = normalizeServerErrors(fieldErrors(err))
    if (Object.keys(errors).length > 0) {
      setErrors(errors)
    }
    toast.error(toUserMessage(err))
  }
})
</script>

<template>
  <div class="flex flex-col gap-6">
    <PageHeader title="Katalog Tema" description="Tambah dan ubah tema undangan aktif.">
      <template #actions>
        <Button variant="outline" size="sm" :disabled="loading" @click="loadThemes">
          <RefreshCwIcon data-icon="inline-start" aria-hidden="true" />
          Muat ulang
        </Button>
        <Button size="sm" @click="openCreate">
          <PlusIcon data-icon="inline-start" aria-hidden="true" />
          Tambah Tema
        </Button>
      </template>
    </PageHeader>

    <Card v-if="loading">
      <CardContent class="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nama</TableHead>
              <TableHead>Kode</TableHead>
              <TableHead>Paket</TableHead>
              <TableHead>Warna Utama</TableHead>
              <TableHead>Font</TableHead>
              <TableHead class="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow v-for="i in 4" :key="i">
              <TableCell><Skeleton class="h-4 w-32" /></TableCell>
              <TableCell><Skeleton class="h-4 w-28" /></TableCell>
              <TableCell><Skeleton class="h-5 w-16" /></TableCell>
              <TableCell><Skeleton class="h-4 w-24" /></TableCell>
              <TableCell><Skeleton class="h-4 w-24" /></TableCell>
              <TableCell class="text-right"><Skeleton class="ml-auto h-8 w-16" /></TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>

    <Alert v-else-if="error" variant="destructive">
      <TriangleAlertIcon aria-hidden="true" />
      <AlertTitle>Gagal memuat katalog tema</AlertTitle>
      <AlertDescription class="flex flex-col items-start gap-3">
        <p>{{ error }}</p>
        <Button variant="outline" size="sm" @click="loadThemes">Coba lagi</Button>
      </AlertDescription>
    </Alert>

    <Empty v-else-if="themes.length === 0" class="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <PaletteIcon />
        </EmptyMedia>
        <EmptyTitle>Belum ada tema aktif</EmptyTitle>
        <EmptyDescription>
          Tambahkan tema baru agar pengguna dapat memilihnya saat membuat undangan.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button @click="openCreate">
          <PlusIcon data-icon="inline-start" aria-hidden="true" />
          Tambah Tema
        </Button>
      </EmptyContent>
    </Empty>

    <Card v-else>
      <CardContent class="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nama</TableHead>
              <TableHead>Kode</TableHead>
              <TableHead>Paket</TableHead>
              <TableHead>Warna Utama</TableHead>
              <TableHead>Font</TableHead>
              <TableHead class="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow v-for="theme in themes" :key="theme.id">
              <TableCell class="font-medium">{{ theme.name }}</TableCell>
              <TableCell class="font-mono text-xs text-muted-foreground">{{ theme.code }}</TableCell>
              <TableCell>
                <Badge
                  :variant="PLAN_LABELS[theme.tier].variant"
                  :class="PLAN_LABELS[theme.tier].class"
                >
                  {{ PLAN_LABELS[theme.tier].label }}
                </Badge>
              </TableCell>
              <TableCell>
                <div class="flex items-center gap-2">
                  <span
                    class="size-4 shrink-0 rounded-sm border"
                    :style="{ backgroundColor: theme.defaults.primary_color }"
                    aria-hidden="true"
                  />
                  <span class="font-mono text-xs">{{ theme.defaults.primary_color }}</span>
                </div>
              </TableCell>
              <TableCell class="text-muted-foreground">{{ theme.defaults.font || '-' }}</TableCell>
              <TableCell class="text-right">
                <Button variant="ghost" size="sm" @click="openEdit(theme)">
                  <PencilIcon data-icon="inline-start" aria-hidden="true" />
                  Edit
                </Button>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>

    <Sheet v-model:open="sheetOpen">
      <SheetContent class="overflow-y-auto data-[side=right]:sm:max-w-md data-[side=right]:lg:max-w-4xl">
        <SheetHeader>
          <SheetTitle>{{ editingTheme ? 'Edit Tema' : 'Tambah Tema' }}</SheetTitle>
          <SheetDescription>
            {{
              editingTheme
                ? 'Ubah informasi dan pengaturan bawaan tema.'
                : 'Tambahkan tema baru ke katalog undangan.'
            }}
          </SheetDescription>
        </SheetHeader>

        <div class="grid gap-6 px-4 lg:min-h-0 lg:flex-1 lg:grid-cols-2">
        <form
          id="theme-form"
          class="flex flex-col gap-4 lg:overflow-y-auto lg:px-1" novalidate @submit="onSubmit">
          <FieldGroup>
            <VeeField v-slot="{ componentField, errors }" name="code">
              <Field :data-invalid="errors.length > 0">
                <FieldLabel for="theme-code">Kode Tema</FieldLabel>
                <Input
                  id="theme-code"
                  v-bind="componentField"
                  type="text"
                  maxlength="50"
                  placeholder="contoh: rustic-sage"
                  :aria-invalid="errors.length > 0"
                />
                <FieldDescription>Huruf kecil, angka, dan tanda hubung (maks 50).</FieldDescription>
                <FieldError v-if="errors.length > 0" :errors="errors" />
              </Field>
            </VeeField>

            <VeeField v-slot="{ componentField, errors }" name="name">
              <Field :data-invalid="errors.length > 0">
                <FieldLabel for="theme-name">Nama Tema</FieldLabel>
                <Input
                  id="theme-name"
                  v-bind="componentField"
                  type="text"
                  maxlength="100"
                  placeholder="Contoh: Rustic Sage"
                  :aria-invalid="errors.length > 0"
                />
                <FieldError v-if="errors.length > 0" :errors="errors" />
              </Field>
            </VeeField>

            <VeeField v-slot="{ field, errors }" name="tier">
              <Field :data-invalid="errors.length > 0">
                <FieldLabel for="theme-tier">Paket</FieldLabel>
                <Select :model-value="field.value" @update:model-value="field.onChange">
                  <SelectTrigger id="theme-tier" :aria-invalid="errors.length > 0">
                    <SelectValue placeholder="Pilih paket" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem v-for="t in TIERS" :key="t" :value="t">
                        {{ PLAN_LABELS[t].label }}
                      </SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
                <FieldError v-if="errors.length > 0" :errors="errors" />
              </Field>
            </VeeField>

            <ThemeDesignField
              v-model="design"
              :saved="!!(editingTheme?.css_url || editingTheme?.html_url)"
              :disabled="isSubmitting"
            />

            <VeeField v-slot="{ componentField, errors }" name="preview_url">
              <Field :data-invalid="errors.length > 0">
                <FieldLabel for="theme-preview-url">URL Pratinjau (opsional)</FieldLabel>
                <Input
                  id="theme-preview-url"
                  v-bind="componentField"
                  type="url"
                  :placeholder="PREVIEW_URL_PLACEHOLDER"
                  :aria-invalid="errors.length > 0"
                />
                <FieldError v-if="errors.length > 0" :errors="errors" />
              </Field>
            </VeeField>

            <VeeField v-slot="{ componentField, errors }" name="primary_color">
              <Field :data-invalid="errors.length > 0">
                <FieldLabel for="theme-primary-color">Warna Utama Default</FieldLabel>
                <div class="flex items-center gap-2">
                  <input
                    type="color"
                    :value="HEX_COLOR_RE.test(values.primary_color ?? '') ? values.primary_color : '#8a9a5b'"
                    aria-label="Pilih warna utama"
                    class="h-9 w-11 cursor-pointer rounded-md border bg-background p-1"
                    @input="onColorPickerInput"
                  />
                  <Input
                    id="theme-primary-color"
                    v-bind="componentField"
                    type="text"
                    maxlength="7"
                    placeholder="#8a9a5b"
                    class="font-mono"
                    :aria-invalid="errors.length > 0"
                  />
                </div>
                <FieldError v-if="errors.length > 0" :errors="errors" />
              </Field>
            </VeeField>

            <VeeField v-slot="{ componentField, errors }" name="font">
              <Field :data-invalid="errors.length > 0">
                <FieldLabel for="theme-font">Font Default (opsional)</FieldLabel>
                <Input
                  id="theme-font"
                  v-bind="componentField"
                  type="text"
                  maxlength="100"
                  placeholder="Contoh: Playfair Display"
                  :aria-invalid="errors.length > 0"
                />
                <FieldError v-if="errors.length > 0" :errors="errors" />
              </Field>
            </VeeField>

            <VeeField v-slot="{ value, handleChange }" name="is_active">
              <Field orientation="horizontal" class="items-start justify-between rounded-lg border p-3">
                <FieldContent>
                  <FieldLabel for="theme-is-active">Tema Aktif</FieldLabel>
                  <FieldDescription>
                    {{
                      value
                        ? 'Tema tampil di katalog dan dapat dipilih oleh pengguna.'
                        : 'Perhatian: GET /themes hanya mengembalikan tema aktif. Jika dimatikan, tema akan hilang dari daftar ini.'
                    }}
                  </FieldDescription>
                </FieldContent>
                <Switch
                  id="theme-is-active"
                  :model-value="value"
                  @update:model-value="handleChange"
                />
              </Field>
            </VeeField>
          </FieldGroup>
        </form>
          <ThemePreview v-if="sheetOpen" :theme="previewTheme" :design="design" />
        </div>

        <SheetFooter>
          <Button type="button" variant="outline" @click="sheetOpen = false">Batal</Button>
          <Button type="submit" form="theme-form" :disabled="isSubmitting">
            <Spinner v-if="isSubmitting" data-icon="inline-start" />
            {{ editingTheme ? 'Simpan Perubahan' : 'Tambah Tema' }}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  </div>
</template>
