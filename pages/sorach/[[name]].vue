<script setup lang="ts">
import Player from '../../components/sorach/Player.vue'
import ClipCover from '../../components/sorach/ClipCover.vue'
import Icon from '../../components/sorach/Icon.vue'
import { useSorachAccess } from '../../components/sorach/access'
import { useSorachCatalogTransfer } from '../../components/sorach/catalog-navigation'
import { createFeedGestures } from '../../components/sorach/feed-gestures'
import { createFeedMotion } from '../../components/sorach/feed-motion'
import {
  addWatched,
  coverPath,
  findVideo,
  getRandomVideo,
  isReservedSlug,
  mediaUrl,
  readCollection,
  SORACH_COLLECTION_URL,
  SORACH_COVER,
  SORACH_PATH,
  videoPath,
  type DirectVideoResult,
  type DirectVideoRequest,
} from '../../shared/sorach/collection'
import { readVideoFiles, writeBrowserValue, type SorachDialog } from '../../shared/sorach/browser-state'
import { appendFeedVideo, createFeed, moveFeed, type SorachFeed } from '../../shared/sorach/feed'

definePageMeta({
  layout: 'sorach',
  // Листание заменяет адрес в той же записи истории, а клик по логотипу создаёт новую ленту.
  key: () => import.meta.client ? 'sorach-view:' + window.history.state?.position : 'sorach-view',
  validate: route => typeof route.params.name !== 'string' || !isReservedSlug(route.params.name),
})

type View = 'loading' | 'finished' | 'video' | 'video-error' | 'list-error' | 'empty' | 'unavailable'

const route = useRoute()
const router = useRouter()
const accepted = useSorachAccess()
const transfer = useSorachCatalogTransfer()
const opening = transfer.value?.kind === 'open' && route.path === videoPath(transfer.value.video.file)
  ? transfer.value
  : null
const requested = import.meta.server
  ? useRequestEvent()?.context.sorachVideo as DirectVideoRequest | undefined
  : undefined
const initialSlug = requested?.slug ?? (typeof route.params.name === 'string' ? route.params.name : '')
if (requested) {
  // При гидратации Nuxt использует путь из payload. Сохраняем исходный
  // путь Nitro, чтобы литеральный % в имени не кодировался повторно.
  useNuxtApp().payload.path = requested.pathname
}
const { public: { sorachSiteOrigin } } = useRuntimeConfig()
const requestOrigin = useRequestURL().origin
const siteOrigin = sorachSiteOrigin || (import.meta.dev ? requestOrigin : 'https://staskozin.ru')

async function loadCollection() {
  return readCollection(await $fetch(SORACH_COLLECTION_URL, { cache: 'no-store', retry: 0 }))
}

async function loadDirectVideo(slug: string): Promise<DirectVideoResult> {
  try {
    const videos = await loadCollection()
    if (!videos.length) return { status: 'empty', videos: [] }
    const video = findVideo(videos, slug)
    if (!video) return { status: 'unavailable', videos }

    let jpeg = false
    try {
      const response = await fetch(mediaUrl(coverPath(video.file, 'jpg')), { method: 'HEAD' })
      jpeg = response.ok && (response.headers.get('content-type') ?? '').startsWith('image/jpeg')
    } catch {
      // Недоступная обложка не мешает открыть ролик.
    }
    return { status: 'video', videos, video, jpeg }
  } catch {
    return { status: 'list-error' }
  }
}

const result = opening ? undefined : (await useAsyncData<DirectVideoResult | { status: 'feed' }>(
  'sorach:initial:' + initialSlug,
  () => {
    if (!initialSlug) return Promise.resolve({ status: 'feed' })
    if (import.meta.server) {
      return Promise.resolve(requested?.result ?? { status: 'list-error' })
    }
    return loadDirectVideo(initialSlug)
  },
  { deep: false },
)).data.value

