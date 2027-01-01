<script setup lang="ts">
import Icon from '../../components/sorach/Icon.vue'
import { isPlainLinkClick, useSorachCatalogTransfer } from '../../components/sorach/catalog-navigation'
import { readVideoFiles } from '../../shared/sorach/browser-state'
import {
  catalogLocation,
  filterCatalog,
  findCatalogReturnFile,
  getCatalogTags,
  readCatalogFilters,
  sortCatalog,
} from '../../shared/sorach/catalog'
import { coverPath, mediaUrl, readCollection, SORACH_COLLECTION_URL, videoPath, type SorachVideo } from '../../shared/sorach/collection'

// При возврате из ленты позицию задаёт актуальная обложка после загрузки коллекции.
definePageMeta({ layout: 'sorach', scrollToTop: false })
useHead({ title: 'Каталог Сорача' })

const route = useRoute()
const router = useRouter()
const transfer = useSorachCatalogTransfer()
let returning = transfer.value?.kind === 'return' && transfer.value.origin.location === route.fullPath
  ? transfer.value
  : null
if (returning) transfer.value = null

const catalog = useTemplateRef('catalog')
const videos = shallowRef<SorachVideo[]>([])
const watched = shallowRef(new Set<string>())
const liked = shallowRef(new Set<string>())
const status = ref<'loading' | 'ready' | 'empty' | 'error'>('loading')
const messages = {
  loading: 'Загружаем каталог…',
  empty: 'В коллекции пока нет роликов',
  error: 'Не удалось загрузить список роликов',
}

const filters = computed(() => readCatalogFilters(route.query))
const tags = computed(() => getCatalogTags(videos.value))
const filterTags = computed(() => [
  ...tags.value,
  ...[...filters.value.selected].filter(tag => !tags.value.includes(tag)),
])
const visibleVideos = computed(() => filterCatalog(videos.value, filters.value, liked.value, watched.value))
const plural = new Intl.PluralRules('ru')
const catalogCount = computed(() => {
  const total = videos.value.length
  const { selected, likedOnly, hideWatched } = filters.value
  if (selected.size || likedOnly || hideWatched) return `Найдено ${visibleVideos.value.length} из ${total}`

  const form = plural.select(total)
  const noun = form === 'one' ? 'ролик' : form === 'few' ? 'ролика' : 'роликов'
  return `${total} ${noun}`
})

let request: AbortController | undefined

async function loadCatalog() {
  const controller = new AbortController()
  request?.abort()
  request = controller
  status.value = 'loading'
  try {
    const data = await $fetch(SORACH_COLLECTION_URL, {
      cache: 'no-store', retry: 0, signal: controller.signal,
    })
    if (controller.signal.aborted) return
    videos.value = sortCatalog(readCollection(data))
    status.value = videos.value.length ? 'ready' : 'empty'
    void restoreCover()
  } catch {
    if (!controller.signal.aborted) status.value = 'error'
  }
}

async function openVideo(event: MouseEvent, video: SorachVideo, position: number) {
  const historyPosition = router.options.history.state.position
  if (!isPlainLinkClick(event) || typeof historyPosition !== 'number') return
  event.preventDefault()
  const opening = {
    kind: 'open',
    origin: {
      location: route.fullPath,
      historyPosition,
      files: visibleVideos.value.map(item => item.file),
    },
    collection: videos.value,
    video,
    position,
  } as const
  transfer.value = opening

  const path = videoPath(video.file)
  try {
    await router.push(path)
  } finally {
    if (transfer.value === opening && router.currentRoute.value.fullPath !== path) transfer.value = null
  }
}

async function restoreCover() {
  if (!returning) return
  const file = findCatalogReturnFile(videos.value, visibleVideos.value, returning.origin.files,
    returning.position, returning.file)
  const location = returning.origin.location
  returning = null
  if (!file) return

  await nextTick()
  const section = catalog.value
  if (!section || route.fullPath !== location) return
  const cover = section.querySelector<HTMLElement>(`[data-file="${CSS.escape(file)}"]`)
  cover?.scrollIntoView({ block: 'center', behavior: 'instant' })
}

