<script setup lang="ts">
import EditorTabPlaceholder from './EditorTabPlaceholder.vue'

defineProps<{ disabled?: boolean }>()
</script>

<template>
  <EditorTabPlaceholder
    title="Tema & Pengaturan"
    description="Pilih tema, warna utama, musik latar, dan atur tampilan buku ucapan."
    :disabled="disabled"
  />
</template>
