<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef, watch } from 'vue'
import { RouterLink, onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
import { toast } from 'vue-sonner'
import {
  ArrowLeftIcon,
  BanIcon,
  CheckIcon,
  ExternalLinkIcon,
  EyeIcon,
  GlobeIcon,
  LockIcon,
  TriangleAlertIcon,
  Undo2Icon,
} from '@lucide/vue'
import { ApiError, toUserMessage } from '@/api/errors'
import { usePlanError } from '@/composables/usePlanError'
import { invitationTitle } from '@/lib/invitation'
import { INVITATION_STATUS_LABELS, PLAN_LABELS } from '@/lib/labels'
import { useEditorStore } from '@/stores/editor'
import CoupleTab from '@/components/editor/CoupleTab.vue'
import EditorPreviewPlaceholder from '@/components/editor/EditorPreviewPlaceholder.vue'
import EventsTab from '@/components/editor/EventsTab.vue'
import GalleryTab from '@/components/editor/GalleryTab.vue'
import GiftsTab from '@/components/editor/GiftsTab.vue'
import StoriesTab from '@/components/editor/StoriesTab.vue'
import ThemeTab from '@/components/editor/ThemeTab.vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

/** Keys the backend puts in `details.missing` when publishing, in human terms. */
const MISSING_FIELD_LABELS: Record<string, string> = {
  'couple.groom.name': 'Nama mempelai pria',
  'couple.bride.name': 'Nama mempelai wanita',
  events: 'Minimal satu acara',
  theme_id: 'Tema undangan',
}

function missingFields(details: unknown): string[] {
  if (typeof details !== 'object' || details === null || !('missing' in details)) return []
  const { missing } = details
  if (!Array.isArray(missing)) return []
  return missing
    .filter((item): item is string => typeof item === 'string')
    .map((item) => MISSING_FIELD_LABELS[item] ?? item)
}

const route = useRoute()
const editor = useEditorStore()
const { handlePlanError } = usePlanError()

const id = computed(() => (typeof route.params.id === 'string' ? route.params.id : ''))
const activeTab = shallowRef('theme')
const previewOpen = shallowRef(false)
const publishMissing = shallowRef<string[]>([])

const router = useRouter()
const unsavedOpen = shallowRef(false)
const unsavedMessage = shallowRef('')
let pendingAction: (() => void) | null = null
let allowLeave = false

const UNSAVED_TAB = 'Kalau kamu pindah tab sekarang, perubahan yang belum disimpan akan hilang.'
const UNSAVED_PAGE =
  'Kalau kamu meninggalkan halaman ini sekarang, perubahan yang belum disimpan akan hilang.'

function askBeforeDiscard(message: string, action: () => void) {
  unsavedMessage.value = message
  pendingAction = action
  unsavedOpen.value = true
}

function keepEditing() {
  pendingAction = null
  unsavedOpen.value = false
}

function discardChanges() {
  const action = pendingAction
  pendingAction = null
  unsavedOpen.value = false
  action?.()
}

function selectTab(value: string | number) {
  const next = String(value)
  if (next === activeTab.value) return
  if (!editor.dirty) {
    activeTab.value = next
    return
  }
  askBeforeDiscard(UNSAVED_TAB, () => {
    activeTab.value = next
  })
}

function handleBeforeUnload(event: BeforeUnloadEvent) {
  if (!editor.dirty) return
  event.preventDefault()
  event.returnValue = ''
}

onMounted(() => window.addEventListener('beforeunload', handleBeforeUnload))
onBeforeUnmount(() => window.removeEventListener('beforeunload', handleBeforeUnload))
onBeforeRouteLeave((to) => {
  if (!editor.dirty || allowLeave) return true
  askBeforeDiscard(UNSAVED_PAGE, () => {
    allowLeave = true
    void router.push(to.fullPath).finally(() => {
      allowLeave = false
    })
  })
  return false
})

watch(
  id,
  (value) => {
    if (value) void editor.load(value)
  },
  { immediate: true },
)

const title = computed(() =>
  editor.invitation ? invitationTitle(editor.invitation) : 'Edit Undangan',
)
const statusLabel = computed(() =>
  editor.invitation ? INVITATION_STATUS_LABELS[editor.invitation.status] : null,
)
const planLabel = computed(() => (editor.invitation ? PLAN_LABELS[editor.invitation.plan] : null))
const isPublished = computed(() => editor.invitation?.status === 'published')
const publicUrl = computed(() =>
  editor.invitation ? `${window.location.origin}/u/${editor.invitation.slug}` : '',
)
const giftsLocked = computed(() =>
  editor.invitation ? !editor.invitation.limits.gift_accounts : false,
)

const loadErrorCode = computed(() => (editor.error instanceof ApiError ? editor.error.code : null))
const loadErrorTitle = computed(() => {
  if (loadErrorCode.value === 'NOT_FOUND') return 'Undangan tidak ditemukan'
  if (loadErrorCode.value === 'FORBIDDEN') return 'Kamu tidak punya akses'
  return 'Gagal memuat undangan'
})
const canRetryLoad = computed(
  () => loadErrorCode.value !== 'NOT_FOUND' && loadErrorCode.value !== 'FORBIDDEN',
)

async function togglePublish() {
  if (!editor.invitation || editor.readOnly) return

  const next = !isPublished.value
  publishMissing.value = []

  try {
    await editor.publish(next)
    toast.success(next ? 'Undangan berhasil diterbitkan' : 'Undangan ditarik ke draft')
  } catch (err) {
    if (err instanceof ApiError && err.code === 'UNPROCESSABLE') {
      const missing = missingFields(err.details)
      publishMissing.value = missing.length ? missing : ['Data wajib undangan belum lengkap.']
      return
    }
    if (handlePlanError(err)) return
    toast.error(toUserMessage(err))
  }
}
</script>

<template>
  <div v-if="editor.loading" class="flex flex-col gap-6" aria-busy="true">
    <p class="sr-only" role="status">Memuat undangan</p>
    <div class="flex flex-col gap-3">
      <Skeleton class="h-4 w-48" />
      <Skeleton class="h-8 w-64" />
      <Skeleton class="h-4 w-40" />
    </div>
    <div class="grid gap-6 lg:grid-cols-[11fr_9fr]">
      <Skeleton class="h-96 rounded-4xl" />
      <Skeleton class="hidden h-[540px] rounded-4xl lg:block" />
    </div>
  </div>

  <Alert v-else-if="editor.error" variant="destructive">
    <TriangleAlertIcon aria-hidden="true" />
    <AlertTitle>{{ loadErrorTitle }}</AlertTitle>
    <AlertDescription class="flex flex-col items-start gap-3">
      <p>{{ toUserMessage(editor.error) }}</p>
      <div class="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" as-child>
          <RouterLink :to="{ name: 'invitations' }">
            <ArrowLeftIcon data-icon="inline-start" />
            Kembali ke daftar
          </RouterLink>
        </Button>
        <Button v-if="canRetryLoad" size="sm" @click="editor.load(id)">Coba lagi</Button>
      </div>
    </AlertDescription>
  </Alert>

  <div v-else-if="editor.invitation" class="flex flex-col gap-6">
    <div class="flex flex-col gap-4">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink as-child>
              <RouterLink :to="{ name: 'invitations' }">Undangan Saya</RouterLink>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{{ title }}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 class="text-2xl font-semibold tracking-tight">{{ title }}</h1>
          <Badge v-if="statusLabel" :variant="statusLabel.variant" :class="statusLabel.class">
            {{ statusLabel.label }}
          </Badge>
          <Badge v-if="planLabel" :variant="planLabel.variant" :class="planLabel.class">
            {{ planLabel.label }}
          </Badge>
          <span
            class="flex items-center gap-1.5 text-sm text-muted-foreground"
            role="status"
            aria-live="polite"
          >
            <Spinner v-if="editor.saving" class="size-3.5" />
            <CheckIcon v-else class="size-3.5" aria-hidden="true" />
            {{ editor.saving ? 'Menyimpan…' : 'Tersimpan' }}
          </span>
        </div>

        <div class="flex flex-wrap gap-2">
          <Button v-if="isPublished" variant="outline" as-child>
            <a :href="publicUrl" target="_blank" rel="noopener">
              <ExternalLinkIcon data-icon="inline-start" />
              Lihat undangan
            </a>
          </Button>
          <Button variant="outline" class="lg:hidden" @click="previewOpen = true">
            <EyeIcon data-icon="inline-start" />
            Pratinjau
          </Button>
          <Button :disabled="editor.publishing || editor.readOnly" @click="togglePublish">
            <Spinner v-if="editor.publishing" />
            <Undo2Icon v-else-if="isPublished" data-icon="inline-start" />
            <GlobeIcon v-else data-icon="inline-start" />
            {{ isPublished ? 'Tarik ke Draft' : 'Terbitkan' }}
          </Button>
        </div>
      </div>
    </div>

    <Alert v-if="editor.readOnly" variant="destructive">
      <BanIcon aria-hidden="true" />
      <AlertTitle>Ditangguhkan admin</AlertTitle>
      <AlertDescription>
        Undangan ini sedang ditangguhkan, jadi semua isian dikunci dan tidak bisa diterbitkan.
        Hubungi admin kalau menurutmu ini keliru.
      </AlertDescription>
    </Alert>

    <Alert v-if="publishMissing.length" variant="destructive">
      <TriangleAlertIcon aria-hidden="true" />
      <AlertTitle>Belum bisa diterbitkan</AlertTitle>
      <AlertDescription>
        <p>Lengkapi data berikut dulu:</p>
        <ul class="mt-1 list-disc pl-5">
          <li v-for="item in publishMissing" :key="item">{{ item }}</li>
        </ul>
      </AlertDescription>
    </Alert>

    <div class="grid gap-6 lg:grid-cols-[11fr_9fr]">
      <section class="min-w-0">
        <Tabs :model-value="activeTab" @update:model-value="selectTab">
          <div class="max-w-full overflow-x-auto pb-1">
            <TabsList aria-label="Bagian undangan">
              <TabsTrigger value="theme">Tema &amp; Pengaturan</TabsTrigger>
              <TabsTrigger value="couple">Mempelai</TabsTrigger>
              <TabsTrigger value="events">Acara</TabsTrigger>
              <TabsTrigger value="gallery">Galeri</TabsTrigger>
              <TabsTrigger value="stories">Cerita</TabsTrigger>
              <TooltipProvider v-if="giftsLocked">
                <Tooltip>
                  <TooltipTrigger as-child>
                    <TabsTrigger value="gifts">
                      Amplop Digital
                      <LockIcon
                        class="size-3.5 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <span class="sr-only"> (butuh paket Basic atau Premium) </span>
                    </TabsTrigger>
                  </TooltipTrigger>
                  <TooltipContent>Tersedia di paket Basic</TooltipContent>
                </Tooltip>
              </TooltipProvider>
              <TabsTrigger v-else value="gifts">Amplop Digital</TabsTrigger>
            </TabsList>
          </div>

          <fieldset :disabled="editor.readOnly" class="m-0 min-w-0 border-0 p-0">
            <TabsContent value="theme" class="mt-4">
              <ThemeTab :disabled="editor.readOnly" />
            </TabsContent>
            <TabsContent value="couple" class="mt-4">
              <CoupleTab :disabled="editor.readOnly" />
            </TabsContent>
            <TabsContent value="events" class="mt-4">
              <EventsTab :disabled="editor.readOnly" />
            </TabsContent>
            <TabsContent value="gallery" class="mt-4">
              <GalleryTab :disabled="editor.readOnly" />
            </TabsContent>
            <TabsContent value="stories" class="mt-4">
              <StoriesTab :disabled="editor.readOnly" />
            </TabsContent>
            <TabsContent value="gifts" class="mt-4">
              <GiftsTab :disabled="editor.readOnly" />
            </TabsContent>
          </fieldset>
        </Tabs>
      </section>

      <aside class="hidden lg:block">
        <div class="sticky top-6">
          <EditorPreviewPlaceholder />
        </div>
      </aside>
    </div>
  </div>

  <AlertDialog
    :open="unsavedOpen"
    @update:open="
      (open) => {
        if (!open) keepEditing()
      }
    "
  >
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Perubahan belum disimpan</AlertDialogTitle>
        <AlertDialogDescription>{{ unsavedMessage }}</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <Button variant="outline" @click="keepEditing">Batal</Button>
        <Button variant="destructive" @click="discardChanges">Tinggalkan</Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>

  <Sheet v-model:open="previewOpen">
    <SheetContent side="bottom" class="max-h-[85dvh] overflow-y-auto">
      <SheetHeader>
        <SheetTitle>Pratinjau undangan</SheetTitle>
        <SheetDescription>Tampilan undangan di layar ponsel.</SheetDescription>
      </SheetHeader>
      <div class="px-4 pb-6">
        <EditorPreviewPlaceholder />
      </div>
    </SheetContent>
  </Sheet>
</template>
