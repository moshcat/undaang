<script setup lang="ts">
import { computed, onMounted, shallowRef } from 'vue'
import { SmartphoneIcon } from '@lucide/vue'
import { api, unwrap } from '@/api/client'
import type { Theme } from '@/api/types'
import { useEditorStore } from '@/stores/editor'
import InvitationRenderer from '@/components/invitation/InvitationRenderer.vue'
import { toPreview } from '@/components/invitation/toPreview'
import { Skeleton } from '@/components/ui/skeleton'

const { compact = false } = defineProps<{ compact?: boolean }>()

const editor = useEditorStore()
const themes = shallowRef<Theme[]>([])

async function loadThemes() {
  try {
    const { data } = await unwrap(api.GET('/api/v1/themes'))
    themes.value = data
  } catch {
    // The renderer falls back to the invitation's own colour and the default theme.
  }
}

onMounted(() => {
  void loadThemes()
})

const themeId = computed(() => editor.themePreview?.themeId ?? editor.invitation?.theme_id)
const theme = computed(() => themes.value.find((item) => item.id === themeId.value))

const preview = computed(() => {
  if (!editor.invitation) return null
  const saved = toPreview(editor.invitation, theme.value)
  if (!editor.themePreview) return saved
  return {
    ...saved,
    settings: { ...saved.settings, primary_color: editor.themePreview.primaryColor },
  }
})
</script>

<template>
  <div class="mx-auto flex w-full max-w-[390px] flex-col gap-2">
    <div class="flex items-center justify-between px-1 text-xs text-muted-foreground">
      <span class="inline-flex items-center gap-1.5 font-medium">
        <SmartphoneIcon class="size-3.5" aria-hidden="true" />
        Pratinjau
      </span>
      <span>{{ editor.themePreview ? 'Belum disimpan' : 'Data tersimpan' }}</span>
    </div>

    <div
      class="rounded-[2.5rem] border-8 border-foreground/90 bg-foreground/90 p-1.5 shadow-2xl"
    >
      <div
        class="relative overflow-y-auto overscroll-contain rounded-[1.9rem] bg-background"
        :class="
          compact
            ? 'h-[68dvh] min-h-[380px]'
            : 'h-[calc(100dvh-9rem)] max-h-[780px] min-h-[480px]'
        "
      >
        <Skeleton v-if="!preview" class="m-4 h-64 rounded-2xl" />
        <InvitationRenderer v-else :invitation="preview" preview />
      </div>
    </div>

    <p class="text-center text-xs text-muted-foreground">
      Simpan tab untuk memperbarui pratinjau.
    </p>
  </div>
</template>