function toggleTag(tag: string) {
  const { selected, likedOnly, hideWatched } = readCatalogFilters(router.currentRoute.value.query)
  if (!selected.delete(tag)) selected.add(tag)
  void router.push(catalogLocation(selected, likedOnly, hideWatched))
}

function toggleFilter(key: 'likedOnly' | 'hideWatched', event: Event) {
  const next = readCatalogFilters(router.currentRoute.value.query)
  next[key] = (event.target as HTMLInputElement).checked
  void router.push(catalogLocation(next.selected, next.likedOnly, next.hideWatched))
}

function syncStorage(event?: StorageEvent) {
  if (event?.key == null || event.key === 'sorach:watched') watched.value = new Set(readVideoFiles('watched'))
  if (event?.key == null || event.key === 'sorach:liked') liked.value = new Set(readVideoFiles('liked'))
}

watch(() => route.fullPath, () => {
  returning = null
  window.scrollTo({ top: 0, behavior: 'instant' })
})

onMounted(() => {
  syncStorage()
  window.addEventListener('storage', syncStorage)
  void loadCatalog()
})

onBeforeUnmount(() => {
  request?.abort()
  window.removeEventListener('storage', syncStorage)
})
</script>

<template>
  <section ref="catalog" class="sorach-catalog" aria-label="Каталог Сорача">
    <div v-if="status === 'ready'">
      <div class="catalog-filters">
        <div v-if="filterTags.length" class="tag-filters" role="group" aria-label="Фильтр по тегам">
          <button v-for="tag in filterTags" :key="tag" type="button" :aria-pressed="filters.selected.has(tag)"
            @click="toggleTag(tag)">
            {{ tag }}
          </button>
        </div>
        <div class="filter-row">
          <label class="filter-option">
            <input type="checkbox" :checked="filters.likedOnly" @change="toggleFilter('likedOnly', $event)">
            <Icon name="check" />
            Только избранное
          </label>
          <label class="filter-option">
            <input type="checkbox" :checked="filters.hideWatched" @change="toggleFilter('hideWatched', $event)">
            <Icon name="check" />
            Скрыть просмотренные
          </label>
          <p class="catalog-count" role="status">{{ catalogCount }}</p>
        </div>
      </div>

      <ul v-if="visibleVideos.length" class="catalog-grid" role="list" aria-label="Обложки роликов">
        <li v-for="(video, index) in visibleVideos" :key="video.file" class="catalog-cover">
          <a :href="videoPath(video.file)" :data-file="video.file" class="cover-link"
            @click="openVideo($event, video, index)">
            <picture>
              <source type="image/webp" :srcset="mediaUrl(coverPath(video.file, 'webp'))">
              <img :src="mediaUrl(coverPath(video.file, 'jpg'))" :alt="video.title ? '' : 'Ролик'"
                :loading="index < 8 ? 'eager' : 'lazy'" decoding="async">
            </picture>
            <span v-if="video.title" class="cover-title">{{ video.title }}</span>
            <span v-if="watched.has(video.file)" class="watched-badge">
              <Icon name="check" />
              Просмотрено
            </span>
          </a>
        </li>
      </ul>
      <p v-else class="catalog-empty">Подходящих роликов нет</p>
    </div>

    <div v-else class="catalog-message">
      <p role="status">{{ messages[status] }}</p>
      <button v-if="status !== 'loading'" type="button" @click="loadCatalog">Повторить попытку</button>
    </div>
  </section>
</template>

<style scoped>
.sorach-catalog {
  min-height: 100%;
}

.catalog-filters {
  /* Часть зазора до сетки уже входит в область нажатия чекбокса. */
  margin-bottom: calc(28px - var(--sorach-header-padding));
}

.filter-row,
.cover-title {
  font-size: clamp(13px, 4cqi, 16px);
}

.filter-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0 clamp(8px, 10cqi - 24px, 20px);
}

