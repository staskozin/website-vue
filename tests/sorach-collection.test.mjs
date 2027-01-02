import assert from 'node:assert/strict'
import test from 'node:test'
import {
  addWatched,
  coverPath,
  resolveDirectVideo,
  getRandomVideo,
  mediaUrl,
  readCollection,
  videoPath,
} from '../shared/sorach/collection.ts'
import { linkifyDescription } from '../shared/sorach/description.ts'

const cat = { file: 'архив/кот 100%.2.mp4', tags: ['коты'] }
const dog = { file: 'dog.mp4', tags: ['собаки'] }
const catalog = { file: 'archive/catalog.mp4', tags: [] }

test('encodes paths by segment and keeps dots and folders in the cover name', () => {
  assert.equal(coverPath(cat.file, 'jpg'), 'архив/кот 100%.2.jpg')
  assert.equal(coverPath(cat.file, 'webp'), 'архив/кот 100%.2.webp')
  assert.equal(mediaUrl(cat.file), '/sorach-media/%D0%B0%D1%80%D1%85%D0%B8%D0%B2/%D0%BA%D0%BE%D1%82%20100%25.2.mp4')
  assert.equal(videoPath(cat.file), '/sorach/%D0%BA%D0%BE%D1%82%20100%25.2')
  assert.equal(resolveDirectVideo([cat], 'кот 100%.2').video.file, cat.file)
  assert.throws(() => readCollection([{ file: '../bad.mp4', tags: [] }]))
  assert.throws(() => readCollection([{ file: 'bad.mp4', tags: 'коты' }]))
})

test('starts a new round without repeating the last watched video when another is available', () => {
  assert.deepEqual(addWatched([cat.file, dog.file], cat.file), [dog.file, cat.file])
  assert.equal(getRandomVideo([cat, dog], [dog.file]), cat)
  assert.equal(getRandomVideo([cat, dog], [], dog.file), cat)
  assert.equal(getRandomVideo([dog], [], dog.file), dog)
  assert.equal(getRandomVideo([cat, dog], [cat.file, dog.file]), undefined)
})

test('linkifies several absolute URLs and preserves their original punctuation boundaries', () => {
  const text = 'Смотри (https://example.org/Topic_(film)?a=(1)&q=2#a),\n'
    + 'http://example.org/abc#last. <b>javascript:alert(1)</b>'
  const parts = linkifyDescription(text)
  assert.equal(parts.map(part => part.text).join(''), text)
  assert.deepEqual(parts.flatMap(part => part.href ? [part.href] : []), [
    'https://example.org/Topic_(film)?a=(1)&q=2#a',
    'http://example.org/abc#last',
  ])
  assert.deepEqual(linkifyDescription('https://[::1]/file'), [
    { text: 'https://[::1]/file', href: 'https://[::1]/file' },
  ])
  assert.deepEqual(linkifyDescription('javascript:alert(1) //example.org'), [
    { text: 'javascript:alert(1) //example.org' },
  ])
})

test('feed, catalog and direct links agree on duplicate and reserved names', () => {
  const duplicate = { ...cat, file: 'кот 100%.2.mp4' }
  const invalid = [cat, duplicate, catalog, { file: 'CATALOG.mp4', tags: [] }]
  const data = [...invalid, dog]
  assert.deepEqual(readCollection(data).map(v => v.file), [dog.file])
  assert.equal(resolveDirectVideo(data, 'кот 100%.2').status, 'unavailable')
  assert.equal(resolveDirectVideo(data, 'catalog').status, 'unavailable')
  assert.equal(resolveDirectVideo(invalid, 'кот 100%.2').status, 'unavailable')
  assert.deepEqual(resolveDirectVideo(data, 'dog').videos.map(v => v.file), [dog.file])
  assert.throws(() => readCollection(invalid))
  assert.deepEqual(readCollection([]), [])
})
