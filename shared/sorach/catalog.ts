import type { SorachVideo } from './collection'

const byName = new Intl.Collator('ru', { numeric: true })

export function sortCatalog(videos: SorachVideo[]) {
  return [...videos].sort((first, second) => byName.compare(first.file, second.file))
}

export function getCatalogTags(videos: SorachVideo[]) {
  return [...new Set(videos.flatMap(video => video.tags))].sort(byName.compare)
}

type QueryValue = string | null | (string | null)[]

function isEnabled(value: QueryValue | undefined) {
  return Array.isArray(value) ? value.includes('1') : value === '1'
}

export function readCatalogFilters(query: { tags?: QueryValue; liked?: QueryValue; unwatched?: QueryValue }) {
  const tags = Array.isArray(query.tags) ? query.tags : [query.tags]
  const selected = new Set(tags.flatMap(value => value?.split(',').filter(Boolean) ?? []))
  return { selected, likedOnly: isEnabled(query.liked), hideWatched: isEnabled(query.unwatched) }
}

export function catalogLocation(tags: Iterable<string> = [], likedOnly = false, hideWatched = false) {
  return {
    path: '/sorach/catalog',
    query: {
      tags: [...tags].join(',') || undefined,
      liked: likedOnly ? '1' : undefined,
      unwatched: hideWatched ? '1' : undefined,
    },
  }
}

export function filterCatalog(
  videos: SorachVideo[],
  { selected, likedOnly, hideWatched }: ReturnType<typeof readCatalogFilters>,
  liked: ReadonlySet<string>,
  watched: ReadonlySet<string>,
) {
  return videos.filter(video =>
    (!selected.size || video.tags.some(tag => selected.has(tag))) &&
    (!likedOnly || liked.has(video.file)) &&
    (!hideWatched || !watched.has(video.file)),
  )
}

export function findCatalogReturnFile(
  sorted: SorachVideo[],
  visible: SorachVideo[],
  selection: readonly string[],
  position: number | null,
  currentFile?: string,
) {
  const visibleFiles = new Set(visible.map(video => video.file))
  if (currentFile !== undefined && visibleFiles.has(currentFile)) return currentFile

  if (position === null || position >= selection.length) {
    return selection.findLast(file => visibleFiles.has(file))
  }

  const missingFile = selection[position]!
  const files = sorted.map(video => video.file)
  const index = files.indexOf(missingFile)
  if (index === -1) {
    return visible.find(video => byName.compare(video.file, missingFile) > 0)?.file ?? visible.at(-1)?.file
  }

  return files.slice(index + 1).find(file => visibleFiles.has(file)) ??
    files.slice(0, index).findLast(file => visibleFiles.has(file))
}