const initialVideo = opening?.video ?? (result?.status === 'video' ? result.video : null)
const siteTitle = 'Сорач'
const unavailableTitle = 'Ролик недоступен'
const previewTitle = initialVideo?.title || (result?.status === 'unavailable' ? unavailableTitle : siteTitle)
const previewPath = initialVideo ? videoPath(initialVideo.file) : initialSlug ? route.path : SORACH_PATH
const previewImage = result?.status === 'video' && result.jpeg
  ? mediaUrl(coverPath(result.video.file, 'jpg'))
  : SORACH_COVER
const absolutePreviewImage = new URL(previewImage, siteOrigin).href

useSeoMeta({
  ogTitle: previewTitle,
  ogDescription: initialVideo?.description || undefined,
  ogImage: absolutePreviewImage,
  ogUrl: new URL(previewPath, siteOrigin).href,
  ogType: 'website',
  twitterCard: 'summary_large_image',
  twitterTitle: previewTitle,
  twitterDescription: initialVideo?.description || undefined,
  twitterImage: absolutePreviewImage,
})

const videos = shallowRef(opening?.collection ?? (result && 'videos' in result ? result.videos : []))
const videosByFile = computed(() => new Map(videos.value.map(video => [video.file, video])))
const feed = shallowRef<SorachFeed>(opening
  ? { files: opening.origin.files, position: opening.position }
  : createFeed(initialVideo?.file))
const current = computed(() => {
  const { files, position } = feed.value
  return position === null ? undefined : videosByFile.value.get(files[position]!)
})
const view = ref<View>(opening ? 'video' : result && result.status !== 'feed' ? result.status : 'loading')
const presentation = ref(0)
const watched = ref<string[]>([])
const liked = ref<string[]>([])
const isLiked = computed(() => current.value ? liked.value.includes(current.value.file) : false)
const dialog = useState<SorachDialog | null>('sorach:dialog', () => null)
const track = useTemplateRef('track')
const overlay = useTemplateRef('overlay')
let motion: ReturnType<typeof createFeedMotion> | undefined

// До подтверждения свайпа соседние позиции не попадают в историю. Сохраняем
// случайное число, чтобы первый playing не заменил уже показанную обложку.
const nextDraw = ref<number>()
const previous = computed(() => moveFeed(feed.value, -1, chooseNext))
const following = computed(() => {
  const draw = nextDraw.value
  if (draw === undefined) return feed.value
  return moveFeed(feed.value, 1, exclude => chooseNext(exclude, () => draw))
})

function neighbor(direction: -1 | 1) {
  return direction === 1 ? following.value : previous.value
}

const directions = [-1, 1] as const
const previews = computed(() => {
  if (nextDraw.value === undefined) return []
  return directions.flatMap(direction => {
    const next = neighbor(direction)
    if (next === feed.value) return []
    const file = next.position === null ? undefined : next.files[next.position]
    return [{ direction, file }]
  })
})

const gestures = createFeedGestures(
  slide,
  () => !!dialog.value || (view.value !== 'video' && view.value !== 'finished' && view.value !== 'video-error'),
  distance => {
    if (!distance) return motion?.settle()
    const available = neighbor(distance < 0 ? 1 : -1) !== feed.value
    motion?.drag(available ? distance : 0)
  },
)

useHead({
  title: () => {
    if (!accepted.value) return siteTitle
    return view.value === 'unavailable' ? unavailableTitle : current.value?.title || siteTitle
  },
})

let active = true

if (opening) {
  const { origin } = opening
  const feedHistoryPosition = router.options.history.state.position
  transfer.value = { kind: 'viewing', origin }

  const unregister = router.afterEach((to, _from, failure) => {
    const position = router.options.history.state.position
    if (failure || position === feedHistoryPosition) return
    if (transfer.value?.kind !== 'viewing' || transfer.value.origin !== origin) return

    // Переход по тегу создаёт новую запись, даже если адрес совпал с исходным каталогом.
    const backToOrigin = to.fullPath === origin.location && position === origin.historyPosition
    transfer.value = backToOrigin
      ? { kind: 'return', origin, file: current.value?.file, position: feed.value.position }
      : null
  })
  onBeforeUnmount(unregister)
}

