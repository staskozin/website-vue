type Direction = -1 | 1
type FullscreenVideo = HTMLVideoElement & { webkitDisplayingFullscreen?: boolean }

const WHEEL_IDLE_MS = 180
const WHEEL_DISTANCE = 24
const SWIPE_DISTANCE = 48

function ignoresFeedGesture(event: MouseEvent | TouchEvent, clientY: number) {
  return event.composedPath().some((target) => {
    if (target instanceof HTMLVideoElement) {
      if ((target as FullscreenVideo).webkitDisplayingFullscreen) {
        return true
      }
      // Браузер скрывает DOM штатных контролов. Оставляем ему область полосы
      // перемотки и кнопок у нижнего края видео.
      const { bottom, height } = target.getBoundingClientRect()
      return clientY >= bottom - Math.min(56, height / 2)
    }

    if (!(target instanceof HTMLElement)) return false
    return (target.matches('.sp-caption') && target.scrollHeight > target.clientHeight)
      || (event.type === 'touchstart' && target.matches('button, a[href], input, select, textarea, [contenteditable]'))
  })
}

function ignoresFeedKey(event: KeyboardEvent) {
  if (
    document.fullscreenElement
    || document.querySelector<FullscreenVideo>('.sorach-feed video')?.webkitDisplayingFullscreen
    || document.querySelector('dialog[open], .theme-picker [aria-expanded="true"]')
  ) return true

  return event.composedPath().some(target =>
    target instanceof HTMLElement && (
      target.isContentEditable
      || target.matches('input, textarea, select, [role="textbox"], [role="combobox"], [role="listbox"], [role="slider"]')
      || (target.matches('.sp-caption') && target.scrollHeight > target.clientHeight)
    ),
  )
}

export function createFeedGestures(move: (direction: Direction) => void, blocked: () => boolean) {
  let previousWheelTime = -Infinity
  let wheelX = 0
  let wheelY = 0
  let wheelHandled = false
  let wheelIgnored = false
  let swipe: { id: number; x: number; y: number } | undefined

  function keydown(event: KeyboardEvent) {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
    if (
      event.defaultPrevented || event.isComposing
      || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey
      || blocked() || ignoresFeedKey(event)
    ) return

    event.preventDefault()
    if (!event.repeat) move(event.key === 'ArrowUp' ? -1 : 1)
  }

  function wheel(event: WheelEvent) {
    if (event.ctrlKey || blocked() || document.fullscreenElement) return

    // В WheelEvent нет признака конца жеста. Считаем все события без
    // паузы одним жестом, в том числе его затухающую инерцию.
    if (event.timeStamp - previousWheelTime > WHEEL_IDLE_MS) {
      wheelX = 0
      wheelY = 0
      wheelHandled = false
      wheelIgnored = ignoresFeedGesture(event, event.clientY)
    }
    previousWheelTime = event.timeStamp
    if (wheelIgnored) return

    if (event.cancelable) event.preventDefault()
    if (wheelHandled) return

    const scale = event.deltaMode === 0 ? 1 : WHEEL_DISTANCE
    wheelX += event.deltaX * scale
    wheelY += event.deltaY * scale
    if (Math.abs(wheelX) >= WHEEL_DISTANCE && Math.abs(wheelX) >= Math.abs(wheelY)) {
      wheelHandled = true
    } else if (Math.abs(wheelY) >= WHEEL_DISTANCE && Math.abs(wheelY) > Math.abs(wheelX)) {
      wheelHandled = true
      move(wheelY < 0 ? -1 : 1)
    }
  }

  function cancelSwipe() {
    swipe = undefined
  }

  function startSwipe(event: TouchEvent) {
    cancelSwipe()
    if (event.touches.length !== 1 || blocked() || document.fullscreenElement) return
    const touch = event.touches[0]
    if (!touch || ignoresFeedGesture(event, touch.clientY)) return
    swipe = { id: touch.identifier, x: touch.clientX, y: touch.clientY }
  }

  function endSwipe(event: TouchEvent) {
    const start = swipe
    cancelSwipe()
    if (!start || blocked() || document.fullscreenElement) return
    const touch = Array.from(event.changedTouches).find(({ identifier }) => identifier === start.id)
    if (!touch || event.touches.length) return
    const x = touch.clientX - start.x
    const y = touch.clientY - start.y
    if (Math.abs(y) >= SWIPE_DISTANCE && Math.abs(y) > Math.abs(x) * 1.25) {
      if (event.cancelable) event.preventDefault()
      move(y < 0 ? 1 : -1)
    }
  }

  return { keydown, wheel, startSwipe, endSwipe, cancelSwipe }
}
