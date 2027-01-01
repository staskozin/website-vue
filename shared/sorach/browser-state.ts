export function readBrowserValue(key: string): unknown {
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
  } catch {
    // В этом сеансе интерфейс работает и при недоступном хранилище.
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
  | { kind: 'copy'; url: string }
