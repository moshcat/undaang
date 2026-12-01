<script setup lang="ts">
import EditorTabPlaceholder from './EditorTabPlaceholder.vue'

defineProps<{ disabled?: boolean }>()
</script>

<template>
  <EditorTabPlaceholder
    title="Galeri"
    description="Unggah foto, beri keterangan, dan atur urutannya."
    :disabled="disabled"
  />
</template>
