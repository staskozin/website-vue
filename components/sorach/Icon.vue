<script setup lang="ts">
defineProps<{
  name: 'system' | 'light' | 'dark' | 'check' | 'close' | 'heart' | 'info' | 'link' | 'share'
    | 'previous' | 'next'
}>()
</script>

<template>
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor"
    stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <template v-if="name === 'system'">
      <rect x="3" y="4" width="18" height="13" rx="2" />
      <path d="M8 21h8m-4-4v4" />
    </template>
    <template v-else-if="name === 'light'">
      <circle cx="12" cy="12" r="4.4" />
      <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
    </template>
    <path v-else-if="name === 'dark'" d="M21 13a9 9 0 1 1-10-10 7.1 7.1 0 0 0 10 10Z" />
    <path v-else-if="name === 'check'" d="m5 12 4 4L19 6" />
    <path v-else-if="name === 'previous'" d="m6 15 6-6 6 6" />
    <path v-else-if="name === 'next'" d="m6 9 6 6 6-6" />
    <path v-else-if="name === 'close'" d="m6 6 12 12M18 6 6 18" />
    <path v-else-if="name === 'heart'" d="M20.9 5.8a4.6 4.6 0 0 0-6.5 0L12 8.2 9.6 5.8a4.6 4.6 0 1 0-6.5 6.5L12 21l8.9-8.7a4.6 4.6 0 0 0 0-6.5Z" />
    <template v-else-if="name === 'info'">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5m0-8h.01" />
    </template>
    <path v-else-if="name === 'link'" d="m10 13 4-4m-6 6-1 1a3.54 3.54 0 0 1-5-5l4-4a3.54 3.54 0 0 1 5 0m2 2 1-1a3.54 3.54 0 1 1 5 5l-4 4a3.54 3.54 0 0 1-5 0" transform="translate(1.5 0)" />
    <path v-else d="M12 15V3m-4 4 4-4 4 4M6 11H5v9h14v-9h-1" />
  </svg>
</template>
