import { readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import {
  coverPath,
  findVideo,
  isReservedSlug,
  mediaUrl,
  readCollection,
  SORACH_COLLECTION_URL,
  type DirectVideoResult,
  type DirectVideoRequest,
} from '../../shared/sorach/collection'

function getSlug(pathname: string) {
  const match = /^\/sorach\/([^/]+)\/?$/.exec(pathname)
  if (!match?.[1]) return
  try {
    const slug = decodeURIComponent(match[1])
    if (!isReservedSlug(slug)) return slug
  } catch {
    return
  }
}

export default defineEventHandler(async (event) => {
  if (event.method !== 'GET' && event.method !== 'HEAD') return
  const { pathname } = getRequestURL(event)
  const slug = getSlug(pathname)
  if (!slug) return

  setResponseHeader(event, 'Cache-Control', 'no-store')
  const { sorachMediaDir, sorachMediaOrigin } = useRuntimeConfig(event)
  const local = import.meta.dev && sorachMediaDir

  async function resolveVideo(slug: string): Promise<DirectVideoResult> {
    try {
      const collection = local
        ? JSON.parse(await readFile(join(local, 'videos.json'), 'utf8'))
        : await $fetch(new URL(SORACH_COLLECTION_URL, sorachMediaOrigin).href, {
          cache: 'no-store',
          timeout: 5000,
        })
      const videos = readCollection(collection)
      if (!videos.length) return { status: 'empty', videos: [] }

      const video = findVideo(videos, slug)
      if (!video) return { status: 'unavailable', videos }

      const cover = coverPath(video.file, 'jpg')
      let jpeg = false
      try {
        if (local) {
          jpeg = (await stat(join(local, cover))).isFile()
        } else {
          const response = await $fetch.raw(new URL(mediaUrl(cover), sorachMediaOrigin).href, {
            method: 'HEAD',
            timeout: 5000,
            retry: 0,
          })
          jpeg = (response.headers.get('content-type') ?? '').startsWith('image/jpeg')
        }
      } catch {
        // Недоступная обложка не мешает открыть ролик.
      }
      return { status: 'video', videos, video, jpeg }
    } catch {
      return { status: 'list-error' }
    }
  }

  event.context.sorachVideo = { pathname, slug, result: await resolveVideo(slug) } satisfies DirectVideoRequest
})
