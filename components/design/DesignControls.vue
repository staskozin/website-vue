<template>
  <h3>Числовое поле</h3>
  <div class="input-example">
    <InputIntPositive v-model="largeValue" :default-value="2000000" :max-value="2000000" />
  </div>
  <p class="note">
    В поле можно вставить число. Если очистить поле и выйти из него, восстановится значение 2 000 000.
  </p>
  <p class="note">
    Поле с подписью, переключатель и копирование списка можно попробовать в <a href="#form-example">интерактивном рецепте</a>.
  </p>

  <h3 id="consent-example">Баннер согласия на аналитику</h3>
  <p class="note">Нажатие на кнопку в образцах меняет только сообщение под образцом.</p>
  <div class="consent-states">
    <div v-for="state in consentStates" :key="state.label" class="consent-state">
      <h4>{{ state.label }}</h4>
      <AnalyticsConsentBanner
        preview
        :is-submitting="state.isSubmitting"
        :has-error="state.hasError"
        @accept="lastPressed = state.label"
      />
      <p v-if="lastPressed === state.label" class="note" role="status">
        Кнопка нажата в демонстрации.
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import AnalyticsConsentBanner from '../AnalyticsConsentBanner.vue'

const largeValue = ref(2_000_000)
const lastPressed = ref('')

const consentStates = [
  { label: 'Обычное состояние', isSubmitting: false, hasError: false },
  { label: 'Отправка', isSubmitting: true, hasError: false },
  { label: 'Ошибка', isSubmitting: false, hasError: true },
]
</script>

<style scoped>
.input-example {
  font-size: 18px;
}

.note {
  font-size: 18px;
  line-height: 1.4;
  max-width: 65ch;
}

.consent-states {
  display: grid;
  gap: 24px;
  overflow-wrap: normal;
}

.consent-state {
  min-width: 0;
}

.consent-state h4 {
  margin: 0 0 0.5em;
  font-size: 18px;
  line-height: 1.4;
}

.consent-state:last-child {
  overflow-x: auto;
  padding: 8px 12px 30px;
  margin: -8px -12px -30px;
}

@media screen and (min-width: 850px) {
  .consent-states {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .consent-state:last-child {
    grid-column: 1 / -1;
  }
}
</style>
