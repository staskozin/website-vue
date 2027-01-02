<script setup lang="ts">
import Icon from './Icon.vue'
import PlayerLayout from './PlayerLayout.vue'
import { mediaUrl, videoPath, type SorachVideo } from '../../shared/sorach/collection'
import { catalogLocation } from '../../shared/sorach/catalog'
import { readBrowserValue, writeBrowserValue, type SorachDialog } from '../../shared/sorach/browser-state'

const props = defineProps<{ clip: SorachVideo | undefined; liked: boolean; presentation: number }>()
const emit = defineEmits<{ played: [id: number]; failed: [id: number]; like: [id: number] }>()

const video = useTemplateRef('video')
const videoWidth = ref(0)
const videoHeight = ref(0)
const idle = ref(false)
const copyMessage = ref('')
const origin = ref(useRequestURL().origin)
const coarsePointer = ref(false)
const dialog = useState<SorachDialog | null>('sorach:dialog', () => null)
const src = computed(() => props.clip && mediaUrl(props.clip.file))
const shareUrl = computed(() => props.clip && new URL(videoPath(props.clip.file), origin.value).href)
const useNativeShare = computed(() => {
  if (!coarsePointer.value || typeof navigator.share !== 'function') return false
  try {
    return typeof navigator.canShare !== 'function' || navigator.canShare({ url: shareUrl.value })
  } catch {
    return false
  }
})

let pointer: MediaQueryList | undefined
let active = true
let hasPlayed = false
let resumeAfterDialog = false
let playbackRequest = 0
let idleTimer: ReturnType<typeof setTimeout> | undefined
let copyTimer: ReturnType<typeof setTimeout> | undefined
let lastVolume = 1
let lastMuted = false

function awake() {
  if (!active) return
  clearTimeout(idleTimer)
  idle.value = false
  if (video.value && !video.value.paused && !dialog.value) {
    idleTimer = setTimeout(() => { idle.value = true }, 1800)
  }
}

function captureSound(element: HTMLVideoElement) {
  lastVolume = element.volume
  lastMuted = element.muted
}

function rememberSound() {
  const element = video.value
  if (!element || !active) return
  if (element.volume !== lastVolume) writeBrowserValue('volume', element.volume)
  if (element.muted !== lastMuted) writeBrowserValue('muted', element.muted)
  captureSound(element)
}

function restoreSound(element: HTMLVideoElement) {
  const volume = readBrowserValue('volume')
  element.volume = typeof volume === 'number' && volume >= 0 && volume <= 1 ? volume : 0.5
  element.muted = readBrowserValue('muted') === true

  // volumechange приходит асинхронно и читает уже установленные значения.
  captureSound(element)
}

function readDimensions() {
  if (!active || !video.value) return
  videoWidth.value = video.value.videoWidth
  videoHeight.value = video.value.videoHeight
}

function playing() {
  const element = video.value
  if (!active || !props.clip || !element || element.paused) return
  if (element.readyState < HTMLMediaElement.HAVE_FUTURE_DATA) return
  if (dialog.value) {
    element.pause()
    return
  }
  if (!hasPlayed) {
    hasPlayed = true
    emit('played', props.presentation)
  }
  awake()
}

function blockPlayback() {
  if (!active || !props.clip || dialog.value) video.value?.pause()
}

function failed() {
  if (active && props.clip) emit('failed', props.presentation)
}

function errorName(error: unknown) {
  if (error && typeof error === 'object' && 'name' in error) return error.name
}

async function play(element: HTMLVideoElement, allowMutedFallback = false) {
  const request = ++playbackRequest
  try {
    await element.play()
  } catch (error) {
    if (!active || dialog.value || request !== playbackRequest) return

    const name = errorName(error)
    if (name === 'NotAllowedError' && allowMutedFallback && !element.muted) {
      rememberSound()
      element.muted = true
      captureSound(element)
      await play(element)
    } else if (name !== 'NotAllowedError' && name !== 'AbortError') {
      failed()
    }
  }
}

watch(dialog, (opened, previous) => {
  const element = video.value
  if (!element || !active) return
  if (opened && !previous) {
    resumeAfterDialog = hasPlayed && !element.paused && !element.ended
    playbackRequest++
    element.pause()
    awake()
  } else if (!opened && previous && resumeAfterDialog) {
    resumeAfterDialog = false
    void play(element)
  }
}, { flush: 'sync' })

function syncPointer() {
  coarsePointer.value = pointer?.matches ?? false
}

async function share() {
  const url = shareUrl.value
  const presentation = props.presentation
  if (!url) return
  if (useNativeShare.value) {
    try {
      await navigator.share({ url })
      return
    } catch (error) {
      if (errorName(error) === 'AbortError') return
    }
  }

  if (!active || presentation !== props.presentation) return
  let message: string
  try {
    await navigator.clipboard.writeText(url)
    message = 'Ссылка скопирована'
  } catch {
    message = 'Не удалось скопировать ссылку'
  }
  if (!active || presentation !== props.presentation) return
  copyMessage.value = message
  clearTimeout(copyTimer)
  copyTimer = setTimeout(() => { copyMessage.value = '' }, 1800)
}

function describe() {
  if (active && props.clip?.description) {
    dialog.value = { kind: 'description', title: props.clip.title, text: props.clip.description }
  }
}

