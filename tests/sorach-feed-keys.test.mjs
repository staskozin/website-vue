import assert from 'node:assert/strict'
import test from 'node:test'
import { createFeedGestures } from '../components/sorach/feed-gestures.ts'
import { createFeed, moveFeed } from '../shared/sorach/feed.ts'

class FocusedElement {
  constructor(selector) {
    this.selector = selector
  }

  matches(selectors) {
    const options = selectors.split(', ')
    return options.includes(this.selector) || (this.selector === '[data-feed-play]' && options.includes('button'))
  }
}

function fakePage(t) {
  const matches = new Map()
  const document = {
    fullscreenElement: null,
    querySelector: selector => matches.get(selector) ?? null,
  }
  globalThis.document = document
  globalThis.HTMLElement = FocusedElement
  globalThis.HTMLVideoElement = class extends FocusedElement {}
  t.after(() => {
    delete globalThis.document
    delete globalThis.HTMLElement
    delete globalThis.HTMLVideoElement
  })
  return { document, matches }
}

test('allows swipes on the play surface but keeps seeking and volume gestures in the player', t => {
  fakePage(t)
  const moves = []
  const offsets = []
  const gestures = createFeedGestures(direction => moves.push(direction), () => false, y => offsets.push(y))
  const finger = { identifier: 1, clientX: 100, clientY: 300 }
  for (const selector of ['[data-feed-control]', 'input', 'button', '[data-feed-play]']) {
    gestures.startSwipe({
      type: 'touchstart',
      touches: [finger],
      composedPath: () => [new FocusedElement(selector)],
    })
    const end = { ...finger, clientY: 150 }
    gestures.moveSwipe({ touches: [end] })
    gestures.endSwipe({ touches: [], changedTouches: [end] })
  }
  assert.deepEqual(offsets, [-150])
  assert.deepEqual(moves, [1])
})

function swipeFixture(t) {
  const { document } = fakePage(t)
  const events = []
  const gestures = createFeedGestures(
    direction => events.push(['move', direction]),
    () => false,
    offset => events.push(['drag', offset]),
  )
  function touch(type, y, x = 0, id = 1) {
    const finger = { identifier: id, clientX: 100 + x, clientY: 400 + y }
    let prevented = false
    gestures[type + 'Swipe']({
      type: 'touch' + type,
      touches: type === 'end' ? [] : [finger],
      changedTouches: [finger],
      composedPath: () => [new FocusedElement('[data-feed-play]')],
      cancelable: true,
      preventDefault() { prevented = true },
    })
    return prevented
  }
  touch('start', 0)
  return { document, gestures, events, touch }
}

test('follows a vertical drag in both directions and switches once on release', t => {
  const { events, touch } = swipeFixture(t)
  assert.equal(touch('move', -4), false)
  assert.equal(touch('move', -112), true)
  touch('move', 78)
  assert.deepEqual(events, [['drag', -112], ['drag', 78]])
  assert.equal(touch('end', 78), true)
  touch('end', 78)
  assert.deepEqual(events.at(-1), ['move', -1])
  assert.equal(events.length, 3)
})

test('returns a short drag without a pause click and leaves a tap alone', t => {
  const { events, touch } = swipeFixture(t)
  touch('move', -30)
  assert.equal(touch('end', -30), true)
  touch('start', 0)
  assert.equal(touch('end', 1), false)
  assert.deepEqual(events, [['drag', -30], ['drag', 0]])
})

test('cancels a drag on touchcancel, finger changes and fullscreen', t => {
  const { events, touch, gestures, document } = swipeFixture(t)
  touch('move', 90)
  gestures.cancelSwipe()
  touch('end', 90)
  touch('start', 0)
  touch('move', -90)
  touch('move', -110, 0, 2)
  touch('end', -110)
  touch('start', 0)
  touch('move', 80)
  document.fullscreenElement = {}
  touch('end', 80)
  assert.deepEqual(events, [90, 0, -90, 0, 80, 0].map(y => ['drag', y]))
})

