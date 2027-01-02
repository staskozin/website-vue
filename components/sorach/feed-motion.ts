type Direction = -1 | 1

function stillFrame(video: HTMLVideoElement) {
  if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && video.videoWidth && video.videoHeight) {
    const canvas = document.createElement('canvas')
    const scale = Math.min(1, 1440 / Math.max(video.videoWidth, video.videoHeight))
    canvas.width = Math.round(video.videoWidth * scale)
    canvas.height = Math.round(video.videoHeight * scale)
    const context = canvas.getContext('2d')
    if (context) {
      try {
        context.drawImage(video, 0, 0, canvas.width, canvas.height)
        return canvas
      } catch {
        // Кадр уже недоступен. Для быстрого повторного свайпа хватит обложки.
      }
    }
  }
  return document.createElement('div')
}

// Копируем видимые подписи и кнопки вместе с текущим кадром. Даже временная
// копия <video src> могла бы начать ещё одну загрузку файла в Safari.
function snapshot(node: Node, video: HTMLVideoElement | null): Node {
  if (node === video) {
    const frame = stillFrame(video)
    frame.style.cssText = 'display:block;width:100%;height:100%;border-radius:var(--sp-radius)'
    frame.style.objectFit = getComputedStyle(video).objectFit
    return frame
  }
  if (!video || !node.contains(video)) return node.cloneNode(true)
  const copy = node.cloneNode(false)
  for (const child of node.childNodes) copy.appendChild(snapshot(child, video))
  return copy
}

export function createFeedMotion(track: HTMLElement, overlay: HTMLElement) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  let animation: Animation | undefined
  let fade: Animation | undefined
  let offset = 0

  function reset() {
    animation?.cancel()
    animation = undefined
    fade?.cancel()
    fade = undefined
    overlay.replaceChildren()
    track.style.removeProperty('transform')
    offset = 0
  }

  function animate(element: HTMLElement, destination: number, duration: number) {
    const current = element.animate([
      { transform: `translate3d(0, ${offset}px, 0)` },
      { transform: `translate3d(0, ${destination}%, 0)` },
    ], { duration, easing: 'cubic-bezier(.22,.72,.2,1)', fill: 'both' })
    animation = current
    current.onfinish = () => {
      if (animation === current) reset()
    }
    offset = 0
  }

  function drag(distance: number) {
    if (reduced.matches) return reset()
    if (animation) reset()
    const height = track.clientHeight
    offset = Math.max(-height, Math.min(height, distance))
    track.style.transform = `translate3d(0, ${offset}px, 0)`
  }

  function settle(direction?: Direction) {
    if (animation) reset()
    if (reduced.matches || !track.clientHeight) return reset()
    if (!direction) {
      if (offset) animate(track, 0, 180)
      else reset()
      return
    }

    // За непрозрачным слоем настоящий плеер уже на месте. Не откладываем
    // смену src и play() до конца анимации и не уводим новый ролик за экран.
    const copy = snapshot(track, track.querySelector('video')) as HTMLElement
    copy.style.removeProperty('transform')
    copy.style.setProperty('--sp-size', getComputedStyle(track).getPropertyValue('--sp-size'))
    overlay.replaceChildren(copy)
    track.style.removeProperty('transform')
    const remaining = 1 - Math.abs(offset) / track.clientHeight
    const duration = 140 + 160 * remaining
    animate(copy, -direction * 100, duration)
    // Обложка может отличаться от первого кадра. Совмещаем их в конце хода.
    fade = overlay.animate([{ opacity: 1 }, { opacity: 0 }], {
      delay: duration - 75, duration: 75, fill: 'forwards',
    })
  }

  return { drag, settle, reset }
}