function startClip() {
  const element = video.value
  if (!element || !props.clip) return
  readDimensions()
  restoreSound(element)
  if (element.error) {
    failed()
  } else if (!dialog.value) {
    if (element.paused) void play(element, true)
    else if (element.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) queueMicrotask(playing)
  } else {
    element.pause()
  }
}

onMounted(() => {
  origin.value = window.location.origin
  pointer = window.matchMedia('(pointer: coarse) and (hover: none)')
  syncPointer()
  pointer.addEventListener('change', syncPointer)
  startClip()
})

function stopClip() {
  // При быстром свайпе volumechange мог ещё не прийти. Читаем звук до смены src.
  rememberSound()
  playbackRequest++
  clearTimeout(idleTimer)
  clearTimeout(copyTimer)
  video.value?.pause()
}

const clipSources = [src, () => props.presentation] as const
watch(clipSources, () => {
  stopClip()
  hasPlayed = false
  resumeAfterDialog = false
  idle.value = false
  copyMessage.value = ''
  videoWidth.value = 0
  videoHeight.value = 0
})

// Меняем файл в том же <video>, чтобы Safari мог сохранить разрешение на звук.
// Запускаем ролик после того, как Vue обновил src.
watch(clipSources, ([url], [previousUrl]) => {
  // Удаление src само по себе не останавливает ролик. Повтор того же
  // файла на другой позиции тоже требует явного сброса воспроизведения.
  if (!url || url === previousUrl) video.value?.load()
  startClip()
}, { flush: 'post' })

onBeforeUnmount(() => {
  stopClip()
  active = false
  pointer?.removeEventListener('change', syncPointer)
})
</script>

<template>
  <PlayerLayout :hidden="!clip" :presentation="presentation"
    :video-width="videoWidth" :video-height="videoHeight" :idle="idle"
    :action-count="clip?.description ? 3 : 2" @pointermove="awake">
    <video ref="video" :src="src" controls loop playsinline preload="metadata"
      :aria-label="clip?.title || 'Ролик Сорача'" @loadedmetadata="readDimensions" @resize="readDimensions"
      @playing="playing" @pause="awake" @play="blockPlayback" @volumechange="rememberSound"
      @error="video?.error && failed()" />

    <template v-if="clip" #caption>
      <h1 v-if="clip.title" class="clip-title">{{ clip.title }}</h1>
      <ul v-if="clip.tags.length" class="clip-tags" aria-label="Теги">
        <li v-for="(tag, index) in clip.tags" :key="index">
          <NuxtLink :to="catalogLocation([tag])">{{ tag }}</NuxtLink>
        </li>
      </ul>
    </template>

    <template v-if="clip" #actions>
      <button type="button" class="sorach-round clip-button clip-heart" :aria-pressed="liked"
        aria-label="Избранное" :title="liked ? 'Убрать из избранного' : 'В избранное'"
        @click="emit('like', presentation)">
        <Icon :name="liked ? 'heartFilled' : 'heart'" />
      </button>
      <button v-if="clip.description" type="button" class="sorach-round clip-button"
        aria-label="Описание ролика" title="Описание ролика" @click="describe">
        <Icon name="info" />
      </button>
      <button type="button" class="sorach-round clip-button"
        :aria-label="useNativeShare ? 'Поделиться' : 'Скопировать ссылку'"
        :title="useNativeShare ? 'Поделиться' : 'Скопировать ссылку'" @click="share">
        <Icon :name="useNativeShare ? 'share' : 'link'" />
      </button>
    </template>

    <template #status>
      <div class="copy-status" role="status">
        <span v-if="copyMessage">{{ copyMessage }}</span>
      </div>
    </template>
  </PlayerLayout>
</template>

<style scoped>
.clip-title {
  margin: 0;
  font-size: clamp(1.125rem, 1.9cqw, 1.75rem);
  font-weight: 650;
  line-height: 1.15;
  letter-spacing: -0.025em;
}

.clip-tags {
  display: flex;
  flex-wrap: wrap;
  margin: 0 0 0 -0.25rem;
  padding: 0;
  list-style: none;
  font-size: 0.875rem;
  line-height: 1.35;
}

.clip-title + .clip-tags {
  margin-top: 0.375rem;
}

.clip-tags a {
  display: block;
  box-sizing: border-box;
  height: 100%;
  padding: 0.0625rem 0.25rem;
  color: color-mix(in srgb, currentColor, var(--sorach-tag-hover) var(--sorach-hover));
  text-decoration: none;
  font-weight: 600;
}

.clip-tags a::before {
  content: '#';
}

.clip-tags a:focus-visible {
  outline-offset: -1px;
}

.sp[data-caption='left'] .clip-tags {
  justify-content: flex-end;
}

.sp[data-caption='left'] .clip-tags li:last-child a {
  padding-right: 0;
}

.sp[data-caption='overlay'] .clip-title,
.sp[data-caption='overlay'] .clip-tags {
  --sorach-tag-hover: #ff8b12;
  color: white;
}

.sp-tiny .clip-title {
  font-size: 1rem;
}

.sp-phone .clip-tags {
  font-size: 0.8125rem;
}

.clip-heart[aria-pressed='true'] svg {
  color: #e94d41;
}

.copy-status {
  position: absolute;
  inset: 0.75rem 0 auto;
  text-align: center;
  font-size: 0.875rem;
  pointer-events: none;
}

.copy-status span {
  display: inline-block;
  padding: 0.375rem 0.625rem;
  border-radius: 0.5rem;
  background: #18181be8;
  color: white;
}
</style>
