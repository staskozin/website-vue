export const SORACH_PATH = '/sorach'
export const SORACH_MEDIA_PATH = '/sorach-media/'
export const SORACH_COLLECTION_URL = SORACH_MEDIA_PATH + 'videos.json'
export const SORACH_COVER = '/images/sorach/cover.jpg'

export type SorachVideo = {
  file: string
  tags: string[]
  title?: string
  description?: string
}

export type DirectVideoResult =
  | { status: 'list-error' }
  | { status: 'empty'; videos: [] }
  | { status: 'unavailable'; videos: SorachVideo[] }
  | { status: 'video'; videos: SorachVideo[]; video: SorachVideo; jpeg?: boolean }

export type DirectVideoRequest = {
  pathname: string
  slug: string
  result: DirectVideoResult
}

function indexCollection(data: unknown) {
  if (!Array.isArray(data)) throw new TypeError('Expected an array of Sorach videos')

  const rows = data.map((row: unknown) => {
    if (!row || typeof row !== 'object') throw new TypeError('Invalid Sorach video')
    const { file, tags, title, description } = row as Record<string, unknown>
    if (
      typeof file !== 'string' ||
      !/^.+\.mp4$/i.test(file) ||
      /[\\\u0000-\u001f]/u.test(file) ||
      file.split('/').some(segment => !segment || segment === '.' || segment === '..') ||
      !Array.isArray(tags) ||
      tags.some(tag => typeof tag !== 'string') ||
      (title !== undefined && typeof title !== 'string') ||
      (description !== undefined && typeof description !== 'string')
    ) {
      throw new TypeError('Invalid Sorach video')
    }
    return { file, tags, title, description } as SorachVideo
  })

  // Один адрес должен однозначно открывать один файл во всех точках входа.
  const bySlug = new Map<string, SorachVideo | null>()
  for (const video of rows) {
    const slug = videoSlug(video.file)
    if (!isReservedSlug(slug)) bySlug.set(slug, bySlug.has(slug) ? null : video)
  }
  const videos = [...bySlug.values()].filter(video => video !== null)
  return { videos, bySlug, empty: rows.length === 0 }
}

export function readCollection(data: unknown) {
  const { videos, empty } = indexCollection(data)
  if (!empty && !videos.length) throw new TypeError('No addressable Sorach videos')
  return videos
}

export function resolveDirectVideo(data: unknown, slug: string): DirectVideoResult {
  const { videos, bySlug, empty } = indexCollection(data)
  if (empty) return { status: 'empty', videos: [] }
  const video = bySlug.get(slug)
  return video ? { status: 'video', videos, video } : { status: 'unavailable', videos }
}

function withoutExtension(path: string) {
  return path.slice(0, path.lastIndexOf('.'))
}

export function videoSlug(file: string) {
  return withoutExtension(file.slice(file.lastIndexOf('/') + 1))
}

export function isReservedSlug(slug: string) {
  return !slug || slug.toLowerCase() === 'catalog' || slug === '.' || slug === '..'
}

export function videoPath(file: string) {
  return SORACH_PATH + '/' + encodeURIComponent(videoSlug(file))
}

export function mediaUrl(file: string) {
  return SORACH_MEDIA_PATH + file.split('/').map(encodeURIComponent).join('/')
}

export function coverPath(file: string, format: 'jpg' | 'webp') {
  return withoutExtension(file) + '.' + format
}

export function getRandomVideo(
  videos: SorachVideo[], watched: string[], exclude?: string, random = Math.random,
) {
  const watchedFiles = new Set(watched)
  const available = videos.filter(video => !watchedFiles.has(video.file))
  const otherVideos = available.filter(video => video.file !== exclude)
  const pool = otherVideos.length ? otherVideos : available
  return pool.length ? pool[Math.floor(random() * pool.length)] : undefined
}

export function addWatched(watched: string[], file: string) {
  return [...watched.filter(previous => previous !== file), file]
}
