<template>
  <div class="spacing">
    <div>
      <h3>Отступы между элементами</h3>
      <dl class="samples">
        <div v-for="sample in gaps" :key="sample.value">
          <dt><code>{{ sample.value }}</code><span>{{ sample.use }}</span></dt>
          <dd class="gap" :style="{ gap: sample.value }" aria-hidden="true"><span></span><span></span></dd>
        </div>
      </dl>
    </div>
    <div>
      <h3>Скругления и границы</h3>
      <dl class="samples">
        <div v-for="sample in radii" :key="sample.value">
          <dt><code>{{ sample.value }}</code><span>{{ sample.use }}</span></dt>
          <dd class="radius" :style="{ borderRadius: sample.value }" aria-hidden="true"></dd>
        </div>
        <div>
          <dt><code>2px</code><span>Граница поля, переключателя, кнопки и контур фокуса</span></dt>
          <dd class="border" aria-hidden="true"></dd>
        </div>
      </dl>
    </div>
    <div>
      <h3>Контейнеры и внешние поля</h3>
      <dl>
        <dt><code>1300px</code></dt>
        <dd>Максимальная ширина контейнера с учётом полей.</dd>
        <dt><code>59ch</code></dt>
        <dd>Максимальная ширина текстовой колонки <code>PageDocument</code>.</dd>
        <dt><code>0.5em / 1em</code></dt>
        <dd>Поля сверху и по бокам. При базовом размере это 12 / 24&nbsp;px.</dd>
        <dt><code>296px</code></dt>
        <dd>Целевая ширина колонки карточек проектов. Галерея выбирает от одной до трёх колонок по ширине контейнера.</dd>
      </dl>
    </div>
    <div>
      <h3>Адаптивные точки</h3>
      <dl>
        <dt><code>≤ 520px</code></dt>
        <dd>У баннера согласия уменьшаются внутренние отступы, сообщение об ошибке уходит под кнопку.</dd>
        <dt><code>≥ 667px</code></dt>
        <dd>Увеличиваются поля страницы, заголовок и фото. У группы ссылок меняются интервалы.</dd>
        <dt><code>≤ 676px</code></dt>
        <dd>Калькулятор риса переходит на одну колонку, форма располагается сверху.</dd>
        <dt><code>≤ 1023px</code></dt>
        <dd>Меняется пропорция колонок калькулятора, шаги рецепта выстраиваются в одну колонку.</dd>
      </dl>
    </div>
  </div>
</template>

<script setup lang="ts">
const gaps = [
  { value: '4px', use: 'Изображение и подпись проекта, варианты переключателя по горизонтали' },
  { value: '5px', use: 'Ряды переключателя' },
  { value: '8px', use: 'Имя рядом с фото, заголовок и кнопка копирования ингредиентов' },
  { value: '12px', use: 'Кнопка и сообщение об ошибке в баннере' },
  { value: '20px', use: 'Поля формы калькулятора' },
  { value: '24px', use: 'Колонки калькулятора и шаги рецепта' },
  { value: '30px', use: 'Карточки проектов' },
  { value: '31px', use: 'Строки сетки калькулятора' },
  { value: '0.8em', use: 'Навыки в резюме' },
  { value: '1em', use: 'Абзацы статьи' },
  { value: '1.5em', use: 'Нижний отступ шапки, от 667 px — 1.666666em' },
  { value: '4.5em', use: 'Верхний отступ подвала' },
]

const radii = [
  { value: '0', use: 'Карточка без скругления' },
  { value: '4px', use: 'Уведомление «Скопировано»' },
  { value: '6px', use: 'Поля, кнопки и изображения рецепта' },
  { value: '10px', use: 'Баннер согласия' },
  { value: '0.3em', use: 'Навыки в резюме' },
  { value: '0.67em', use: 'Скруглённые изображения проектов' },
]
</script>

<style scoped>
.spacing {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 380px), 1fr));
  gap: 0 1em;
}

.spacing dl {
  line-height: 1.4;
}

.spacing dd {
  margin: 0;
  font-size: 0.75em;
}

.spacing dt:not(:first-child) {
  margin-top: 0.5em;
}

.samples > div {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 8px;
  align-items: center;
  margin-block: 0.45em;
}

.samples dt span {
  display: block;
  font-size: 0.75em;
}

.samples .gap {
  display: flex;
  font-size: inherit;
}

.gap span {
  width: 10px;
  height: 20px;
  background: var(--link-color);
}

.samples .radius,
.samples .border {
  box-sizing: border-box;
  width: 44px;
  height: 28px;
}

.samples .radius {
  font-size: inherit;
  background: var(--link-color);
}

.samples .border {
  border: 2px solid var(--link-color);
}
</style>
