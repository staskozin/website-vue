import type { Ref } from 'vue'
import { mediaUrl, type SorachVideo } from '../../shared/sorach/collection'
import { readBrowserValue, writeBrowserValue, type SorachDialog } from '../../shared/sorach/browser-state'

export type ClipPresentation = { clip: SorachVideo | undefined; presentation: number }

function initialPlayback() {
  return {
    paused: true,
    hasPlayed: false,
    frameReady: false,
    duration: 0,
    videoWidth: 0,
    videoHeight: 0,
    indicator: undefined as 'play' | 'pause' | undefined,
    idle: false,
    resumeAfterDialog: false,
  }
}

export function useClipPlayback(
  props: ClipPresentation,
  video: Readonly<Ref<HTMLVideoElement | null>>,
  dialog: Ref<SorachDialog | null>,
  emit: {
    (event: 'played', id: number): void
    (event: 'failed', id: number): void
  },
) {
  const state = reactive(initialPlayback())
  const volume = ref(1)
  const muted = ref(false)
  const src = computed(() => props.clip && mediaUrl(props.clip.file))
  let active = true
  let playbackRequest = 0
  let idleTimer: ReturnType<typeof setTimeout> | undefined

  function awake() {
    if (!active) return
    clearTimeout(idleTimer)
    state.idle = false
    if (video.value && !video.value.paused && !dialog.value) {
      idleTimer = setTimeout(() => { state.idle = true }, 1800)
    }
  }

  function captureSound(element: HTMLVideoElement) {
    volume.value = element.volume
    muted.value = element.muted
  }

  function rememberSound() {
    const element = video.value
    if (!element || !active) return
    if (element.volume !== volume.value) writeBrowserValue('volume', element.volume)
    if (element.muted !== muted.value) writeBrowserValue('muted', element.muted)
    captureSound(element)
  }

  function restoreSound(element: HTMLVideoElement) {
    const saved = readBrowserValue('volume')
    element.volume = typeof saved === 'number' && saved >= 0 && saved <= 1 ? saved : 0.5
    element.muted = readBrowserValue('muted') === true

    // volumechange приходит асинхронно и читает уже установленные значения.
    captureSound(element)
  }

  function coverDimensions(width: number, height: number) {
    if (video.value?.videoWidth) return
    state.videoWidth = width
    state.videoHeight = height
  }

  function readMetadata() {
    if (!active || !video.value) return
    if (video.value.videoWidth && video.value.videoHeight) {
      state.videoWidth = video.value.videoWidth
      state.videoHeight = video.value.videoHeight
    }
    if (video.value.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) state.frameReady = true
    state.duration = Number.isFinite(video.value.duration) ? video.value.duration : 0
  }

  function playing() {
    const element = video.value
    if (!active || !props.clip || !element || element.paused) return
    if (element.readyState < HTMLMediaElement.HAVE_FUTURE_DATA) return
    if (dialog.value) {
      element.pause()
      return
    }
    state.paused = false
    state.frameReady = true
    if (!state.hasPlayed) {
      state.hasPlayed = true
      emit('played', props.presentation)
    }
    awake()
  }

  function syncPlayback() {
    if (!active || !props.clip || dialog.value) video.value?.pause()
    state.paused = video.value?.paused ?? true
    awake()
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
      state.paused = element.paused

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

  function resume() {
    if (video.value && active && props.clip && !dialog.value) void play(video.value)
  }

  function togglePlayback() {
    const element = video.value
    if (!element || !props.clip || dialog.value) return
    if (element.paused) {
      state.indicator = 'play'
      resume()
    } else {
      state.indicator = 'pause'
      playbackRequest++
      element.pause()
    }
  }

  watch(dialog, (opened, previous) => {
    const element = video.value
    if (!element || !active) return
    if (opened && !previous) {
      state.resumeAfterDialog = state.hasPlayed && !element.paused && !element.ended
      playbackRequest++
      element.pause()
      awake()
    } else if (!opened && previous && state.resumeAfterDialog) {
      state.resumeAfterDialog = false
      void play(element)
    }
  }, { flush: 'sync' })

  function startClip() {
    const element = video.value
    if (!element || !props.clip) return
    readMetadata()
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

  onMounted(startClip)

  function stopClip() {
    // При быстром свайпе volumechange мог ещё не прийти. Читаем звук до смены src.
    rememberSound()
    playbackRequest++
    clearTimeout(idleTimer)
    video.value?.pause()
  }

  const clipSources = [src, () => props.presentation] as const
  watch(clipSources, () => {
    stopClip()
    Object.assign(state, initialPlayback())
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
  })

  return {
    ...toRefs(state), src, volume, muted,
    awake, coverDimensions, readMetadata, playing, syncPlayback,
    rememberSound, failed, togglePlayback, resume,
  }
}
