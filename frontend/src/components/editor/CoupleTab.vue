<script setup lang="ts">
import EditorTabPlaceholder from './EditorTabPlaceholder.vue'

defineProps<{ disabled?: boolean }>()
</script>

<template>
  <EditorTabPlaceholder
    title="Mempelai"
    description="Lengkapi foto, nama lengkap, nama panggilan, dan orang tua kedua mempelai."
    :disabled="disabled"
  />
</template>
