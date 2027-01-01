// Геометрия варианта B из прототипа. Контейнер уже учитывает шапку и внешние отступы.
export type PlayerLayoutInput = {
  containerWidth: number
  containerHeight: number
  videoWidth: number
  videoHeight: number
  actionCount: number
  captionHeight?: number
  actionsHeight?: number
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

export function calculatePlayerLayout({
  containerWidth: w,
  containerHeight: h,
  videoWidth,
  videoHeight,
  actionCount,
  captionHeight = 0,
  actionsHeight = 0,
}: PlayerLayoutInput) {
  if (![w, h, videoWidth, videoHeight].every(value => Number.isFinite(value) && value > 0)) {
    return null
  }

  const scale = Math.min(w / videoWidth, h / videoHeight)
  const width = videoWidth * scale
  const height = videoHeight * scale
  const gutter = Math.max(0, (w - width) / 2)
  const free = Math.max(0, h - height)
  const compact = w <= 650
  const phone = compact && h >= w
  const short = h <= 550
  const landscape = videoWidth > videoHeight
  const tiny = phone && w <= 355
  const size = tiny || (short && !phone) ? 38 : phone ? 42 : compact ? 44 : 48
  const pad = tiny ? 12 : phone || compact ? 16 : short ? 14 : clamp(w * 0.02, 16, 32)
  const horizontal = phone || short
  const actionGap = horizontal ? 6 : 12
  const actionsWidth = horizontal ? actionCount * size + (actionCount - 1) * actionGap : size
  const row = Math.max(captionHeight, actionsHeight, size)
  const bottomSpace = 12 + row + 12
  const below = phone && free >= bottomSpace
  const top = below ? Math.min(free / 2, free - bottomSpace) : free / 2

  const outside = !phone && gutter >= actionsWidth + 32
  const sideWidth = Math.min(340, gutter - 40)
  const left = !phone && sideWidth >= 180
  const reserve = outside ? 0 : actionsWidth + (horizontal ? 12 : 14)
  // В узком кадре используем свободное пространство по сторонам, чтобы текст
  // и кнопки оставались доступны даже при повороте телефона.
  const overlayWidth = Math.min(w, Math.max(width, 2 * pad + reserve + 100))
  const rowWidth = phone || below ? w : overlayWidth
  const rowX = (w - rowWidth) / 2
  const controlsSpace = Math.min(56, height / 3)
  const rowBottom = h - top - height + controlsSpace

  return {
    video: { x: gutter, y: top, width, height },
    captionPosition: below ? 'below' : left ? 'left' : 'overlay',
    actionsPosition: below ? 'below' : outside ? 'right' : 'overlay',
    captionWidth: left ? sideWidth : Math.max(0, rowWidth - 2 * pad - reserve),
    captionX: left ? gutter - sideWidth - 20 : rowX + pad,
    actionsX: outside ? gutter + width + 16 : rowX + rowWidth - pad - actionsWidth,
    actionsWidth,
    rowTop: below ? top + height + 12 : null,
    rowBottom: below ? null : rowBottom,
    captionMaxHeight: below ? h - top - height - 12 : h - rowBottom - 4,
    size,
    actionGap,
    horizontal,
    phone,
    tiny,
    autoHide: landscape,
  }
}
