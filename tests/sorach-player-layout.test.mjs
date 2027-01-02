import assert from 'node:assert/strict'
import test from 'node:test'
import { calculatePlayerLayout } from '../shared/sorach/player-layout.ts'

const base = {
  containerWidth: 390,
  containerHeight: 844,
  videoWidth: 704,
  videoHeight: 1280,
  actionCount: 2,
  captionHeight: 48,
}
const layout = changes => calculatePlayerLayout({ ...base, ...changes })

test('uses the available room below a phone video before overlaying its captions', () => {
  assert.equal(layout().captionPosition, 'below')
  assert.equal(layout({ captionHeight: 120 }).captionPosition, 'overlay')
  assert.equal(layout({ containerHeight: 650 }).actionsPosition, 'overlay')
  assert.equal(layout({ videoWidth: 0 }), null)
  assert.equal(layout({ containerHeight: 0 }), null)
})

test('keeps the same insets from the video as mobile browser bars change height', () => {
  for (const containerHeight of [600, 618, 656, 700]) {
    for (const actionCount of [2, 3]) {
      const result = layout({ containerWidth: 393, containerHeight, actionCount })
      const { video, captionX, actionsX, actionsWidth } = result
      assert.deepEqual(video, { x: 0, y: 0, width: 393, height: containerHeight })
      assert.equal(result.toolsPosition, 'overlay')
      assert.equal(result.actionsPosition, 'overlay')
      assert.equal(result.pad, 16)
      assert.equal(result.size, 42)
      assert.equal(result.seekHeight, 32)
      assert.equal(result.captionBottom, result.seekHeight + 4)
      assert.equal(result.actionsBottom, result.captionBottom)
      assert.ok(Math.abs(captionX - video.x - 16) < 1e-6)
      assert.ok(Math.abs(video.x + video.width - actionsX - actionsWidth - 16) < 1e-6)
    }
  }
})

test('uses a column when three buttons would crowd the caption in a narrow video', () => {
  const result = layout({ containerWidth: 250, containerHeight: 440, actionCount: 3 })
  assert.equal(result.horizontal, false)
  assert.ok(result.captionWidth >= 100)
  assert.equal(result.captionX - result.video.x, 12)
  assert.equal(result.video.x + result.video.width - result.actionsX - result.actionsWidth, 12)
})

test('keeps a wide clip intact with space below it and insets from the screen', () => {
  const result = layout({ videoWidth: 1280, videoHeight: 720 })
  assert.equal(result.video.width, 390)
  assert.equal(result.video.height, 390 * 720 / 1280)
  assert.equal(result.toolsPosition, 'above')
  assert.equal(result.actionsPosition, 'below')
  assert.equal(result.captionX, 12)
  assert.equal(result.actionsX + result.actionsWidth, 390 - 12)
})

test('fits the sound and fullscreen buttons above the frame after reserving the caption row', () => {
  const square = { videoWidth: 390, videoHeight: 390, containerHeight: 528 }
  const exact = layout(square)
  assert.equal(exact.video.y, exact.size + 2 * exact.pad)
  assert.equal(exact.toolsPosition, 'above')
  assert.equal(exact.actionsPosition, 'below')

  const taller = layout({ ...square, captionHeight: 49 })
  assert.equal(taller.toolsPosition, 'overlay')
  assert.equal(taller.actionsPosition, 'below')
  assert.equal(layout({ ...square, phone: false }).toolsPosition, 'overlay')
})

test('uses viewport orientation even when the header makes the player shorter than its width', () => {
  const container = { containerWidth: 390, containerHeight: 370 }
  assert.equal(layout({ ...container, phone: true }).video.width, 390)
  const rotated = layout({ ...container, phone: false })
  assert.equal(rotated.video.width, 370 * 704 / 1280)
})

test('checks desktop gutters independently', () => {
  const wide = layout({ containerWidth: 1440, containerHeight: 900 })
  assert.equal(wide.captionPosition, 'left')
  assert.equal(wide.actionsPosition, 'right')
  assert.equal(wide.overlayNavCenter, null)
  const narrow = layout({ containerWidth: 720, containerHeight: 900 })
  assert.equal(narrow.captionPosition, 'overlay')
  assert.equal(narrow.actionsPosition, 'right')
})

test('centers both arrows between the fullscreen button and the actions in a tall window', () => {
  for (const actionCount of [2, 3]) {
    const actionsHeight = actionCount * 48 + (actionCount - 1) * 12
    const { video, overlayNavCenter, actionsBottom, size, pad } = layout({
      containerWidth: 859, containerHeight: 1223, videoWidth: 1280, videoHeight: 704,
      actionCount, actionsHeight,
    })
    const halfNav = (2 * size + 12) / 2
    const toolsBottom = video.y + pad + size
    const actionsTop = 1223 - actionsBottom - actionsHeight
    assert.ok(overlayNavCenter - halfNav > toolsBottom)
    assert.ok(overlayNavCenter + halfNav < actionsTop)
    assert.equal(overlayNavCenter, (toolsBottom + actionsTop) / 2)
  }
})

