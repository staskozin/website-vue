import assert from 'node:assert/strict'
import test from 'node:test'
import { addWatched, getRandomVideo } from '../shared/sorach/collection.ts'
import { appendFeedVideo, createFeed, moveFeed } from '../shared/sorach/feed.ts'

const a = 'a.mp4'
const b = 'b.mp4'
const c = 'c.mp4'
const collection = [a, b, c].map(file => ({ file, tags: [] }))
const current = feed => feed.position === null ? undefined : feed.files[feed.position]

test('revisits positions without choosing again, starting from a direct link', () => {
  let feed = createFeed(a)
  const chosen = [b, c]
  const exclusions = []
  const choose = exclude => {
    exclusions.push(exclude)
    return chosen.shift()
  }

  assert.equal(moveFeed(feed, -1, choose), feed)
  for (const [direction, file] of [[1, b], [1, c], [-1, b], [1, c]]) {
    feed = moveFeed(feed, direction, choose)
    assert.equal(current(feed), file)
  }
  assert.deepEqual(exclusions, [a, b])
  assert.deepEqual(feed.files, [a, b, c])
})

test('excludes the skipped current video when alternatives exist and includes it again on the next choice', () => {
  for (const [fraction, next] of [[0, b], [0.99, c]]) {
    const choose = exclude => getRandomVideo(collection, [], exclude, () => fraction)?.file
    const feed = moveFeed(createFeed(a), 1, choose)
    assert.equal(current(feed), next)
  }

  const choose = exclude => getRandomVideo(collection, [], exclude, () => 0)?.file
  const feed = moveFeed(moveFeed(createFeed(a), 1, choose), 1, choose)
  assert.deepEqual(feed, { files: [a, b, a], position: 2 })

  const chooseOnlyA = exclude => getRandomVideo(collection, [b, c], exclude, () => 0)?.file
  assert.deepEqual(moveFeed(createFeed(a), 1, chooseOnlyA), { files: [a, a], position: 1 })
})

test('returns from the end screen and appends a new round to the same sequence', () => {
  let watched = [a, b, c]
  const choose = exclude => getRandomVideo(collection, watched, exclude, () => 0.99)?.file
  const last = { files: [a, b, c], position: 2 }
  const finished = moveFeed(last, 1, choose)
  assert.deepEqual(finished, { files: last.files, position: null })
  assert.deepEqual(moveFeed(finished, -1, choose), last)
  assert.equal(moveFeed(finished, 1, choose), finished)

  const lastWatched = watched.at(-1)
  watched = []
  const restarted = appendFeedVideo(finished, choose(lastWatched))
  assert.deepEqual(restarted, { files: [a, b, c, b], position: 3 })
  const previous = moveFeed(restarted, -1, choose)
  assert.equal(current(previous), c)
  watched = addWatched(watched, current(previous))
  assert.deepEqual(watched, [c])
  assert.deepEqual(moveFeed(previous, 1, choose), restarted)
})

test('cannot scroll back from an end screen opened with no positions', () => {
  const feed = createFeed()
  const choose = () => assert.fail('The end screen should not request a random video')
  assert.equal(moveFeed(feed, -1, choose), feed)
  assert.equal(moveFeed(feed, 1, choose), feed)
})

test('starts in the middle of a selection and keeps its positions when random videos are added', () => {
  const selection = Object.freeze([a, b, c])
  const start = { files: selection, position: 1 }
  const d = 'd.mp4'
  let choices = 0
  const choose = exclude => {
    assert.equal(exclude, c)
    choices++
    return d
  }

  assert.equal(current(moveFeed(start, -1, choose)), a)
  const lastSelected = moveFeed(start, 1, choose)
  assert.equal(current(lastSelected), c)
  const random = moveFeed(lastSelected, 1, choose)
  assert.equal(current(random), d)
  const back = moveFeed(random, -1, choose)
  assert.equal(current(back), c)
  assert.equal(current(moveFeed(back, 1, choose)), d)
  assert.equal(choices, 1)
  assert.deepEqual(selection, [a, b, c])
})
