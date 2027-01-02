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
    return options.includes(this.selector) || (this.selector === '.clip-play' && options.includes('button'))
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
  const gestures = createFeedGestures(direction => moves.push(direction), () => false)
  const finger = { identifier: 1, clientX: 100, clientY: 300 }
  for (const selector of ['.seek', 'input', 'button', '.clip-play']) {
    gestures.startSwipe({
      type: 'touchstart',
      touches: [finger],
      composedPath: () => [new FocusedElement(selector)],
    })
    gestures.endSwipe({ touches: [], changedTouches: [{ ...finger, clientY: 150 }] })
  }
  assert.deepEqual(moves, [1])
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
  wheel('.seek', 0)
  wheel('.clip-play', 50)
  assert.deepEqual(moves, [])
  wheel('.clip-play', 300)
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

  matches.set('.sorach-feed video', { webkitDisplayingFullscreen: true })
  assert.equal(press(gestures, 'ArrowDown'), false)
  matches.clear()

  matches.set('dialog[open], .theme-picker [aria-expanded="true"]', {})
  assert.equal(press(gestures, 'ArrowDown'), false)
  matches.clear()

  blocked = true
  assert.equal(press(gestures, 'ArrowDown'), false)
})
