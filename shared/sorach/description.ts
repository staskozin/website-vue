type DescriptionPart = { text: string; href?: string }

const closingBrackets = new Map([
  [')', '('],
  [']', '['],
  ['}', '{'],
])

function stripSentenceEnding(candidate: string) {
  while (candidate) {
    const last = candidate.at(-1)!
    const opening = closingBrackets.get(last)
    if (opening) {
      let balance = 0
      for (const character of candidate) {
        if (character === opening) balance++
        if (character === last) balance--
      }
      if (balance < 0) {
        candidate = candidate.slice(0, -1)
        continue
      }
    }
    if (!/[.,!?;:…']/u.test(last)) break
    candidate = candidate.slice(0, -1)
  }
  return candidate
}

export function linkifyDescription(text: string): DescriptionPart[] {
  const parts: DescriptionPart[] = []
  let cursor = 0
  for (const match of text.matchAll(/(?<![\p{L}\p{N}_])https?:\/\/[^\s<>"«»“”„]+/giu)) {
    const href = stripSentenceEnding(match[0])
    if (!URL.canParse(href)) continue

    if (match.index > cursor) parts.push({ text: text.slice(cursor, match.index) })
    parts.push({ text: href, href })
    cursor = match.index + href.length
  }
  if (cursor < text.length) parts.push({ text: text.slice(cursor) })
  return parts
}