test('a horizontal gesture stays out of the feed even if it ends vertically', t => {
  const { events, touch } = swipeFixture(t)
  assert.equal(touch('move', 10, 60), false)
  touch('move', 160)
  touch('end', 180)
  assert.deepEqual(events, [])
})

test('ignores a wheel gesture starting over the timeline, including its inertia', t => {
  fakePage(t)
  const moves = []
  const gestures = createFeedGestures(direction => moves.push(direction), () => false)
  function wheel(selector, timeStamp) {
    gestures.wheel({
      type: 'wheel', timeStamp, deltaMode: 0, deltaX: 0, deltaY: 70,
      composedPath: () => [new FocusedElement(selector)],
    })
  }
  wheel('[data-feed-control]', 0)
  wheel('[data-feed-play]', 50)
  assert.deepEqual(moves, [])
  wheel('[data-feed-play]', 300)
  assert.deepEqual(moves, [1])
})

function press(gestures, key, properties = {}, target = new FocusedElement('video')) {
  let prevented = false
  gestures.keydown({
    key,
    composedPath: () => [target],
    preventDefault: () => { prevented = true },
    ...properties,
  })
  return prevented
}

test('moves down and up with focus on the player, including up from the end screen', t => {
  fakePage(t)
  let feed = createFeed('a.mp4')
  const gestures = createFeedGestures(direction => {
    feed = moveFeed(feed, direction, () => feed.files.length === 1 ? 'b.mp4' : undefined)
  }, () => false)

  assert.equal(press(gestures, 'ArrowDown'), true)
  assert.deepEqual(feed, { files: ['a.mp4', 'b.mp4'], position: 1 })
  assert.equal(press(gestures, 'ArrowDown', { repeat: true }), true)
  assert.equal(feed.position, 1)
  assert.equal(press(gestures, 'ArrowDown'), true)
  assert.equal(feed.position, null)
  assert.equal(press(gestures, 'ArrowUp', {}, new FocusedElement('body')), true)
  assert.equal(feed.position, 1)
})

test('leaves playback keys, modifiers, composition and editing controls alone', t => {
  fakePage(t)
  const gestures = createFeedGestures(() => assert.fail('Unexpected feed movement'), () => false)

  for (const key of ['ArrowLeft', 'ArrowRight', ' ', 'Escape']) {
    assert.equal(press(gestures, key), false)
  }
  for (const property of ['altKey', 'ctrlKey', 'metaKey', 'shiftKey', 'defaultPrevented', 'isComposing']) {
    assert.equal(press(gestures, 'ArrowDown', { [property]: true }), false)
  }
  for (const selector of ['input', 'textarea', 'select', '[role="slider"]']) {
    assert.equal(press(gestures, 'ArrowUp', {}, new FocusedElement(selector)), false)
  }
  const editable = Object.assign(new FocusedElement('div'), { isContentEditable: true })
  assert.equal(press(gestures, 'ArrowUp', {}, editable), false)
})

test('leaves arrow keys alone in fullscreen, a dialog and an expanded theme menu', t => {
  const { document, matches } = fakePage(t)
  let blocked = false
  const gestures = createFeedGestures(() => assert.fail('Unexpected feed movement'), () => blocked)

  document.fullscreenElement = {}
  assert.equal(press(gestures, 'ArrowDown'), false)
  document.fullscreenElement = null

  matches.set('[data-feed] video', { webkitDisplayingFullscreen: true })
  assert.equal(press(gestures, 'ArrowDown'), false)
  matches.clear()

  matches.set('dialog[open], [data-feed-menu][aria-expanded="true"]', {})
  assert.equal(press(gestures, 'ArrowDown'), false)
  matches.clear()

  blocked = true
  assert.equal(press(gestures, 'ArrowDown'), false)
})
