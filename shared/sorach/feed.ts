export type SorachFeed = {
  files: readonly string[]
  position: number | null
}

export function createFeed(file?: string): SorachFeed {
  return file === undefined ? { files: [], position: null } : { files: [file], position: 0 }
}

export function appendFeedVideo(feed: SorachFeed, file?: string): SorachFeed {
  if (file !== undefined) return { files: [...feed.files, file], position: feed.files.length }
  return feed.position === null ? feed : { ...feed, position: null }
}

export function moveFeed(
  feed: SorachFeed,
  direction: -1 | 1,
  chooseNext: (exclude: string) => string | undefined,
): SorachFeed {
  const { files, position } = feed
  if (direction === -1) {
    const previous = (position ?? files.length) - 1
    return previous >= 0 ? { files, position: previous } : feed
  }

  if (position === null) return feed
  const next = position + 1
  if (next < files.length) return { files, position: next }
  return appendFeedVideo(feed, chooseNext(files[position]!))
}
