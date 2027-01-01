import type { SorachVideo } from '../../shared/sorach/collection'

type CatalogOrigin = {
  location: string
  historyPosition: number
  files: readonly string[]
}

type CatalogTransfer =
  | { kind: 'open'; origin: CatalogOrigin; collection: SorachVideo[]; video: SorachVideo; position: number }
  | { kind: 'viewing'; origin: CatalogOrigin }
  | { kind: 'return'; origin: CatalogOrigin; file?: string; position: number | null }

export function useSorachCatalogTransfer() {
  return useState<CatalogTransfer | null>('sorach:catalog-transfer', () => shallowRef(null))
}

export function isPlainLinkClick(event: MouseEvent) {
  return event.button === 0 && !event.defaultPrevented &&
    !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey
}
