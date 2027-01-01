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
  const horizontal = phone || short
  const actionGap = horizontal ? 6 : 12
  const actionsWidth = horizontal ? actionCount * size + (actionCount - 1) * actionGap : size
  const row = Math.max(captionHeight, actionsHeight, size)
  const bottomSpace = 12 + row + 12
  const below = phone && free >= bottomSpace
  const top = below ? Math.min(free / 2, free - bottomSpace) : free / 2

  const outside = !phone && gutter >= actionsWidth + 32
  const sideInset = 20
  const sideWidth = gutter - 2 * sideInset
  const left = !phone && sideWidth >= 180
  const reserve = outside ? 0 : actionsWidth + (horizontal ? 12 : 14)
  const overlayPad = tiny ? 12 : compact ? 16 : short ? 14 : clamp(w * 0.02, 16, 32)
  const pad = below ? 0 : overlayPad
  // В узком кадре используем свободное пространство по сторонам, чтобы текст
  // и кнопки оставались доступны даже при повороте телефона.
  const overlayWidth = Math.min(w, Math.max(width, 2 * pad + reserve + 100))
  const rowWidth = phone ? w : overlayWidth
  const rowX = (w - rowWidth) / 2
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
    captionWidth: left ? sideWidth : Math.max(0, rowWidth - 2 * pad - reserve),
    captionX: left ? sideInset : rowX + pad,
    actionsX: outside ? gutter + width + 16 : rowX + rowWidth - pad - actionsWidth,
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
