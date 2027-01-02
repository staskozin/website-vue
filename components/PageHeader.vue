<template>
  <header class="header">
    <div
      v-if="route.path === '/'"
      class="name"
    >
      <NuxtImg
        class="photo"
        src="/img/stas.png"
        alt="Фото Стасяна"
        width="80"
        height="80"
      />
      <span>Станислав Козин</span>
    </div>
    <NuxtLink
      v-else
      class="name"
      to="/"
    >
      <NuxtImg
        class="photo"
        src="/img/stas.png"
        alt="Фото Стасяна"
        width="80"
        height="80"
      />
      <span>Станислав Козин</span>
    </NuxtLink>

    <h1 class="title" v-html="props.title"></h1>

    <p v-if="props.subtitle" class="subtitle" v-html="props.subtitle"></p>

    <SiteLinks v-else :items="CONTACT_LINKS" />
  </header>
</template>

<script setup lang="ts">
import { CONTACT_LINKS } from '../shared/site-links'

const route = useRoute()
const props = defineProps<{
  title: string
  subtitle?: string
}>()
</script>

<style scoped>
.header {
  margin-bottom: 1.5em;
}

.name {
  display: flex;
  align-items: center;
  gap: calc(1em / 3);
}

.photo {
  width: 2rem;
  height: 2rem;
}

.title {
  font-size: 2rem;
  margin: 0.3125em 0 0.5625em;
  font-weight: normal;
}

.subtitle {
  margin: 0;
}

@media screen and (min-width: 41.6875em) {
  .header {
    margin-bottom: 1.666666em;
  }

  .photo {
    width: 2.5rem;
    height: 2.5rem;
  }

  .title {
    font-size: 3rem;
    margin: calc(1em / 6) 0 0.5em;
  }
}
</style>
