import { calculatePlayerLayout, type PlayerLayoutInput } from '../../shared/sorach/player-layout'

type Source = Pick<PlayerLayoutInput, 'videoWidth' | 'videoHeight' | 'actionCount'>
type Layout = NonNullable<ReturnType<typeof calculatePlayerLayout>>

export type NavigationLayout = {
  size: number
  right: number
  center: number | null
  autoHide: boolean
}

function applyPlayerLayout(root: HTMLElement, layout: Layout) {
  const { video } = layout
  const variables = {
    'video-x': video.x,
    'video-y': video.y,
    'video-w': video.width,
    'video-h': video.height,
    'text-x': layout.captionX,
    'text-w': layout.captionWidth,
    'text-max-h': layout.captionMaxHeight,
    'actions-x': layout.actionsX,
    size: layout.size,
    inset: layout.pad,
    'seek-height': layout.seekHeight,
    'action-gap': layout.actionGap,
    'row-top': layout.rowTop,
    'text-bottom': layout.captionBottom,
    'actions-bottom': layout.actionsBottom,
  }
  for (const [key, value] of Object.entries(variables)) {
    const name = '--sp-' + key
    const css = value === null ? 'auto' : value + 'px'
    if (root.style.getPropertyValue(name) !== css) root.style.setProperty(name, css)
  }

  root.dataset.tools = layout.toolsPosition
  root.dataset.caption = layout.captionPosition
  root.dataset.actions = layout.actionsPosition
  root.classList.toggle('sp-horizontal', layout.horizontal)
  root.classList.toggle('sp-phone', layout.phone)
  root.classList.toggle('sp-tiny', layout.tiny)
  root.classList.toggle('sp-auto-hide', layout.autoHide)
}

export function createPlayerLayout(
  root: HTMLElement,
  caption: HTMLElement,
  actions: HTMLElement,
  readSource: () => Source,
  setNavigation: (layout: NavigationLayout) => void,
) {
  let measured = false

  function update() {
    const { width, height } = root.getBoundingClientRect()
    const input = {
      ...readSource(),
      containerWidth: width,
      containerHeight: height,
      phone: getComputedStyle(root).getPropertyValue('--sorach-full-width').trim() === '1',
    }

    // Подставляем размеры области до получения метаданных. Видеокадр
    // сохраняет собственные пропорции благодаря object-fit.
    const hasDimensions = input.videoWidth > 0 && input.videoHeight > 0
    if (!hasDimensions) {
      input.videoWidth = width
      input.videoHeight = height
    }

    // Ширина подписи определяет её переносы и нужное место под кадром.
    const candidate = calculatePlayerLayout(input)
    if (!candidate) return
    applyPlayerLayout(root, candidate)
    const result = calculatePlayerLayout({
      ...input,
      captionHeight: caption.scrollHeight,
      actionsHeight: actions.getBoundingClientRect().height,
    })
    if (!result) return
    applyPlayerLayout(root, result)

    // Стрелки остаются на месте, пока обложка или видео не дадут реальные
    // пропорции. Временная раскладка на всю область сдвинула бы их внутрь кадра.
    if (!hasDimensions && measured) return
    measured = hasDimensions
    setNavigation({
      size: result.size,
      right: width - result.actionsX - result.actionsWidth,
      center: hasDimensions ? result.overlayNavCenter : null,
      autoHide: result.autoHide,
    })
  }

  const observer = new ResizeObserver(update)
  for (const element of [root, caption, actions]) {
    observer.observe(element, { box: 'border-box' })
  }
  update()
  return {
    update,
    destroy: () => observer.disconnect(),
  }
}
