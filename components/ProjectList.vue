<template>
  <MasonryWall
    :items="items"
    :column-width="296"
    :gap="30"
    :min-columns="1"
    :max-columns="3"
  >
    <template #default="{ item }">
      <NuxtLink
        v-if="item.thumbnail === 'sorach'"
        v-slot="{ href, navigate }"
        :to="item.href"
        custom
      >
        <ProjectItem
          :text="item.text"
          :href="href ?? undefined"
          @click="navigate"
          @pointerenter="sorachEyesClosed = $event.pointerType !== 'touch'"
          @pointerleave="sorachEyesClosed = false"
        >
          <SorachLogo class="sorach-thumbnail" :eyes-closed="sorachEyesClosed" aria-hidden="true" />
        </ProjectItem>
      </NuxtLink>
      <ProjectItem
        v-else
        :text="item.text"
        :href="item.href"
      >
        <ImageScrollable
          :src="item.src"
          :width="item.width"
          :height="item.height"
          :number-of-images="item.numberOfImages"
          :per-row="item.perRow"
          :perspective="item.perspective"
          :rounded="item.rounded"
        />
      </ProjectItem>
    </template>
  </MasonryWall>
</template>

<script setup lang="ts">
import { MasonryWall } from '@yeger/vue-masonry-wall'
import SorachLogo from './sorach/Logo.vue'

type Item = {
  href?: string
  text: string
} & ({ thumbnail: 'sorach' } | {
  thumbnail?: never
  src: string
  width: number
  height: number
  numberOfImages: number
  perRow?: number
  perspective?: boolean
  rounded?: boolean
})

const sorachEyesClosed = ref(false)

const items: Item[] = [
  {
    href: '/sorach',
    text: 'Коллекция нейровидосов с\xa0Двача',
    thumbnail: 'sorach'
  },
  {
    href: 'https://github.com/staskozin/photogen',
    text: 'Генератор инфографики для\xa0маркетплейсов',
    src: '/img/project/photogen.jpg',
    width: 550,
    height: 550,
    numberOfImages: 6,
    perRow: 3,
    rounded: true
  },
  {
    href: '/rice-calculator',
    text: 'Как варить рис',
    src: '/img/project/rice.jpg',
    width: 550,
    height: 413,
    numberOfImages: 5,
    perspective: true,
    rounded: true
  },
  {
    text: 'Сайт салона картин на\xa0Южной',
    src: '/img/project/salon.jpg',
    width: 550,
    height: 464,
    numberOfImages: 4,
    perspective: true
  },
  {
    href: 'https://avorio.biz',
    text: 'Сайт компании Авориоматикс',
    src: '/img/project/avorio.jpg',
    width: 550,
    height: 623,
    numberOfImages: 4
  },
  {
    href: 'https://vesko.info',
    text: 'Сайт компании Вэско-электро',
    src: '/img/project/vesko.jpg',
    width: 550,
    height: 731,
    numberOfImages: 3
  },
  {
    href: 'https://github.com/staskozin/url-apps',
    text: 'Приложения, умещающиеся в\xa0адресной строке',
    src: '/img/project/url-apps.png',
    width: 518,
    height: 192,
    numberOfImages: 42,
    perRow: 4
  },
  {
    href: 'https://profkoptilnya.ru/constructor',
    text: 'Конструктор коптилен',
    src: '/img/project/smoker.jpg',
    width: 550,
    height: 391,
    numberOfImages: 5
  },
  {
    href: 'https://stolpodnos.ru/constructor',
    text: 'Конструктор столиков для\xa0завтрака в\xa0постель',
    src: '/img/project/table.jpg',
    width: 550,
    height: 465,
    numberOfImages: 4
  },
  {
    text: 'Сайт компании Град Ремонт',
    src: '/img/project/gradremont.jpg',
    width: 550,
    height: 558,
    numberOfImages: 12,
    perRow: 4
  },
  {
    text: 'Сайт фотостудии Превращение',
    src: '/img/project/3dphoto.jpg',
    width: 550,
    height: 904,
    numberOfImages: 48,
    perRow: 8,
  },
  {
    text: 'Сайт кинотеатра для\xa0курсовой работы',
    src: '/img/project/cinema.jpg',
    width: 552,
    height: 735,
    numberOfImages: 3,
    rounded: true
  }
]
</script>

<style scoped>
.sorach-thumbnail {
  color: var(--text-color);
}
</style>
