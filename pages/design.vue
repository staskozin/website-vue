<template>
  <main id="top" class="design">
    <PageHeader
      title="Дизайн сайта"
      subtitle="Типографика, правила набора и компоненты сайта."
    >
      <small class="type-spec">H1 · 32 / 48&nbsp;px · 400 · 90% · 1</small>
    </PageHeader>

    <nav class="contents" aria-label="Оглавление">
      <SiteLinks :items="chapters" />
    </nav>

    <section id="typography" aria-labelledby="typography-title">
      <h2 id="typography-title">Типографика</h2>
      <DesignTypography />
    </section>

    <section id="colors" aria-labelledby="colors-title">
      <h2 id="colors-title">Цвета</h2>
      <DesignColors />
    </section>

    <section id="spacing" aria-labelledby="spacing-title">
      <h2 id="spacing-title">Отступы и размеры</h2>
      <DesignSpacing />
    </section>

    <section id="content" aria-labelledby="content-title">
      <h2 id="content-title">Оформление текста</h2>
      <DesignDocument />
    </section>

    <section id="links" aria-labelledby="links-title">
      <h2 id="links-title">Ссылки</h2>
      <div class="link-examples">
        <p>Внутри абзаца ссылка <NuxtLink to="/rice-calculator">на калькулятор риса</NuxtLink> ведёт к рецепту.</p>
        <p><NuxtLink to="/cv">Резюме</NuxtLink></p>
        <p v-for="link in externalExamples" :key="link.id"><a :href="link.url">{{ link.label }}</a></p>
        <p class="long-link">
          <NuxtLink to="/personal-data">
            Политика обработки персональных данных и сведения о том, какие данные сайт собирает при посещении
          </NuxtLink>
        </p>
        <SiteLinks :items="CONTACT_LINKS" />
        <p class="note">Наведите указатель на ссылку или перейдите к ней клавишей Tab.</p>
      </div>
    </section>

    <section id="controls" aria-labelledby="controls-title">
      <h2 id="controls-title">Интерактивные элементы</h2>
      <DesignControls />
    </section>

    <section id="images" aria-labelledby="images-title">
      <h2 id="images-title">Изображения и эффекты</h2>
      <p class="introduction">
        Во всех карточках кадры меняются при движении указателя или пальца.
        У рецепта риса и сайта салона картин также меняется перспектива.
        У генератора инфографики и рецепта скруглены углы изображения.
      </p>
      <div id="project-examples">
        <ProjectList :limit="4" />
      </div>
      <p class="note">
        Карточка сайта салона картин содержит изображение и подпись. Остальные ведут на страницы проектов.
        <a href="#article-figure">Адаптивное изображение с подписью</a> показано в статье.
      </p>
    </section>

    <section id="compositions" aria-labelledby="compositions-title">
      <h2 id="compositions-title">Композиции</h2>
      <DesignRecipe />
    </section>
  </main>
</template>

<script setup lang="ts">
import DesignColors from '../components/design/DesignColors.vue'
import DesignControls from '../components/design/DesignControls.vue'
import DesignDocument from '../components/design/DesignDocument.vue'
import DesignRecipe from '../components/design/DesignRecipe.vue'
import DesignSpacing from '../components/design/DesignSpacing.vue'
import DesignTypography from '../components/design/DesignTypography.vue'
import { CONTACT_LINKS } from '../shared/site-links'

definePageMeta({ analytics: false })

useHead({
  title: 'Дизайн сайта',
  htmlAttrs: { lang: 'ru' },
  meta: [
    { name: 'description', content: 'Типографика, цвета, правила набора и рабочие компоненты сайта Станислава Козина.' },
  ],
})

const externalExamples = CONTACT_LINKS.filter(({ id }) => id === 'github' || id === 'email')

const chapters = [
  { id: 'foundations', label: 'Основы', url: '#typography' },
  { id: 'content', label: 'Контент', url: '#content' },
  { id: 'components', label: 'Компоненты', url: '#controls' },
  { id: 'compositions', label: 'Композиции', url: '#compositions' },
]
</script>

<style scoped>
@font-face {
  font-family: 'IBM Plex Mono';
  src: url('/font/IBMPlexMono-Regular.ttf') format('truetype');
  font-style: normal;
  font-weight: 400;
  font-display: swap;
}

.design {
  min-width: 0;
  overflow-wrap: anywhere;
}

.design :deep(code),
.design :deep(pre) {
  font-family: 'IBM Plex Mono', monospace;
  font-stretch: normal;
}

.design :deep(.type-spec) {
  display: block;
  margin-block-start: 0.3em;
  font-size: 0.75em;
  line-height: 1.4;
  color: color-mix(in srgb, var(--text-color) 70%, var(--background-color));
}

.contents {
  border-block: 1px solid color-mix(in srgb, currentColor 18%, transparent);
  padding-block: 0.6em;
  font-size: 0.75em;
  line-height: 1.4;
}

.contents :deep(.links) {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.4em 1em;
  margin: 0;
}

@media screen and (min-width: 667px) {
  .contents :deep(.links) {
    grid-template-columns: repeat(4, max-content);
    gap: 1.5em;
  }

  .contents :deep(.links a) {
    padding-inline: 0;
  }
}

.design > section {
  margin-block-start: 2em;
  scroll-margin-top: 0.75em;
}

.design > section:first-of-type {
  margin-block-start: 1.25em;
}

.design > section + section {
  border-top: 1px solid color-mix(in srgb, currentColor 18%, transparent);
  padding-block-start: 1.5em;
}

.design > section > h2 {
  margin: 0 0 0.75em;
  font-weight: normal;
}

.link-examples {
  max-width: 59ch;
  line-height: 1.4;
}

.long-link {
  max-width: 36ch;
}

.introduction,
.note {
  max-width: 59ch;
  line-height: 1.4;
}

.note {
  font-size: 0.75em;
}
</style>
