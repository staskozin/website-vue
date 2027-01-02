import assert from 'node:assert/strict'
import test from 'node:test'
import { createMemoryHistory, createRouter } from 'vue-router'
import {
  catalogLocation,
  filterCatalog,
  findCatalogReturnFile,
  getCatalogTags,
  readCatalogFilters,
  sortCatalog,
} from '../shared/sorach/catalog.ts'
import { videoPath } from '../shared/sorach/collection.ts'

const cat = { file: '2.mp4', tags: ['коты'] }
const dog = { file: '10.mp4', tags: ['собаки'] }
const both = { file: '12.mp4', tags: ['коты', 'собаки'] }
const other = { file: '20.mp4', tags: ['музыка'] }
const collection = [both, other, cat, dog]

test('catalog sorts by file ID and keeps that order when tags match by OR', () => {
  const sorted = sortCatalog(collection)
  assert.deepEqual(sorted, [cat, dog, both, other])
  assert.deepEqual(collection, [both, other, cat, dog])
  assert.deepEqual(getCatalogTags(collection), ['коты', 'музыка', 'собаки'])
  const filters = readCatalogFilters({ tags: 'коты,собаки' })
  assert.deepEqual(filterCatalog(sorted, filters, new Set(), new Set([dog.file])), [cat, dog, both])
})

test('favorites intersect tag results and can leave an empty catalog', () => {
  const sorted = sortCatalog(collection)
  const filters = readCatalogFilters({ tags: 'коты,собаки', liked: '1' })
  assert.deepEqual(filterCatalog(sorted, filters, new Set([dog.file, both.file, other.file]), new Set()), [dog, both])
  assert.deepEqual(filterCatalog(sorted, filters, new Set(), new Set()), [])
  assert.deepEqual(filterCatalog(sorted, readCatalogFilters({ tags: 'другой тег' }), new Set(), new Set()), [])
})

test('hiding watched videos respects tags, favorites and the current viewing round', () => {
  const sorted = sortCatalog(collection)
  const watched = new Set([dog.file])
  const liked = new Set([dog.file, both.file, other.file])
  const unwatched = readCatalogFilters({ unwatched: '1' })
  assert.deepEqual(filterCatalog(sorted, unwatched, liked, watched), [cat, both, other])
  const combined = readCatalogFilters({ tags: 'коты,собаки', liked: '1', unwatched: '1' })
  assert.deepEqual(filterCatalog(sorted, combined, liked, watched), [both])
  watched.add(both.file)
  assert.deepEqual(filterCatalog(sorted, combined, liked, watched), [])
  watched.clear()
  assert.deepEqual(filterCatalog(sorted, combined, liked, watched), [dog, both])
})

test('Vue Router restores Cyrillic filters from the catalog address', () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/sorach/catalog', component: {} }],
  })
  const outgoing = router.resolve(catalogLocation(['коты', 'собаки'], true, true))
  assert.match(outgoing.fullPath, /%D0%BA/)
  const incoming = router.resolve(outgoing.fullPath)
  assert.deepEqual(readCatalogFilters(incoming.query), {
    selected: new Set(['коты', 'собаки']),
    likedOnly: true,
    hideWatched: true,
  })
  assert.equal(router.resolve(catalogLocation()).fullPath, '/sorach/catalog')
  assert.deepEqual(readCatalogFilters(router.resolve(catalogLocation(['коты'])).query), {
    selected: new Set(['коты']),
    likedOnly: false,
    hideWatched: false,
  })
})

test('catalog navigation encodes the selected name as one path segment', async () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/sorach/catalog', component: {} },
      { path: '/sorach/:name?', component: {} },
    ],
  })
  const file = 'папка/кот %2F?#.2.mp4'
  await router.push(catalogLocation(['коты'], true))
  await router.push(videoPath(file))
  assert.equal(router.currentRoute.value.params.name, 'кот %2F?#.2')
  assert.deepEqual(router.currentRoute.value.query, {})
  assert.equal(router.currentRoute.value.hash, '')
})

test('returns to the current cover, or to the last available cover from the selection', () => {
  const sorted = sortCatalog(collection)
  const selection = [cat.file, dog.file, both.file]
  assert.equal(findCatalogReturnFile(sorted, sorted, selection, 1, dog.file), dog.file)
  assert.equal(findCatalogReturnFile(sorted, sorted, selection, 3, other.file), other.file)
  assert.equal(findCatalogReturnFile(sorted, [cat, dog], selection, 3, other.file), dog.file)
  assert.equal(findCatalogReturnFile(sorted, [cat, dog], selection, null), dog.file)
})

test('an unliked cover yields to the next visible cover, then the previous, then an empty grid', () => {
  const sorted = sortCatalog(collection)
  const selection = [cat.file, dog.file, both.file]
  assert.equal(findCatalogReturnFile(sorted, [cat, both], selection, 1, dog.file), both.file)
  assert.equal(findCatalogReturnFile(sorted, [cat, dog], selection, 2, both.file), dog.file)
  assert.equal(findCatalogReturnFile(sorted, [], [dog.file], 0, dog.file), undefined)
})
