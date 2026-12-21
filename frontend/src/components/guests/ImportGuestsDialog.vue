<script setup lang="ts">
import { shallowRef, watch } from 'vue'
import { toast } from 'vue-sonner'
import {
  DownloadIcon,
  FileSpreadsheetIcon,
  TriangleAlertIcon,
  UploadIcon,
  XIcon,
} from '@lucide/vue'
import { ApiError, toUserMessage } from '@/api/errors'
import { importGuestsCsv } from '@/api/upload'
import { usePlanError } from '@/composables/usePlanError'
import { formatNumber } from '@/lib/format'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Spinner } from '@/components/ui/spinner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

const props = defineProps<{
  open: boolean
  invitationId: string
}>()

const emit = defineEmits<{
  'update:open': [open: boolean]
  imported: [imported: number]
}>()

const MAX_BYTES = 1024 * 1024
const TEMPLATE_HEADER = 'name,phone,group,pax_quota'

type CsvRowError = { row: number; path: string; message: string }

const fileInput = shallowRef<HTMLInputElement | null>(null)
const file = shallowRef<File | null>(null)
const fileError = shallowRef<string | null>(null)
const formError = shallowRef<string | null>(null)
const rowErrors = shallowRef<CsvRowError[]>([])
const submitting = shallowRef(false)

const { handlePlanError } = usePlanError()

function reset() {
  file.value = null
  fileError.value = null
  formError.value = null
  rowErrors.value = []
  submitting.value = false
}

