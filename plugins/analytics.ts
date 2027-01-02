import {
  ANALYTICS_CONSENT_VERSION,
  ANALYTICS_COOKIE_MAX_AGE,
  ANALYTICS_COOKIE_NAME,
  YANDEX_METRIKA_ID,
} from '../shared/analytics'

type ConsentResponse = {
  eventId: string
  acceptedAt: string
  consentVersion: string
}

type YmFunction = ((...args: unknown[]) => void) & {
  a?: unknown[][]
  l?: number
}

declare global {
  interface Window {
    ym?: YmFunction
  }
}

const declinedValue = `declined:${ANALYTICS_CONSENT_VERSION}`

// Запрос согласия и счётчик живут до закрытия приложения, включая смену layout.
export default defineNuxtPlugin(() => {
  const consentCookie = useCookie<string | null>(ANALYTICS_COOKIE_NAME, {
    maxAge: ANALYTICS_COOKIE_MAX_AGE,
    path: '/',
    sameSite: 'lax',
    secure: !import.meta.dev,
  })

  const isVisible = ref(false)
  const isSubmitting = ref(false)
  const errorMessage = ref('')
  let isMetrikaEnabled = false
  let lastHit = ''

  function createYmQueue(): YmFunction {
    const ym: YmFunction = (...args: unknown[]) => {
      if (!ym.a) ym.a = []
      ym.a.push(args)
    }
    ym.l = Date.now()
    return ym
  }

  function sendHit() {
    if (!isMetrikaEnabled || !window.ym) return

    const pageUrl = new URL(window.location.pathname, window.location.origin).href
    if (pageUrl === lastHit) return
    lastHit = pageUrl
    window.ym(YANDEX_METRIKA_ID, 'hit', pageUrl)
  }

  function enableMetrika() {
    if (isMetrikaEnabled) return sendHit()

    if (!window.ym) window.ym = createYmQueue()

    if (!document.querySelector('script[data-yandex-metrika]')) {
      const script = document.createElement('script')
      script.async = true
      script.src = 'https://mc.yandex.ru/metrika/tag.js'
      script.dataset.yandexMetrika = 'true'
      document.head.append(script)
    }

    window.ym(YANDEX_METRIKA_ID, 'init', {
      accurateTrackBounce: false,
      clickmap: false,
      defer: true,
      ecommerce: false,
      trackHash: false,
      trackLinks: false,
      webvisor: false,
    })

    isMetrikaEnabled = true
    sendHit()
  }

  function declineAnalytics() {
    if (isSubmitting.value) return
    consentCookie.value = declinedValue
    isVisible.value = false
  }

  async function acceptAnalytics() {
    if (isSubmitting.value) return

    isSubmitting.value = true
    errorMessage.value = ''

    try {
      const response = await $fetch<ConsentResponse>('/api/consent', {
        method: 'POST',
        body: { page: window.location.pathname },
      })

      consentCookie.value = response.consentVersion
      isVisible.value = false
      enableMetrika()
    } catch {
      errorMessage.value = 'Не удалось сохранить согласие. Попробуйте ещё раз.'
    } finally {
      isSubmitting.value = false
    }
  }

  function showPage() {
    if (consentCookie.value === ANALYTICS_CONSENT_VERSION) enableMetrika()
    else isVisible.value = consentCookie.value !== declinedValue
  }

  return {
    provide: {
      analyticsConsent: { isVisible, isSubmitting, errorMessage, acceptAnalytics, declineAnalytics, showPage },
    },
  }
})