const messages: Partial<Record<View, string>> = {
  loading: 'Загружаю ролик…',
  finished: 'Видосы кончились',
  'video-error': 'Не удалось загрузить ролик',
  'list-error': 'Не удалось загрузить список роликов',
  empty: 'В коллекции пока нет роликов',
  unavailable: unavailableTitle,
}

function showFeedPosition(next: SorachFeed) {
  presentation.value++
  nextDraw.value = Math.random()
  feed.value = next
  view.value = current.value ? 'video' : 'finished'
  void router.replace({ path: current.value ? videoPath(current.value.file) : SORACH_PATH })
}

function chooseNext(exclude?: string, random = Math.random) {
  return getRandomVideo(videos.value, watched.value, exclude, random)?.file
}

function slide(direction: -1 | 1) {
  const next = neighbor(direction)
  if (next === feed.value) return motion?.settle()
  motion?.settle(direction)
  showFeedPosition(next)
}

async function openFeed() {
  view.value = 'loading'
  try {
    const collection = await loadCollection()
    if (!active) return
    videos.value = collection
    if (collection.length) showFeedPosition(appendFeedVideo(createFeed(), chooseNext()))
    else view.value = 'empty'
  } catch {
    if (active) view.value = 'list-error'
  }
}

function restart() {
  if (view.value !== 'finished') return
  const last = watched.value.at(-1)
  watched.value = []
  writeBrowserValue('watched', [])
  showFeedPosition(appendFeedVideo(feed.value, chooseNext(last)))
}

function activePresentation(id: number) {
  return active && id === presentation.value && view.value === 'video'
}

function markWatched(id: number) {
  const file = current.value?.file
  if (!activePresentation(id) || !file) return
  watched.value = addWatched(watched.value, file)
  writeBrowserValue('watched', watched.value)
}

function failVideo(id: number) {
  if (!activePresentation(id)) return
  gestures.cancelSwipe()
  motion?.reset()
  view.value = 'video-error'
}

function toggleLike(id: number) {
  const file = current.value?.file
  if (!activePresentation(id) || !file) return
  liked.value = isLiked.value ? liked.value.filter(previous => previous !== file) : [...liked.value, file]
  writeBrowserValue('liked', liked.value)
}

async function retry() {
  if (view.value === 'video-error') {
    showFeedPosition(feed.value)
  } else if (initialSlug) {
    view.value = 'loading'
    const response = await loadDirectVideo(initialSlug)
    if (!active) return
    if ('videos' in response) videos.value = response.videos
    if (response.status === 'video') showFeedPosition(createFeed(response.video.file))
    else view.value = response.status
  } else {
    await openFeed()
  }
}

function syncStorage(event: StorageEvent) {
  if (event.key === 'sorach:watched' || event.key === null) watched.value = readVideoFiles('watched')
  if (event.key === 'sorach:liked' || event.key === null) liked.value = readVideoFiles('liked')
}

watch(dialog, (opened) => {
  if (opened) {
    gestures.cancelSwipe()
    motion?.reset()
  }
}, { flush: 'sync' })

function startFeed() {
  watched.value = readVideoFiles('watched')
  if (track.value && overlay.value) motion = createFeedMotion(track.value, overlay.value)
  nextDraw.value = Math.random()
  liked.value = readVideoFiles('liked')
  window.addEventListener('storage', syncStorage)
  window.addEventListener('keydown', gestures.keydown, true)
  if (!initialSlug) void openFeed()
}

onBeforeUnmount(() => {
  active = false
  motion?.reset()
  window.removeEventListener('storage', syncStorage)
  window.removeEventListener('keydown', gestures.keydown, true)
})
</script>

