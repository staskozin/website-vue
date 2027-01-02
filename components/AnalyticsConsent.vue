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
const route = useRoute()
const { isVisible, isSubmitting, errorMessage, acceptAnalytics, declineAnalytics, showPage } =
  useNuxtApp().$analyticsConsent

onMounted(showPage)
watch(() => route.path, showPage, { flush: 'post' })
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
  --button-bg: var(--consent-accept, #135d86);
  --button-hover: var(--consent-accept-hover, #3377a2);
  flex: 1;
  min-width: 0;
  cursor: pointer;
  padding: 0.5em 0.4em 0.61em;
  border: 0;
  border-radius: var(--consent-radius, calc(1em / 3));
  color: var(--consent-on-accept, #ffffff);
  background-color: var(--button-bg);
  font: inherit;
  font-weight: var(--consent-weight, inherit);
  line-height: 1.1;
  transition: background-color 0.22s ease-out;
}

.decline {
  --button-bg: var(--consent-decline, #e6e8ea);
  --button-hover: var(--consent-decline-hover, #d5d9dc);
  color: var(--consent-on-decline, #333);
}

button:focus-visible {
  outline: 2px solid var(--consent-focus, #1f73e3);
  outline-offset: 2px;
}

button:disabled {
  cursor: wait;
  opacity: 0.65;
}

.consent-banner .error {
  margin-top: 0.75em;
  color: var(--consent-error, #a31919);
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
