<template>
  <PageHeader title="Правовая информация" />
  <PageDocument>
    <ul>
      <li>
        <NuxtLink to="/legal/personal-data">Политика обработки персональных данных</NuxtLink>
      </li>
      <li>
        <NuxtLink to="/legal/consent">Согласие на обработку персональных данных</NuxtLink>
      </li>
      <li>
        <NuxtLink to="/legal/font-license">Лицензия шрифта IBM Plex Sans</NuxtLink>
      </li>
    </ul>
  </PageDocument>
</template>

<script setup lang="ts">
useHead({
  title: 'Правовая информация',
})
</script>