.filter-option {
  --checkbox-size: 16px;
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: clamp(4px, 5cqi - 12px, 7.5px);
  min-height: calc(var(--checkbox-size) + 2 * var(--sorach-header-padding));
  cursor: pointer;
}

.filter-option input {
  flex: none;
  color: inherit;
  accent-color: var(--sorach-accent);
  width: var(--checkbox-size);
  height: var(--checkbox-size);
  margin: 0;
}

.filter-option svg {
  display: none;
}

/* Нативный фон флажка переключается мгновенно вместе с color-scheme. */
@media (forced-colors: none) {
  .filter-option input {
    appearance: none;
    border: 1px solid var(--sorach-muted);
    border-radius: 3px;
    background: var(--sorach-paper);
    cursor: pointer;
  }

  .filter-option input:checked {
    border-color: var(--sorach-accent);
    background: var(--sorach-accent);
  }

  .filter-option input:checked + svg {
    display: block;
    position: absolute;
    left: 0;
    width: var(--checkbox-size);
    height: var(--checkbox-size);
    color: var(--sorach-on-accent);
    pointer-events: none;
  }
}

.catalog-count {
  margin: 0;
  padding-left: 20px;
  border-left: 1px solid var(--sorach-border);
  color: var(--sorach-muted);
  font-variant-numeric: tabular-nums;
}

@media (width < 590px) {
  .catalog-count {
    flex-basis: 100%;
    padding: 0 0 4px;
    border-left: 0;
  }
}

.tag-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.tag-filters button,
.catalog-message button {
  min-width: 0;
  border: 1px solid var(--sorach-hover-border);
  border-radius: 8px;
  background: var(--sorach-hover-surface);
  color: inherit;
  font: inherit;
  cursor: pointer;
}

.tag-filters button {
  min-height: 39px;
  /* Поднимаем подпись на 2px, чтобы центрировать строчные буквы. */
  padding: 0.3px 10.3px 4.3px;
  overflow-wrap: anywhere;
}

.tag-filters button[aria-pressed='true'] {
  border-color: var(--sorach-accent);
  background: var(--sorach-post);
  color: var(--sorach-accent);
}

.catalog-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, max(130px, 14%)), 1fr));
  gap: clamp(5px, 0.8vw, 10px);
  margin: 0;
  padding: 0;
  list-style: none;
}

.catalog-cover {
  position: relative;
  min-width: 0;
  overflow: hidden;
  aspect-ratio: 4 / 3;
  border-radius: 8px;
  background: var(--sorach-surface);
}

.cover-link,
.catalog-cover picture,
.catalog-cover img {
  display: block;
  width: 100%;
  height: 100%;
}

.cover-link:focus-visible {
  outline-offset: -3px;
}

.catalog-cover img {
  object-fit: cover;
  font-size: 14px;
}

@media (hover: hover) {
  .cover-link:hover img {
    filter: brightness(1.08);
  }
}

@media (hover: hover) and (prefers-reduced-motion: no-preference) {
  .cover-link img {
    transition: transform 300ms ease-out, filter 300ms ease-out;
  }

  .cover-link:hover img {
    transform: scale(1.05);
  }
}

.cover-title {
  position: absolute;
  inset: auto 8px 7px;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  overflow-wrap: anywhere;
  color: white;
  font-weight: 650;
  line-height: 1.15;
  letter-spacing: -0.025em;
  filter: var(--sorach-caption-filter);
}

.watched-badge {
  position: absolute;
  top: 5px;
  right: 5px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 6px;
  border-radius: 5px;
  background: #202020ed;
  color: #fff;
  font-size: 12px;
}

.watched-badge svg {
  width: 14px;
  height: 14px;
}

.catalog-empty {
  margin: 24px 8px;
  color: var(--sorach-muted);
  text-align: center;
}

.catalog-message {
  box-sizing: border-box;
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 12px;
  min-height: 100%;
  padding: 12px;
  text-align: center;
}

.catalog-message p {
  margin: 0;
  font-size: clamp(19px, 3vw, 26px);
  font-weight: 650;
}

.catalog-message button {
  min-height: 34px;
  padding: 7px 12px;
}
</style>
