<template>
  <aside
    v-if="isVisible"
    class="consent-banner"
    aria-labelledby="analytics-consent-title"
  >
    <p id="analytics-consent-title">
      Сайт использует cookie Яндекс Метрики для статистики посещаемости страниц. Подробнее&nbsp;&mdash; в
      <NuxtLink to="/legal/consent">согласии</NuxtLink>
      и
      <NuxtLink to="/legal/personal-data">политике</NuxtLink>.
    </p>
    <div class="actions">
      <button
        type="button"
        class="decline"
        :disabled="isSubmitting"
        @click="declineAnalytics"
      >
        Отказаться
      </button>
      <button
        type="button"
        :disabled="isSubmitting"
        @click="acceptAnalytics"
      >
        {{ isSubmitting ? 'Сохраняю…' : 'Согласен' }}
      </button>
    </div>
    <p
      v-if="errorMessage"
      class="error"
      role="alert"
    >
      {{ errorMessage }}
    </p>
  </aside>
</template>

<script setup lang="ts">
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
const route = useRoute()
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

  const pageUrl = new URL(route.path, window.location.origin).href
  window.ym(YANDEX_METRIKA_ID, 'hit', pageUrl)
}

function enableMetrika() {
  if (isMetrikaEnabled) return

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

onMounted(() => {
  if (consentCookie.value === ANALYTICS_CONSENT_VERSION) {
    enableMetrika()
  } else if (consentCookie.value !== declinedValue) {
    isVisible.value = true
  }
})

watch(
  () => route.path,
  async () => {
    if (!isMetrikaEnabled) return

    await nextTick()
    sendHit()
  },
)
</script>

<style scoped>
.consent-banner {
  --offset: 0.75rem;
  position: fixed;
  z-index: 1000;
  right: var(--offset);
  bottom: var(--offset);
  box-sizing: border-box;
  width: 22.5rem;
  max-width: calc(100vw - 2 * var(--offset));
  max-height: calc(100dvh - 2 * var(--offset));
  overflow: auto;
  overflow-wrap: anywhere;
  padding: 1em;
  border-radius: 0.625rem;
  background: var(--background-color);
  box-shadow: 0 8px 30px rgba(35, 54, 64, 0.2);
  font-size: 1.125rem;
  line-height: 1.4;
}

.consent-banner p {
  margin: 0;
}

.actions {
  display: flex;
  gap: 0.75rem;
  margin-top: 0.875rem;
}

button {
  --button-bg: #135d86;
  --button-hover: #3377a2;
  flex: 1;
  min-width: 0;
  cursor: pointer;
  padding: 0.5em 0.4em 0.61em;
  border: 0;
  border-radius: calc(1em / 3);
  color: #ffffff;
  background-color: var(--button-bg);
  font: inherit;
  line-height: 1.1;
  transition: background-color 0.22s ease-out;
}

.decline {
  --button-bg: #e6e8ea;
  --button-hover: #d5d9dc;
  color: #333;
}

button:focus-visible {
  outline: 2px solid #1f73e3;
  outline-offset: 2px;
}

button:disabled {
  cursor: wait;
  opacity: 0.65;
}

.consent-banner .error {
  margin-top: 0.75em;
  color: #a31919;
  font-size: 0.9em;
}

@media screen and (max-width: 32.5em) {
  .consent-banner {
    padding: 0.875rem;
    width: 100%;
  }
}

@media (hover: hover) {
  button:not(:disabled):hover {
    background-color: var(--button-hover);
    transition: none;
  }
}
</style>