test('moves actions into a row when a short frame cannot fit a column with the arrows', () => {
  const result = layout({
    containerWidth: 652, containerHeight: 900, videoWidth: 1280, videoHeight: 704,
    actionCount: 3, actionsHeight: 48,
  })
  assert.equal(result.horizontal, true)
  const halfNav = result.size + 6
  assert.ok(result.overlayNavCenter - halfNav > result.video.y + result.pad + result.size)
  assert.ok(result.overlayNavCenter + halfNav < 900 - result.actionsBottom - result.size)
})

test('uses equal insets on both sides of the video on wide screens', () => {
  const wide = layout({ containerWidth: 2512, containerHeight: 1280 })
  assert.equal(wide.captionPosition, 'left')
  assert.equal(wide.pad, 16)
  assert.equal(wide.captionX, wide.pad)
  assert.equal(wide.captionWidth, wide.video.x - 2 * wide.pad)
  assert.equal(wide.actionsX, wide.video.x + wide.video.width + wide.pad)
})

test('fits the prototype formats and two or three buttons in the available area', () => {
  const sizes = [
    [704, 1280], [1280, 704], [576, 1048], [480, 872], [872, 480], [1792, 1024],
    [1024, 1792], [1280, 720], [352, 640], [720, 1280], [270, 432], [470, 854],
    [480, 710], [576, 1006], [576, 1024], [720, 1260], [874, 480], [880, 480],
    [1888, 1080],
  ]
  const screens = [
    [300, 440], [355, 565], [370, 720], [394, 780], [824, 325], [748, 960],
    [780, 520], [1004, 704], [1260, 650], [1346, 710], [1420, 835], [1900, 1020],
    [2540, 1010],
  ]
  for (const [containerWidth, containerHeight] of screens) {
    for (const [videoWidth, videoHeight] of sizes) {
      for (const actionCount of [2, 3]) {
        for (const captionHeight of [24, 48, 80, 120]) {
          const result = layout(Object.freeze({
            containerWidth,
            containerHeight,
            videoWidth,
            videoHeight,
            actionCount,
            captionHeight,
          }))
          const { video } = result
          const eps = 1e-6
          if (result.phone) {
            assert.equal(video.x, 0)
            assert.equal(video.width, containerWidth)
            assert.ok(Math.abs(video.height - Math.min(containerHeight, containerWidth * videoHeight / videoWidth)) < eps)
          } else {
            assert.ok(Math.abs(video.width / video.height - videoWidth / videoHeight) < eps)
          }
          assert.ok(video.x >= -eps && video.y >= -eps)
          assert.ok(video.y + video.height <= containerHeight + eps)
          assert.ok(video.x + video.width <= containerWidth + eps)
          assert.ok(Math.abs(video.width - containerWidth) < eps
            || Math.abs(video.height - containerHeight) < eps)
          assert.ok(result.captionX >= 0)
          assert.ok(result.actionsX + result.actionsWidth <= containerWidth + eps)
          assert.ok(result.captionX + result.captionWidth <= result.actionsX + eps)
          if (result.captionPosition === 'overlay') {
            assert.ok(Math.abs(result.captionX - video.x - result.pad) < eps)
          }
          if (result.actionsPosition === 'overlay') {
            assert.ok(result.actionsX >= video.x + 12 - eps)
            assert.ok(Math.abs(result.actionsX + result.actionsWidth - video.x - video.width + result.pad) < eps)
          }
          if (result.horizontal) {
            assert.equal(result.actionsWidth, actionCount * result.size + (actionCount - 1) * result.actionGap)
          }
          if (result.captionPosition === 'below') {
            assert.equal(result.captionX, 12)
            assert.equal(result.actionsX + result.actionsWidth, containerWidth - 12)
            assert.equal(result.captionBottom, null)
            assert.equal(result.actionsBottom, null)
            assert.ok(result.rowTop >= video.y + video.height)
            assert.ok(result.rowTop + captionHeight <= containerHeight + eps)
          } else {
            const bottom = containerHeight - video.y - video.height
            const overlayBottom = bottom + result.seekHeight + 4
            assert.equal(result.captionBottom, result.captionPosition === 'left' ? bottom : overlayBottom)
            assert.equal(result.actionsBottom, result.actionsPosition === 'right' ? bottom : overlayBottom)
          }
          if (result.captionPosition === 'left') {
            assert.ok(result.captionX + result.captionWidth < video.x)
          }
          if (result.actionsPosition === 'right') {
            assert.ok(result.actionsX > video.x + video.width)
          }
        }
      }
    }
  }
})
