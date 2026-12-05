<template>
  <aside
    class="consent-banner"
    :class="{ preview }"
    :aria-labelledby="titleId"
  >
    <p :id="titleId">
      Сайт использует cookie Яндекс Метрики для статистики посещаемости страниц. Подробнее&nbsp;&mdash; в
      <NuxtLink to="/consent">согласии</NuxtLink>
      и
      <NuxtLink to="/personal-data">политике</NuxtLink>.
    </p>
    <div class="actions">
      <button
        type="button"
        :disabled="isSubmitting"
        @click="$emit('accept')"
      >
        {{ isSubmitting ? 'Сохраняю…' : 'Согласен' }}
      </button>
      <p
        v-if="hasError"
        class="error"
        role="alert"
      >
        Не удалось сохранить согласие. Попробуйте ещё раз.
      </p>
    </div>
  </aside>
</template>

<script setup lang="ts">
defineProps<{
  isSubmitting: boolean
  hasError?: boolean
  preview?: boolean
}>()

defineEmits<{
  accept: []
}>()

const titleId = useId()
</script>

<style scoped>
.consent-banner:not(.preview) {
  position: fixed;
  z-index: 1000;
  right: 12px;
  bottom: 12px;
}

.consent-banner.preview {
  max-width: 100%;
}

.consent-banner {
  box-sizing: border-box;
  width: min(360px, calc(100vw - 24px));
  padding: 18px;
  border-radius: 10px;
  background: var(--background-color);
  box-shadow: 0 8px 30px rgba(35, 54, 64, 0.2);
  font-size: 18px;
  line-height: 1.4;
}

.consent-banner p {
  margin: 0;
}

.actions {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 14px;
}

button {
  width: 100%;
  flex: 0 0 auto;
  cursor: pointer;
  padding: 7px 12px 9px;
  border: 2px solid #135d86;
  border-radius: 6px;
  color: #ffffff;
  background-color: #135d86;
  font: inherit;
  line-height: 1.1;
  transition: background-color 0.22s ease-out, border-color 0.22s ease-out;
}

button:focus-visible {
  outline: 2px solid #1f73e3;
  outline-offset: 2px;
}

button:disabled {
  cursor: wait;
  opacity: 0.65;
}

.error {
  color: #a31919;
  font-size: 0.9em;
}

@media screen and (max-width: 520px) {
  .consent-banner {
    padding: 14px;
    width: calc(100vw - 24px);
  }

  .actions {
    align-items: flex-start;
    flex-direction: column;
  }
}

@media (hover: hover) {
  button:not(:disabled):hover {
    border-color: #3377a2;
    background-color: #3377a2;
    transition: none;
  }
}
</style>