<template>
  <div v-if="accepted" class="sorach-feed" @vue:mounted="startFeed"
    @wheel="gestures.wheel" @touchstart.passive="gestures.startSwipe"
    @touchmove="gestures.moveSwipe"
    @touchend="gestures.endSwipe" @touchcancel="gestures.cancelSwipe">
    <div ref="track" class="feed-track">
      <Player v-if="feed.files.length" :clip="view === 'video' ? current : undefined"
        :liked="isLiked" :presentation="presentation"
        @played="markWatched" @failed="failVideo" @like="toggleLike" />
      <div v-if="view !== 'video'" class="sorach-message" aria-live="polite">
        <h1>{{ messages[view] }}</h1>
        <button v-if="view === 'finished'" type="button" @click="restart">Начать заново</button>
        <a v-else-if="view === 'unavailable'" href="/sorach">Открыть ленту</a>
        <button v-else-if="view !== 'loading'" type="button" @click="retry">Повторить попытку</button>
      </div>
      <div v-for="{ direction, file } in previews" :key="direction" class="feed-preview"
        :class="{ previous: direction < 0 }" inert aria-hidden="true">
        <ClipCover v-if="file" :file="file" />
        <div v-else class="sorach-message"><h1>{{ messages.finished }}</h1></div>
      </div>
    </div>
    <div ref="overlay" class="feed-overlay" inert aria-hidden="true" />
    <nav v-if="view === 'video' || view === 'video-error' || (view === 'finished' && feed.files.length)"
      class="feed-nav" aria-label="Переключить ролик">
      <button type="button" class="sorach-round" aria-label="Предыдущий ролик"
        aria-keyshortcuts="ArrowUp" title="Предыдущий ролик (↑)"
        :disabled="feed.position === 0" @click="slide(-1)">
        <Icon name="previous" />
      </button>
      <button type="button" class="sorach-round" aria-label="Следующий ролик"
        aria-keyshortcuts="ArrowDown" title="Следующий ролик (↓)"
        :disabled="view === 'finished'" @click="slide(1)">
        <Icon name="next" />
      </button>
    </nav>
  </div>
</template>

<style scoped>
.sorach-feed {
  position: relative;
  container-type: size;
  height: 100%;
  overflow: clip;
  touch-action: pan-x pinch-zoom;
}

.feed-track {
  position: relative;
  height: 100%;
}

.feed-overlay,
.feed-preview {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.feed-overlay:not(:empty) {
  background: var(--sorach-paper);
}

.feed-preview {
  translate: 0 100%;
  display: flex;
  justify-content: center;
  align-items: center;
}

.feed-preview.previous {
  translate: 0 -100%;
}

.feed-preview img {
  width: min(100%, 100cqh * var(--cover-ratio, 1));
  max-height: 100%;
  border-radius: 0.75rem;
  object-fit: contain;
}

@media (width < 667px) and (orientation: portrait) {
  .feed-preview img {
    width: 100%;
    border-radius: 0;
    object-fit: cover;
  }
}

.feed-nav {
  display: none;
}

@media (min-width: 700px) and (hover: hover) {
  .feed-nav {
    position: absolute;
    right: 0;
    top: 50%;
    translate: 0 -50%;
    display: grid;
    gap: 12px;
    transition: opacity 160ms;
  }

  .feed-track:has(> .sp-nav-overlay:not([hidden])) ~ .feed-nav {
    right: var(--sp-actions-right, 0px);
    top: var(--sp-nav-center, 50%);
  }

  .feed-track:has(> .sp-auto-hide[data-idle].sp-nav-overlay) ~ .feed-nav:not(:hover, :focus-within) {
    opacity: 0;
    pointer-events: none;
  }

  .feed-nav button:disabled {
    opacity: .45;
    cursor: default;
  }

  .feed-nav svg {
    width: 24px;
    height: 24px;
  }

  @container (height <= 550px) {
    .feed-nav {
      gap: 6px;
    }
  }

  @container (height < 230px) {
    .feed-nav {
      grid-auto-flow: column;
      top: 24px;
    }
  }
}

.sorach-message {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.875em;
  height: 100%;
  padding: 0.75em;
  text-align: center;
}

.sorach-message h1 {
  margin: 0;
  font-size: clamp(1.25rem, 4vw, 1.875rem);
  font-weight: 650;
  letter-spacing: -0.02em;
}

.sorach-message button {
  color: var(--sorach-ink);
}

.sorach-message button,
.sorach-message a {
  border: 1px solid var(--sorach-hover-border);
  border-radius: 0.5em;
  padding: 0.5em 0.875em;
  background: var(--sorach-surface);
  font: inherit;
  cursor: pointer;
}
</style>
