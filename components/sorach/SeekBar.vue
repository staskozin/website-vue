<script setup lang="ts">
const props = defineProps<{ video: HTMLVideoElement; duration: number; paused: boolean }>()
const emit = defineEmits<{ resume: [] }>()

const time = ref(0)
const progress = computed(() => Math.min(100, time.value / props.duration * 100) + '%')
const drag = ref<{ id: number; resume: boolean }>()
let frame = 0
let pendingTime: number | undefined

function clock(seconds: number) {
  return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0')
}

function syncTime() {
  if (!drag.value && pendingTime === undefined) time.value = props.video.currentTime
}

function tick() {
  syncTime()
  if (!props.video.paused) frame = requestAnimationFrame(tick)
}

watch(() => props.paused, () => {
  cancelAnimationFrame(frame)
  tick()
}, { immediate: true })

onMounted(() => {
  props.video.addEventListener('timeupdate', syncTime)
  props.video.addEventListener('seeked', flushSeek)
})
onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  props.video.removeEventListener('timeupdate', syncTime)
  props.video.removeEventListener('seeked', flushSeek)
})

// WebKit может пропустить новую перемотку, пока декодирует предыдущий кадр.
// Бегунок движется сразу, а для видео оставляем только последнюю позицию.
function flushSeek() {
  if (pendingTime === undefined || props.video.seeking) return
  props.video.currentTime = pendingTime
  pendingTime = undefined
}

function seek(seconds: number) {
  // На зацикленном видео WebKit может округлить позицию до конца
  // ролика и перейти к началу. Оставляем запас в один кадр при 30 fps.
  time.value = Math.max(0, Math.min(seconds, props.duration - 1 / 30))
  pendingTime = time.value
  flushSeek()
}

function move(event: PointerEvent) {
  if (event.pointerId !== drag.value?.id) return
  const { left, width } = (event.currentTarget as HTMLElement).getBoundingClientRect()
  if (width) seek((event.clientX - left) / width * props.duration)
}

function start(event: PointerEvent) {
  if (!event.isPrimary || event.button !== 0 || drag.value) return
  const slider = event.currentTarget as HTMLElement
  slider.setPointerCapture(event.pointerId)
  drag.value = { id: event.pointerId, resume: !props.video.paused }
  props.video.pause()
  move(event)
}

function finish(event: PointerEvent) {
  if (event.pointerId !== drag.value?.id) return
  const { resume } = drag.value
  drag.value = undefined
  if (resume) emit('resume')
}
</script>

<template>
  <!-- Координату считаем по всей ширине кадра. У системного ползунка
       рабочая область короче на ширину бегунка и зависит от браузера. -->
  <div class="seek" data-feed-control :class="{ dragging: drag }" :style="{ '--progress': progress }"
    @touchstart.prevent @pointerdown="start" @pointermove="move" @lostpointercapture="finish">
    <input type="range" min="0" :max="duration" step="any" :value="time"
      aria-label="Перемотка" :aria-valuetext="clock(time) + ' из ' + clock(duration)"
      @input="seek(($event.target as HTMLInputElement).valueAsNumber)"
      @keydown.home.prevent="seek(0)" @keydown.end.prevent="seek(duration)"
      @keydown.left.prevent="seek(time - 5)" @keydown.right.prevent="seek(time + 5)">
    <div class="track" />
    <span v-if="drag || paused" aria-hidden="true">{{ clock(time) }} / {{ clock(duration) }}</span>
  </div>
</template>

<style scoped>
.seek {
  position: absolute;
  inset: auto 0 0;
  height: var(--sp-seek-height, 32px);
  color: var(--sorach-orange);
  cursor: ew-resize;
  touch-action: none;
  user-select: none;
}

.seek > * {
  pointer-events: none;
}

input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
}

.track {
  position: absolute;
  inset: auto 0 0;
  height: 0.1875rem;
  transition: height 120ms;
}

/* Скругляем полосу по углам кадра, оставляя бегунок за его границей. */
.track::before {
  content: '';
  display: block;
  height: 100%;
  background: linear-gradient(to right, currentColor var(--progress), #ffffff66 var(--progress));
  box-shadow: 0 -1px 3px #0005;
  clip-path: inset(calc(-1 * var(--sp-radius)) 0 0 round 0 0 var(--sp-radius) var(--sp-radius));
}

.track::after {
  --radius: 0.5rem;
  content: '';
  position: absolute;
  left: clamp(var(--radius), var(--progress), 100% - var(--radius));
  top: 50%;
  translate: -50% -50%;
  width: calc(2 * var(--radius));
  aspect-ratio: 1;
  border-radius: 50%;
  background: currentColor;
  opacity: 0;
  transition: opacity 120ms;
}

.seek:is(.dragging, :focus-within) .track {
  height: 0.5rem;
}

.seek:is(.dragging, :focus-within) .track::after {
  opacity: 1;
  pointer-events: auto;
}

@media (hover: hover) {
  .seek:hover .track {
    height: 0.5rem;
  }

  .seek:hover .track::after {
    opacity: 1;
    pointer-events: auto;
  }
}

span {
  position: absolute;
  left: 50%;
  bottom: 1rem;
  translate: -50% 0;
  padding: 0.25em 0.6em;
  border-radius: 0.5em;
  background: var(--sorach-media-panel);
  color: white;
  font-size: 0.8125rem;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

/* Оставляем над временем место для последней строки тегов. */
.sp[data-caption='overlay'] span {
  top: -0.125rem;
  bottom: auto;
  padding-block: 0.125em;
  line-height: 1.2;
}
</style>
