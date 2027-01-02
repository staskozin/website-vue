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
      assert.equal(result.actionsPosition, 'overlay')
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
  assert.equal(result.actionsPosition, 'below')
  assert.equal(result.captionX, 12)
  assert.equal(result.actionsX + result.actionsWidth, 390 - 12)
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

test('keeps both arrows inside a landscape video in a tall window', () => {
  for (const actionCount of [2, 3]) {
    const actionsHeight = actionCount * 48 + (actionCount - 1) * 12
    const { video, overlayNavCenter, actionsBottom } = layout({
      containerWidth: 859, containerHeight: 1223, videoWidth: 1280, videoHeight: 704,
      actionCount, actionsHeight,
    })
    const halfNav = (2 * 46 + 10) / 2
    const actionsTop = 1223 - actionsBottom - actionsHeight
    assert.ok(overlayNavCenter - halfNav > video.y)
    assert.ok(overlayNavCenter + halfNav < actionsTop)
    assert.equal(overlayNavCenter, (video.y + actionsTop) / 2)
  }
})

test('uses the full left gutter between the caption insets on wide screens', () => {
  const wide = layout({ containerWidth: 2512, containerHeight: 1280 })
  assert.equal(wide.captionPosition, 'left')
  assert.equal(wide.captionX, 20)
  assert.equal(wide.captionWidth, wide.video.x - 40)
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
            assert.ok(result.captionX >= video.x + 12 - eps)
          }
          if (result.actionsPosition === 'overlay') {
            assert.ok(result.actionsX >= video.x + 12 - eps)
            assert.ok(result.actionsX + result.actionsWidth <= video.x + video.width - 12 + eps)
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
            const overlay = bottom + Math.min(56, video.height / 3)
            assert.equal(result.captionBottom, result.captionPosition === 'left' ? bottom : overlay)
            assert.equal(result.actionsBottom, result.actionsPosition === 'right' ? bottom : overlay)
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
