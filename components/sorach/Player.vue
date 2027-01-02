<script setup lang="ts">
import Icon from './Icon.vue'
import ClipCover from './ClipCover.vue'
import PlayerLayout from './PlayerLayout.vue'
import type { NavigationLayout } from './player-dom'
import PlayerTools from './PlayerTools.vue'
import SeekBar from './SeekBar.vue'
import { useClipPlayback, type ClipPresentation } from './useClipPlayback'
import { useClipSharing } from './useClipSharing'
import { catalogLocation } from '../../shared/sorach/catalog'
import type { SorachDialog } from '../../shared/sorach/browser-state'

const props = defineProps<ClipPresentation & { liked: boolean }>()
const emit = defineEmits<{
  played: [id: number]
  failed: [id: number]
  like: [id: number]
  navigation: [layout: NavigationLayout]
  idle: [value: boolean]
}>()

const video = useTemplateRef('video')
const screen = useTemplateRef('screen')
const dialog = useState<SorachDialog | null>('sorach:dialog', () => null)

const {
  src, paused, hasPlayed, frameReady, volume, muted, duration,
  indicator, videoWidth, videoHeight, idle,
  awake, coverDimensions, readMetadata, playing, syncPlayback,
  rememberSound, failed, togglePlayback, resume,
} = useClipPlayback(props, video, dialog, emit)
const { share, coarsePointer, useNativeShare, copyMessage } = useClipSharing(props)

watch(idle, value => emit('idle', value))

function onSpace(event: KeyboardEvent) {
  if (event.code !== 'Space' || event.defaultPrevented || event.isComposing
    || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey
    || !props.clip || dialog.value || document.querySelector('[data-feed-menu][aria-expanded="true"]')) return
  if (event.target !== document.body && event.target !== screen.value && event.target !== video.value
    && !(event.target instanceof HTMLInputElement && screen.value?.contains(event.target))) return
  event.preventDefault()
  if (!event.repeat) togglePlayback()
}

function describe() {
  if (props.clip?.description) {
    dialog.value = { kind: 'description', title: props.clip.title, text: props.clip.description }
  }
}

onMounted(() => window.addEventListener('keydown', onSpace))
onBeforeUnmount(() => window.removeEventListener('keydown', onSpace))
</script>

<template>
  <PlayerLayout :hidden="!clip" :presentation="presentation"
    :video-width="videoWidth" :video-height="videoHeight" :idle="idle"
    :action-count="clip?.description ? 3 : 2" @pointermove="awake"
    @navigation="emit('navigation', $event)">
    <div ref="screen" class="clip-screen">
      <div class="clip-frame" :style="{ '--ratio': videoWidth / videoHeight || 1 }">
        <video ref="video" :src="src" loop playsinline preload="metadata"
          :aria-label="clip?.title || 'Ролик Сорача'" @loadedmetadata="readMetadata" @resize="readMetadata"
          @loadeddata="readMetadata"
          @durationchange="readMetadata" @playing="playing" @pause="syncPlayback" @play="syncPlayback"
          @volumechange="rememberSound" @error="video?.error && failed()" />

        <!-- Safari может убрать poster сразу при play(), до появления кадра. -->
        <ClipCover v-if="clip && !frameReady" class="clip-cover" :file="clip.file"
          @dimensions="coverDimensions" />

        <button type="button" class="clip-play" data-feed-play :aria-label="paused ? 'Воспроизвести' : 'Пауза'"
          aria-keyshortcuts="Space" @click="togglePlayback">
          <span v-if="indicator || (paused && !hasPlayed)" :key="indicator" class="clip-indicator"
            :class="{ flash: indicator }" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path v-if="indicator === 'pause'" d="M5 3h5v18H5zM14 3h5v18h-5z" />
              <path v-else d="M6 2.5 21 12 6 21.5Z" />
            </svg>
          </span>
        </button>

        <PlayerTools v-if="video && screen && clip" :video="video" :screen="screen"
          :volume="volume" :muted="muted" :coarse-pointer="coarsePointer" :idle="idle" />
        <SeekBar v-if="video && duration" :key="presentation" :video="video" :duration="duration"
          :paused="paused" @resume="resume" />
      </div>
    </div>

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
.clip-screen,
.clip-frame,
video,
.clip-cover {
  display: block;
  width: 100%;
  height: 100%;
}

.clip-frame {
  position: relative;
}

.clip-screen:fullscreen {
  --sp-radius: 0rem;
  display: grid;
  place-items: center;
  background: black;
}

.clip-screen:fullscreen .clip-frame {
  width: min(100vw, 100vh * var(--ratio));
  height: min(100vh, 100vw / var(--ratio));
}

.clip-cover {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

video,
.clip-cover {
  object-fit: contain;
  border-radius: var(--sp-radius);
}

.sp-phone .clip-screen:not(:fullscreen) :is(video, .clip-cover) {
  object-fit: cover;
}

.clip-play {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  color: white;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.clip-frame .clip-play:focus-visible {
  outline-offset: -3px;
}

.clip-indicator {
  display: grid;
  place-items: center;
  width: 4.625rem;
  aspect-ratio: 1;
  border-radius: 50%;
  background: #18181b99;
  pointer-events: none;
}

.clip-indicator svg {
  width: 1.875rem;
}

.clip-indicator.flash {
  animation: flash 520ms ease-out forwards;
}

@keyframes flash {
  0% { opacity: 0; scale: 0.82; }
  20%, 50% { opacity: 1; }
  100% { opacity: 0; scale: 1.18; }
}

@media (prefers-reduced-motion: reduce) {
  .clip-indicator.flash {
    scale: 1 !important;
  }
}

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
  color: color-mix(in srgb, currentColor, var(--sorach-accent-hover) var(--sorach-hover));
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
  --sorach-accent-hover: var(--sorach-orange-light);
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
  background: var(--sorach-media-panel);
  color: white;
}
</style>
