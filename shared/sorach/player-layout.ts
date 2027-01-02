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

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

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
  // Сам <video> остаётся в видимой области вместе со штатными контролами.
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
  const bottomSpace = 12 + rowHeight + 12
  const below = phone && free >= bottomSpace
  const top = below ? Math.min(free / 2, free - bottomSpace) : free / 2

  const overlayPad = tiny ? 12 : compact ? 16 : short ? 14 : clamp(w * 0.02, 16, 32)
  const pad = below ? 12 : overlayPad
  // Отступы считаем от границ кадра. Если ряд не помещается вместе
  // с подписью, ставим кнопки в столбик, не расширяя слой за края видео.
  const innerWidth = width - 2 * pad
  const rowGap = 6
  const rowWidth = actionCount * size + (actionCount - 1) * rowGap
  const horizontal = (phone || short) && (
    below || innerWidth >= 100 + 12 + rowWidth || (!phone && gutter >= rowWidth + 32)
  )
  const actionGap = horizontal ? rowGap : 12
  const actionsWidth = horizontal ? rowWidth : size
  const outside = !phone && gutter >= actionsWidth + 32
  const sideInset = 20
  const sideWidth = gutter - 2 * sideInset
  const left = !phone && sideWidth >= 180
  const reserve = outside ? 0 : actionsWidth + (horizontal ? 12 : 14)

  const videoBottom = h - top - height
  // Место для штатных контролов нужно только элементам поверх видео.
  const overlayBottom = videoBottom + Math.min(56, height / 3)
  const captionBottom = left ? videoBottom : overlayBottom
  // Для стрелок хватает более узкого поля, чем для кнопок действий.
  // Внутри кадра центрируем их в свободном месте над кнопками.
  const actionsTop = h - overlayBottom - actionsHeight
  const overlayNavCenter = gutter < 54 ? (top + actionsTop) / 2 : null

  return {
    video: { x: gutter, y: top, width, height },
    overlayNavCenter,
    captionPosition: below ? 'below' : left ? 'left' : 'overlay',
    actionsPosition: below ? 'below' : outside ? 'right' : 'overlay',
    captionWidth: left ? sideWidth : Math.max(0, innerWidth - reserve),
    captionX: left ? sideInset : gutter + pad,
    actionsX: outside ? gutter + width + 16 : gutter + width - pad - actionsWidth,
    actionsWidth,
    rowTop: below ? top + height + 12 : null,
    captionBottom: below ? null : captionBottom,
    actionsBottom: below ? null : outside ? videoBottom : overlayBottom,
    captionMaxHeight: below ? videoBottom - 12 : h - captionBottom - 4,
    size,
    actionGap,
    horizontal,
    phone,
    tiny,
    autoHide: landscape,
  }
}
