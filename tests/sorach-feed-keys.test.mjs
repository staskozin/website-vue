import assert from 'node:assert/strict'
import test from 'node:test'
import { createFeedGestures } from '../components/sorach/feed-gestures.ts'
import { createFeed, moveFeed } from '../shared/sorach/feed.ts'

class FocusedElement {
  constructor(selector) {
    this.selector = selector
  }

  matches(selectors) {
    return selectors.split(', ').includes(this.selector)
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
  t.after(() => {
    delete globalThis.document
    delete globalThis.HTMLElement
  })
  return { document, matches }
}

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
