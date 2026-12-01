<script setup lang="ts">
import EditorTabPlaceholder from './EditorTabPlaceholder.vue'

defineProps<{ disabled?: boolean }>()
</script>

<template>
  <EditorTabPlaceholder
    title="Cerita"
    description="Tulis momen perjalanan kalian, diurutkan dari tanggal."
    :disabled="disabled"
  />
</template>