watch(
  () => props.open,
  (open) => {
    if (open) reset()
  },
  { immediate: true },
)

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < MAX_BYTES) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / MAX_BYTES).toFixed(1)} MB`
}

function pickFile() {
  fileInput.value?.click()
}

function clearFile() {
  file.value = null
  fileError.value = null
}

function onFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  const selected = input.files?.[0] ?? null
  // Allow picking the same file again after an error.
  input.value = ''
  if (!selected) return

  file.value = null
  fileError.value = null
  formError.value = null
  rowErrors.value = []

  if (!selected.name.toLowerCase().endsWith('.csv')) {
    fileError.value = 'File harus berformat .csv.'
    return
  }
  if (selected.size > MAX_BYTES) {
    fileError.value = 'Ukuran file maksimal 1 MB.'
    return
  }
  if (selected.size === 0) {
    fileError.value = 'File CSV kosong.'
    return
  }

  file.value = selected
}

function downloadTemplate() {
  const blob = new Blob([`${TEMPLATE_HEADER}\n`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'template-tamu.csv'
  link.click()
  URL.revokeObjectURL(url)
}

function parseRowErrors(err: unknown): CsvRowError[] {
  if (!(err instanceof ApiError)) return []
  const details = err.details as { rows?: unknown } | undefined
  if (!Array.isArray(details?.rows)) return []

  return details.rows.flatMap((item) => {
    if (!item || typeof item !== 'object') return []
    const row = (item as { row?: unknown }).row
    const path = (item as { path?: unknown }).path
    const message = (item as { message?: unknown }).message
    if (typeof row !== 'number' || typeof message !== 'string') return []
    return [{ row, path: typeof path === 'string' ? path : '', message }]
  })
}

function badRequestMessage(err: ApiError) {
  const details = err.details as { expected_columns?: unknown } | undefined
  if (Array.isArray(details?.expected_columns)) {
    return 'CSV harus punya baris header dengan kolom name.'
  }
  const message = err.message.toLowerCase()
  if (message.includes('no guest rows')) return 'CSV tidak berisi baris tamu.'
  if (message.includes('.csv')) return 'File harus berformat .csv.'
  return 'File CSV tidak valid. Periksa kembali isinya.'
}

async function onSubmit() {
  const selected = file.value
  if (!selected || submitting.value) return

  submitting.value = true
  formError.value = null
  rowErrors.value = []

  try {
    const result = await importGuestsCsv(props.invitationId, selected)
    toast.success(`${formatNumber(result.imported)} tamu diimpor`)
    emit('imported', result.imported)
  } catch (err) {
    if (handlePlanError(err, props.invitationId)) return

    if (err instanceof ApiError && err.code === 'PAYLOAD_TOO_LARGE') {
      toast.error('File CSV maksimal 1 MB.')
      return
    }

    const rows = parseRowErrors(err)
    if (rows.length > 0) {
      rowErrors.value = rows
      return
    }

    if (err instanceof ApiError && err.code === 'BAD_REQUEST') {
      formError.value = badRequestMessage(err)
      return
    }

    toast.error(toUserMessage(err))
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Impor tamu dari CSV</DialogTitle>
        <DialogDescription>
          Tambahkan banyak tamu sekaligus. Seluruh file ditolak kalau ada satu baris yang salah.
        </DialogDescription>
      </DialogHeader>

      <form class="flex flex-col gap-6" novalidate @submit.prevent="onSubmit">
        <div class="flex flex-col gap-2">
          <p class="text-sm font-medium">Format CSV</p>
          <pre
            class="overflow-x-auto rounded-2xl bg-muted p-3 text-xs leading-relaxed"
          ><code>{{ TEMPLATE_HEADER }}
Raka Pratama,+62 812-3456-7890,Keluarga,2</code></pre>
          <p class="text-xs text-muted-foreground">
            Kolom <span class="font-mono">name</span> wajib. <span class="font-mono">phone</span>,
            <span class="font-mono">group</span>, dan
            <span class="font-mono">pax_quota</span> opsional. Baris 2 adalah tamu pertama.
          </p>
          <div>
            <Button type="button" variant="outline" size="sm" @click="downloadTemplate">
              <DownloadIcon data-icon="inline-start" />
              Unduh template
            </Button>
          </div>
        </div>

        <div class="flex flex-col gap-2">
          <p class="text-sm font-medium">File CSV</p>
          <input
            ref="fileInput"
            type="file"
            accept=".csv,text/csv"
            class="sr-only"
            tabindex="-1"
            @change="onFileChange"
          />

          <div v-if="file" class="flex items-center gap-3 rounded-2xl border p-3">
            <FileSpreadsheetIcon class="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-medium">{{ file.name }}</p>
              <p class="text-xs text-muted-foreground">{{ formatSize(file.size) }}</p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Hapus file"
              :disabled="submitting"
              @click="clearFile"
            >
              <XIcon />
            </Button>
          </div>
          <p v-else class="rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
            Belum ada file dipilih.
          </p>

          <div class="flex items-center gap-2">
            <Button type="button" variant="outline" :disabled="submitting" @click="pickFile">
              <UploadIcon data-icon="inline-start" />
              {{ file ? 'Ganti file' : 'Pilih file' }}
            </Button>
            <span class="text-xs text-muted-foreground">Hanya .csv, maksimal 1 MB.</span>
          </div>

          <p v-if="fileError" role="alert" class="text-sm text-destructive">
            {{ fileError }}
          </p>
        </div>

        <div v-if="rowErrors.length" class="flex flex-col gap-2">
          <p class="flex items-center gap-2 text-sm font-medium text-destructive">
            <TriangleAlertIcon class="size-4" aria-hidden="true" />
            Seluruh file ditolak. Perbaiki baris berikut lalu impor ulang.
          </p>
          <div class="overflow-x-auto rounded-2xl border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead class="w-16">Baris</TableHead>
                  <TableHead class="w-28">Kolom</TableHead>
                  <TableHead>Pesan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow v-for="(row, index) in rowErrors" :key="`${row.row}-${index}`">
                  <TableCell class="tabular-nums">{{ row.row }}</TableCell>
                  <TableCell class="font-mono text-xs">{{ row.path || '-' }}</TableCell>
                  <TableCell class="text-xs">{{ row.message }}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </div>

        <p v-else-if="formError" role="alert" class="text-sm text-destructive">
          {{ formError }}
        </p>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            :disabled="submitting"
            @click="emit('update:open', false)"
          >
            Batal
          </Button>
          <Button type="submit" :disabled="!file || submitting">
            <Spinner v-if="submitting" />
            <UploadIcon v-else data-icon="inline-start" />
            Impor tamu
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
