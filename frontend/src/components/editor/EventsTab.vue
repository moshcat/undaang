<script setup lang="ts">
import EditorTabPlaceholder from './EditorTabPlaceholder.vue'

defineProps<{ disabled?: boolean }>()
</script>

<template>
  <EditorTabPlaceholder
    title="Acara"
    description="Atur akad, pemberkatan, dan resepsi beserta tanggal, jam, dan lokasinya."
    :disabled="disabled"
  />
</template>
