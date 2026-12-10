<script setup lang="ts">
import { onMounted, shallowRef } from 'vue'
import { useRoute } from 'vue-router'
import { FileQuestionIcon, HeartOffIcon, RotateCcwIcon, TriangleAlertIcon } from '@lucide/vue'
import { api, unwrap } from '@/api/client'
import { ApiError, toUserMessage } from '@/api/errors'
import type { PublicInvitation } from '@/api/types'
import InvitationRenderer from '@/components/invitation/InvitationRenderer.vue'
import { Button } from '@/components/ui/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'

const route = useRoute()

const invitation = shallowRef<PublicInvitation | null>(null)
const loading = shallowRef(true)
const errorState = shallowRef<'not_found' | 'gone' | 'other' | null>(null)
const errorMessage = shallowRef('')

async function loadInvitation() {
  const slug = typeof route.params.slug === 'string' ? route.params.slug : ''
  const rawTo = route.query.to
  const to = typeof rawTo === 'string' && rawTo.trim() !== '' ? rawTo.trim() : undefined

  loading.value = true
  errorState.value = null
  errorMessage.value = ''

  try {
    const { data } = await unwrap(
      api.GET('/api/v1/public/invitations/{slug}', {
        params: {
          path: { slug },
          query: to ? { to } : {},
        },
      }),
    )
    const parsed = data as unknown as PublicInvitation
    invitation.value = parsed
    if (parsed.og?.title) {
      document.title = parsed.og.title
    }
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      errorState.value = 'not_found'
      document.title = 'Undangan tidak ditemukan · undaang'
    } else if (err instanceof ApiError && err.status === 410) {
      errorState.value = 'gone'
      document.title = 'Undangan tidak aktif · undaang'
    } else {
      errorState.value = 'other'
      errorMessage.value = toUserMessage(err)
      document.title = 'Gagal memuat undangan · undaang'
    }
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void loadInvitation()
})
</script>

<template>
  <div v-if="loading" class="mx-auto flex min-h-svh max-w-md flex-col justify-center gap-4 p-6">
    <Skeleton class="mx-auto h-4 w-32" />
    <Skeleton class="mx-auto h-10 w-64" />
    <Skeleton class="mx-auto h-5 w-40" />
    <Skeleton class="mx-auto mt-4 h-12 w-48 rounded-lg" />
  </div>

  <div
    v-else-if="errorState === 'not_found'"
    class="mx-auto flex min-h-svh max-w-md items-center justify-center p-6"
  >
    <Empty class="w-full border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <FileQuestionIcon />
        </EmptyMedia>
        <EmptyTitle>Undangan tidak ditemukan</EmptyTitle>
        <EmptyDescription>
          Tautan undangan mungkin salah atau undangan belum diterbitkan.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  </div>

  <div
    v-else-if="errorState === 'gone'"
    class="mx-auto flex min-h-svh max-w-md items-center justify-center p-6"
  >
    <Empty class="w-full border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <HeartOffIcon />
        </EmptyMedia>
        <EmptyTitle>Undangan ini sudah tidak aktif</EmptyTitle>
        <EmptyDescription>Masa aktif undangan ini telah berakhir.</EmptyDescription>
      </EmptyHeader>
    </Empty>
  </div>

  <div
    v-else-if="errorState === 'other'"
    class="mx-auto flex min-h-svh max-w-md items-center justify-center p-6"
  >
    <Empty class="w-full border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <TriangleAlertIcon />
        </EmptyMedia>
        <EmptyTitle>Gagal memuat undangan</EmptyTitle>
        <EmptyDescription>{{ errorMessage }}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button variant="outline" @click="loadInvitation">
          <RotateCcwIcon data-icon="inline-start" aria-hidden="true" />
          Coba lagi
        </Button>
      </EmptyContent>
    </Empty>
  </div>

  <InvitationRenderer v-else-if="invitation" :invitation="invitation" />
</template>
