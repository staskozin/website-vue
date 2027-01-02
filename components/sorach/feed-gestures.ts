type Direction = -1 | 1
type FullscreenVideo = HTMLVideoElement & { webkitDisplayingFullscreen?: boolean }

const WHEEL_IDLE_MS = 180
const WHEEL_DISTANCE = 24
const DRAG_START = 8
const SWIPE_DISTANCE = 48

function ignoresFeedGesture(event: MouseEvent | TouchEvent) {
  return event.composedPath().some((target) => {
    if (target instanceof HTMLVideoElement) {
      return (target as FullscreenVideo).webkitDisplayingFullscreen
    }

    if (!(target instanceof HTMLElement) || target.matches('[data-feed-play]')) return false
    return (target.matches('[data-feed-scroll]') && target.scrollHeight > target.clientHeight)
      || target.matches('[data-feed-control], input')
      || (event.type === 'touchstart' && target.matches('button, a[href], select, textarea, [contenteditable]'))
  })
}

function ignoresFeedKey(event: KeyboardEvent) {
  if (
    document.fullscreenElement
    || document.querySelector<FullscreenVideo>('[data-feed] video')?.webkitDisplayingFullscreen
    || document.querySelector('dialog[open], [data-feed-menu][aria-expanded="true"]')
  ) return true

  return event.composedPath().some(target =>
    target instanceof HTMLElement && (
      target.isContentEditable
      || target.matches('input, textarea, select, [role="textbox"], [role="combobox"], [role="listbox"], [role="slider"]')
      || (target.matches('[data-feed-scroll]') && target.scrollHeight > target.clientHeight)
    ),
  )
}

export function createFeedGestures(
  move: (direction: Direction) => void,
  blocked: () => boolean,
  drag: (offset: number) => void = () => {},
) {
  let previousWheelTime = -Infinity
  let wheelX = 0
  let wheelY = 0
  let wheelHandled = false
  let wheelIgnored = false
  let swipe: { id: number; x: number; y: number; dragging: boolean } | undefined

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
      wheelIgnored = ignoresFeedGesture(event)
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
    if (swipe?.dragging) drag(0)
    swipe = undefined
  }

  function startSwipe(event: TouchEvent) {
    cancelSwipe()
    if (event.touches.length !== 1 || blocked() || document.fullscreenElement) return
    const touch = event.touches[0]
    if (!touch || ignoresFeedGesture(event)) return
    swipe = { id: touch.identifier, x: touch.clientX, y: touch.clientY, dragging: false }
  }

  function moveSwipe(event: TouchEvent) {
    if (!swipe) return
    const touch = event.touches[0]
    if (blocked() || document.fullscreenElement || event.touches.length !== 1
      || !touch || touch.identifier !== swipe.id) return cancelSwipe()

    const x = touch.clientX - swipe.x
    const y = touch.clientY - swipe.y
    if (!swipe.dragging) {
      if (Math.max(Math.abs(x), Math.abs(y)) < DRAG_START) return
      if (Math.abs(y) <= Math.abs(x) * 1.25) return cancelSwipe()
      swipe.dragging = true
    }
    if (event.cancelable) event.preventDefault()
    drag(y)
  }

  function endSwipe(event: TouchEvent) {
    const start = swipe
    if (!start || blocked() || document.fullscreenElement) return cancelSwipe()
    const touch = Array.from(event.changedTouches).find(({ identifier }) => identifier === start.id)
    if (!touch || event.touches.length) return cancelSwipe()
    const x = touch.clientX - start.x
    const y = touch.clientY - start.y
    const commit = Math.abs(y) >= SWIPE_DISTANCE && Math.abs(y) > Math.abs(x) * 1.25
    // Даже отменённое перетаскивание не должно нажимать кнопку паузы под пальцем.
    if ((start.dragging || commit) && event.cancelable) event.preventDefault()
    if (!commit) return cancelSwipe()
    swipe = undefined
    move(y < 0 ? 1 : -1)
  }

  return { keydown, wheel, startSwipe, moveSwipe, endSwipe, cancelSwipe }
}
