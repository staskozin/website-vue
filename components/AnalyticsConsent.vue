<template>
  <AnalyticsConsentBanner
    v-if="analyticsAllowed && isVisible"
    :is-submitting="isSubmitting"
    :has-error="hasError"
    @accept="acceptAnalytics"
  />
</template>

<script setup lang="ts">
import AnalyticsConsentBanner from './AnalyticsConsentBanner.vue'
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

const route = useRoute()
const analyticsAllowed = computed(() => route.meta.analytics !== false)
const consentCookie = useCookie<string | null>(ANALYTICS_COOKIE_NAME, {
  maxAge: ANALYTICS_COOKIE_MAX_AGE,
  path: '/',
  sameSite: 'lax',
  secure: !import.meta.dev,
})

const isVisible = ref(false)
const isSubmitting = ref(false)
const hasError = ref(false)
let isMetrikaEnabled = false

function createYmQueue(): YmFunction {
  const ym: YmFunction = (...args: unknown[]) => {
    if (!ym.a) ym.a = []
    ym.a.push(args)
  }
  ym.l = Date.now()
  return ym
}

function sendHit() {
  if (!analyticsAllowed.value || !isMetrikaEnabled || !window.ym) return

  const pageUrl = new URL(route.path, window.location.origin).href
  window.ym(YANDEX_METRIKA_ID, 'hit', pageUrl)
}

function enableMetrika() {
  if (!analyticsAllowed.value || isMetrikaEnabled) return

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

async function acceptAnalytics() {
  if (!analyticsAllowed.value || isSubmitting.value) return

  isSubmitting.value = true
  hasError.value = false

  try {
    const response = await $fetch<ConsentResponse>('/api/consent', {
      method: 'POST',
      body: { page: window.location.pathname },
    })

    consentCookie.value = response.consentVersion
    isVisible.value = false
    enableMetrika()
  } catch {
    hasError.value = true
  } finally {
    isSubmitting.value = false
  }
}

function updateAnalytics() {
  if (!analyticsAllowed.value) return

  if (isMetrikaEnabled) {
    sendHit()
  } else if (consentCookie.value === ANALYTICS_CONSENT_VERSION) {
    enableMetrika()
  } else {
    isVisible.value = true
  }
}

onMounted(updateAnalytics)

watch(
  () => route.path,
  async () => {
    await nextTick()
    updateAnalytics()
  },
)
</script>
