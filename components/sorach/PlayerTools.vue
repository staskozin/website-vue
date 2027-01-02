<script setup lang="ts">
type WebKitVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void }

const props = defineProps<{
  video: WebKitVideo
  screen: HTMLElement
  volume: number
  muted: boolean
  idle: boolean
  coarsePointer: boolean
}>()
const silent = computed(() => props.muted || !props.volume)
const fullscreen = ref(false)
const canFullscreen = import.meta.client && (document.fullscreenEnabled || !!props.video.webkitEnterFullscreen)

function toggleSound() {
  if (!props.video.volume) props.video.volume = 0.5
  props.video.muted = !silent.value
}

function setVolume(event: Event) {
  props.video.volume = (event.target as HTMLInputElement).valueAsNumber
  props.video.muted = false
}

function syncFullscreen() {
  fullscreen.value = document.fullscreenElement === props.screen
}

async function toggleFullscreen() {
  if (fullscreen.value) await document.exitFullscreen()
  else if (document.fullscreenEnabled) await props.screen.requestFullscreen()
  else props.video.webkitEnterFullscreen?.()
}

onMounted(() => document.addEventListener('fullscreenchange', syncFullscreen))
onBeforeUnmount(() => {
  document.removeEventListener('fullscreenchange', syncFullscreen)
  if (document.fullscreenElement === props.screen) void document.exitFullscreen()
})
</script>

<template>
  <div class="clip-tools" :class="{ idle: idle && !silent }">
    <div class="clip-sound">
      <button type="button" class="sorach-round" :aria-label="silent ? 'Включить звук' : 'Выключить звук'"
        @click="toggleSound">
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M2 9h4l6-5v16l-6-5H2Z" />
          <path :d="silent ? 'M15 9l6 6m0-6-6 6' : 'M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14'"
            fill="none" stroke="currentColor" stroke-width="2" />
        </svg>
      </button>
      <input v-if="!coarsePointer" type="range" aria-label="Громкость" min="0" max="1"
        step="0.01" :value="volume" @input="setVolume">
    </div>
    <button v-if="canFullscreen" type="button" class="sorach-round"
      :aria-label="fullscreen ? 'Выйти из полноэкранного режима' : 'Во весь экран'" @click="toggleFullscreen">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path :d="fullscreen ? 'M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6' : 'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6'" />
      </svg>
    </button>
  </div>
</template>

<style scoped>
.clip-tools {
  position: absolute;
  inset: var(--sp-inset, 16px) var(--sp-inset, 16px) auto;
  display: flex;
  gap: 0.5rem;
  justify-content: space-between;
  pointer-events: none;
  transition: opacity 160ms;
}

.sp[data-tools='above'] .clip-screen:not(:fullscreen) .clip-tools {
  top: auto;
  bottom: calc(100% + var(--sp-inset));
}

.clip-sound {
  display: flex;
  align-items: center;
  min-width: 0;
  border-radius: 2em;
}

.clip-tools > * {
  pointer-events: auto;
}

/* Раскрываем регулятор без изменения длины шкалы под курсором. */
.clip-sound:has(input) {
  clip-path: inset(0 calc(100% - var(--sp-size, 48px)) 0 0 round 2em);
}

.clip-sound:has(input):is(:hover, :active, :has(:focus-visible)) {
  clip-path: inset(0 0 0 0 round 2em);
  background-color: #18181bb3;
}

.clip-sound button:focus-visible {
  outline-offset: -3px;
}

.clip-sound input {
  min-width: 0;
  width: 6rem;
  margin: 0 1em 0 0.5em;
  accent-color: var(--sorach-orange);
  cursor: pointer;
  opacity: 0;
}

.clip-sound:is(:hover, :active, :has(:focus-visible)) input {
  opacity: 1;
}

@media (prefers-reduced-motion: no-preference) {
  .clip-sound {
    transition: clip-path 200ms cubic-bezier(.2, 0, 0, 1), background-color 160ms;
  }

  .clip-sound input {
    transition: opacity 140ms;
  }
}

@media (hover: hover) and (pointer: fine) {
  .clip-tools.idle:not(:has(:hover, :active, :focus-visible)) {
    opacity: 0;
  }

  .clip-tools.idle:not(:has(:hover, :active, :focus-visible)) > * {
    pointer-events: none;
  }
}
</style>
