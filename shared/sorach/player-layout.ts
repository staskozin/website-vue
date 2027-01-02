// Геометрия варианта B из прототипа. Контейнер уже учитывает шапку и внешние отступы.
export type PlayerLayoutInput = {
  containerWidth: number
  containerHeight: number
  videoWidth: number
  videoHeight: number
  actionCount: number
  phone?: boolean
  captionHeight?: number
  actionsHeight?: number
}

const seekHeight = 32
const overlayBottomInset = seekHeight + 4

export function calculatePlayerLayout({
  containerWidth: w,
  containerHeight: h,
  videoWidth,
  videoHeight,
  actionCount,
  phone = w < 667 && h >= w,
  captionHeight = 0,
  actionsHeight = 0,
}: PlayerLayoutInput) {
  if (![w, h, videoWidth, videoHeight].every(value => Number.isFinite(value) && value > 0)) {
    return null
  }

  // На телефоне обрезаем только избыток высоты через object-fit: cover.
  // Сам <video> остаётся в видимой области вместе с полосой перемотки.
  const width = phone ? w : Math.min(w, h * videoWidth / videoHeight)
  const height = Math.min(h, w * videoHeight / videoWidth)
  const gutter = Math.max(0, (w - width) / 2)
  const free = Math.max(0, h - height)
  const compact = phone || w <= 650
  const short = h <= 550
  const landscape = videoWidth > videoHeight
  const tiny = phone && w <= 355
  const size = tiny || (short && !phone) ? 38 : phone ? 42 : compact ? 44 : 48
  const rowHeight = Math.max(captionHeight, actionsHeight, size)
  const belowInset = 12
  const bottomSpace = rowHeight + 2 * belowInset
  const below = phone && free >= bottomSpace
  const top = below ? Math.min(free / 2, free - bottomSpace) : free / 2

  const pad = below || tiny ? belowInset : 16
  const above = phone && top >= size + 2 * pad
  // Отступы считаем от границ кадра. Если ряд не помещается вместе
  // с подписью, ставим кнопки в столбик, не расширяя слой за края видео.
  const innerWidth = width - 2 * pad
  const rowGap = 6
  const columnGap = 12
  const rowWidth = actionCount * size + (actionCount - 1) * rowGap
  // Справа в кадре по высоте должны поместиться полный экран,
  // две стрелки и кнопки действий, даже в высоком окне с широким видео.
  const columnCount = 1 + 2 + actionCount
  const columnHeight = columnCount * size + (columnCount - 1) * columnGap
  const fitsColumn = height - pad - overlayBottomInset >= columnHeight
  const horizontal = (phone || short || !fitsColumn) && (
    below || innerWidth >= 100 + 12 + rowWidth || (!phone && gutter >= rowWidth + 2 * pad)
  )
  const actionGap = horizontal ? rowGap : columnGap
  const actionsWidth = horizontal ? rowWidth : size
  const outside = !phone && gutter >= actionsWidth + 2 * pad
  const sideWidth = gutter - 2 * pad
  const left = !phone && sideWidth >= 180
  const reserve = outside ? 0 : actionsWidth + (horizontal ? 12 : 14)

  const videoBottom = h - top - height
  const overlayBottom = videoBottom + overlayBottomInset
  const captionBottom = left ? videoBottom : overlayBottom
  // Для стрелок хватает более узкого поля, чем для кнопок действий.
  // Внутри кадра центрируем их между верхней и нижней группами.
  const toolsBottom = above ? top : top + pad + size
  const actionsTop = h - overlayBottom - actionsHeight
  const overlayNavCenter = gutter < size + pad ? (toolsBottom + actionsTop) / 2 : null

  return {
    video: { x: gutter, y: top, width, height },
    overlayNavCenter,
    toolsPosition: above ? 'above' : 'overlay',
    captionPosition: below ? 'below' : left ? 'left' : 'overlay',
    actionsPosition: below ? 'below' : outside ? 'right' : 'overlay',
    captionWidth: left ? sideWidth : Math.max(0, innerWidth - reserve),
    captionX: left ? pad : gutter + pad,
    actionsX: outside ? gutter + width + pad : gutter + width - pad - actionsWidth,
    actionsWidth,
    rowTop: below ? top + height + pad : null,
    captionBottom: below ? null : captionBottom,
    actionsBottom: below ? null : outside ? videoBottom : overlayBottom,
    captionMaxHeight: below ? videoBottom - pad : left ? height : Math.max(0, h - captionBottom - toolsBottom - pad),
    pad,
    seekHeight,
    size,
    actionGap,
    horizontal,
    phone,
    tiny,
    autoHide: landscape,
  }
}
