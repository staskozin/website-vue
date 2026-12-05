<template>
  <div class="palette">
    <div v-for="group in palette" :key="group.label" class="group">
      <h3>{{ group.label }}</h3>
      <ul class="swatches">
        <li v-for="sample in group.samples" :key="sample.value">
          <span
            class="swatch"
            :class="{ shadow: sample.shadow }"
            :style="sample.shadow ? { boxShadow: sample.value } : { background: sample.value }"
            aria-hidden="true"
          ></span>
          <div>
            <span>{{ sample.label }}</span>
            <code v-if="sample.variable">{{ sample.variable }}</code>
            <code v-if="!sample.variable || resolvedColors[sample.variable]">
              {{ sample.variable ? resolvedColors[sample.variable] : sample.value }}
            </code>
          </div>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
type ColorSample = {
  label: string
  value: string
  variable?: `--${string}`
  shadow?: boolean
}

const palette: { label: string; samples: ColorSample[] }[] = [
  {
    label: 'Фон и текст',
    samples: [
      { label: 'Фон страницы и баннера', value: 'var(--background-color)', variable: '--background-color' },
      { label: 'Основной текст', value: 'var(--text-color)', variable: '--text-color' },
      { label: 'Текст выбранного варианта и кнопки баннера', value: '#ffffff' },
      { label: 'Текст уведомления «Скопировано»', value: 'white' },
    ],
  },
  {
    label: 'Ссылки',
    samples: [
      { label: 'Обычная ссылка', value: 'var(--link-color)', variable: '--link-color' },
      { label: 'Ссылка при наведении', value: 'var(--link-hover-color)', variable: '--link-hover-color' },
      { label: 'Полупрозрачный цвет ссылки для полей, объявлен и пока не используется', value: 'var(--link-input-hover-color)', variable: '--link-input-hover-color' },
    ],
  },
  {
    label: 'Интерактивные элементы и границы',
    samples: [
      { label: 'Выбранный вариант, кнопка согласия и иконка галочки', value: '#135d86' },
      { label: 'Границы поля и переключателя, обводка иконки копирования', value: '#89a8b8' },
      { label: 'Прозрачный фон кнопки копирования', value: 'rgba(0, 0, 0, 0)' },
    ],
  },
  {
    label: 'Наведение и фокус',
    samples: [
      { label: 'Фон варианта переключателя при наведении', value: '#ecf1f4' },
      { label: 'Граница поля при наведении', value: 'hsl(200, 25%, 78%)' },
      { label: 'Фон и граница кнопки согласия при наведении', value: '#3377a2' },
      { label: 'Контур клавиатурного фокуса переключателя и кнопки согласия', value: '#1f73e3' },
    ],
  },
  {
    label: 'Неактивные элементы',
    samples: [
      { label: 'Текст неактивного варианта', value: '#bbbbbb' },
      { label: 'Фон неактивного варианта', value: '#fbfbfb' },
      { label: 'Граница неактивного варианта', value: '#dddddd' },
    ],
  },
  {
    label: 'Ошибки',
    samples: [{ label: 'Сообщение об ошибке сохранения согласия', value: '#a31919' }],
  },
  {
    label: 'Второстепенные и декоративные цвета',
    samples: [
      { label: 'Маркер списка в статье', value: '#bcbcbc' },
      { label: 'Фон уведомления «Скопировано»', value: 'rgb(0 0 0 / 80%)' },
    ],
  },
  {
    label: 'Градиенты',
    samples: [
      { label: 'Плашка навыка в резюме', value: 'linear-gradient(to top, #deecf6, #e8f6ff)' },
      { label: 'Нижняя точка градиента', value: '#deecf6' },
      { label: 'Верхняя точка градиента', value: '#e8f6ff' },
    ],
  },
  {
    label: 'Тени',
    samples: [
      { label: 'Баннер согласия', value: '0 8px 30px rgba(35, 54, 64, 0.2)', shadow: true },
      { label: 'Изображение с перспективой в покое', value: 'rgba(0, 0, 0, 0.16) 0px 2px 6px, rgba(0, 0, 0, 0.23) 0px 2px 6px', shadow: true },
      { label: 'Изображение с перспективой при наведении', value: 'rgba(50, 50, 93, 0.3) 0px 13px 27px -5px, rgba(0, 0, 0, 0.35) 0px 8px 16px -8px', shadow: true },
    ],
  },
]

const resolvedColors = ref<Record<string, string>>({})

onMounted(() => {
  const rootStyles = getComputedStyle(document.documentElement)
  for (const { samples } of palette) {
    for (const { variable } of samples) {
      if (variable) resolvedColors.value[variable] = rootStyles.getPropertyValue(variable).trim()
    }
  }
})
</script>

<style scoped>
.palette {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
  gap: 0 1em;
  line-height: 1.4;
}

.group h3 {
  margin-bottom: 0.5em;
}

.swatches {
  display: grid;
  gap: 12px;
  padding: 0;
  margin: 0;
  list-style: none;
  font-size: 0.75em;
}

.swatches li {
  display: grid;
  grid-template-columns: 48px minmax(0, 1fr);
  gap: 12px;
  align-items: start;
}

.swatch {
  box-sizing: border-box;
  height: 34px;
  border: 1px solid color-mix(in srgb, currentColor 20%, transparent);
}

.swatch.shadow {
  background: var(--background-color);
}

.swatches code {
  display: block;
  font-size: 0.83em;
}
</style>
