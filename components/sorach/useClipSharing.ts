import { videoPath } from '../../shared/sorach/collection'
import type { ClipPresentation } from './useClipPlayback'

export function useClipSharing(props: ClipPresentation) {
  const copyMessage = ref('')
  const origin = ref(useRequestURL().origin)
  const coarsePointer = ref(false)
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
  let copyTimer: ReturnType<typeof setTimeout> | undefined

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
        if (error && typeof error === 'object' && 'name' in error && error.name === 'AbortError') return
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

  onMounted(() => {
    origin.value = window.location.origin
    pointer = window.matchMedia('(pointer: coarse) and (hover: none)')
    syncPointer()
    pointer.addEventListener('change', syncPointer)
  })

  function clearMessage() {
    clearTimeout(copyTimer)
    copyMessage.value = ''
  }

  watch([() => props.presentation, () => props.clip], clearMessage)
  onBeforeUnmount(() => {
    active = false
    clearMessage()
    pointer?.removeEventListener('change', syncPointer)
  })

  return { share, coarsePointer, useNativeShare, copyMessage }
}
