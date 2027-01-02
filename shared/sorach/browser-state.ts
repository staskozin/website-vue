// Если запись запрещена, сохраняем последнее значение до перезагрузки вкладки.
const unsaved = new Map<string, unknown>()

export function readBrowserValue(key: string): unknown {
  if (unsaved.has(key)) return unsaved.get(key)
  try {
    const value = localStorage.getItem('sorach:' + key)
    return value === null ? undefined : JSON.parse(value)
  } catch {
    return undefined
  }
}

export function writeBrowserValue(key: string, value: unknown) {
  try {
    localStorage.setItem('sorach:' + key, JSON.stringify(value))
    unsaved.delete(key)
  } catch {
    if (typeof window !== 'undefined') unsaved.set(key, value)
  }
}

export function readVideoFiles(key: 'watched' | 'liked'): string[] {
  const value = readBrowserValue(key)
  if (!Array.isArray(value)) return []
  const files = value.filter((file): file is string => typeof file === 'string')
  return [...new Set(files.reverse())].reverse()
}

export type SorachDialog =
  | { kind: 'about' }
  | { kind: 'description'; title?: string; text: string }
