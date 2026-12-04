<template>
  <div class="main-container">
    <slot />
    <PageFooter />
    <AnalyticsConsent />
  </div>
</template>

<script setup lang="ts">
import '~/assets/globals.css'
import AnalyticsConsent from '../components/AnalyticsConsent.vue'

useHead({
  link: [
    {
      rel: 'icon',
      href: import.meta.dev ? '/favicon.ico?dev' : '/favicon.ico',
      sizes: '32x32'
    },
    {
      rel: 'icon',
      href: import.meta.dev ? '/icon.png?dev' : '/icon.png',
      sizes: '192x192'
    },
    {
      rel: 'apple-touch-icon',
      href: '/apple-touch-icon.png'
    }
  ]
})
</script>
