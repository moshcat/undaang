<script setup lang="ts">
import EditorTabPlaceholder from './EditorTabPlaceholder.vue'

defineProps<{ disabled?: boolean }>()
</script>

<template>
  <EditorTabPlaceholder
    title="Amplop Digital"
    description="Tambahkan rekening bank untuk amplop digital."
    :disabled="disabled"
  />
</template>
