import { catalogLocation } from '../../shared/sorach/catalog'
import type { SorachFeed } from '../../shared/sorach/feed'
import { videoPath, type SorachVideo } from '../../shared/sorach/collection'

type CatalogOrigin = {
  location: string
  historyPosition: number
  files: readonly string[]
}

type CatalogTransfer =
  | { kind: 'open'; origin: CatalogOrigin; collection: SorachVideo[]; video: SorachVideo; position: number }
  | { kind: 'viewing'; origin: CatalogOrigin }
  | { kind: 'return'; origin: CatalogOrigin; file?: string; position: number | null }

function isPlainLinkClick(event: MouseEvent) {
  return event.button === 0 && !event.defaultPrevented &&
    !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey
}

export function useCatalogNavigation() {
  const route = useRoute()
  const router = useRouter()
  const transfer = useState<CatalogTransfer | null>('sorach:catalog-transfer', () => shallowRef(null))
  const catalogTarget = computed(() => transfer.value?.kind === 'viewing'
    ? transfer.value.origin.location
    : catalogLocation())

  function followCatalog(event: MouseEvent, navigate: (event: MouseEvent) => unknown) {
    if (transfer.value?.kind === 'viewing' && isPlainLinkClick(event)) {
      event.preventDefault()
      router.back()
    } else {
      void navigate(event)
    }
  }

  async function openSelection(
    event: MouseEvent, collection: SorachVideo[], visible: SorachVideo[], position: number,
  ) {
    const video = visible[position]
    if (!video) return
    const historyPosition = router.options.history.state.position
    if (!isPlainLinkClick(event) || typeof historyPosition !== 'number') return
    event.preventDefault()
    const opening = {
      kind: 'open',
      origin: {
        location: route.fullPath,
        historyPosition,
        files: visible.map(item => item.file),
      },
      collection,
      video,
      position,
    } as const
    transfer.value = opening

    const path = videoPath(video.file)
    try {
      await router.push(path)
    } finally {
      if (transfer.value === opening && router.currentRoute.value.fullPath !== path) transfer.value = null
    }
  }

  function consumeSelection(readFeed: () => SorachFeed) {
    const opening = transfer.value
    if (opening?.kind !== 'open' || route.path !== videoPath(opening.video.file)) return null

    const { origin } = opening
    const feedHistoryPosition = router.options.history.state.position
    transfer.value = { kind: 'viewing', origin }

    const unregister = router.afterEach((to, _from, failure) => {
      const position = router.options.history.state.position
      if (failure || position === feedHistoryPosition) return
      if (transfer.value?.kind !== 'viewing' || transfer.value.origin !== origin) return

      // Переход по тегу создаёт новую запись, даже если адрес совпал с исходным каталогом.
      const backToOrigin = to.fullPath === origin.location && position === origin.historyPosition
      const { files, position: index } = readFeed()
      transfer.value = backToOrigin
        ? { kind: 'return', origin, file: index === null ? undefined : files[index], position: index }
        : null
    })
    onBeforeUnmount(unregister)
    return opening
  }

  function consumeCatalogReturn() {
    const saved = transfer.value
    if (saved?.kind !== 'return' || saved.origin.location !== route.fullPath) return null
    transfer.value = null
    return saved
  }

  return { catalogTarget, followCatalog, openSelection, consumeSelection, consumeCatalogReturn }
}
