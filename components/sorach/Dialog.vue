<script setup lang="ts">
import Icon from './Icon.vue'
import { linkifyDescription } from '../../shared/sorach/description'
import type { SorachDialog } from '../../shared/sorach/browser-state'

const props = defineProps<{ content: SorachDialog | null }>()
const emit = defineEmits<{ close: [] }>()
const dialog = useTemplateRef('dialog')
const titleId = useId()

const about = [
  'Осенью 2025 года OpenAI выпустила Sora 2. На Дваче тогда появились треды, куда аноны скидывали видосы, сгенерированные в Соре. Я залипал в этих тредах, пока Сору не закрыли.',
  'За это время у меня накопилась целая коллекция видосов. Решил выложить их сюда.',
  'Листай вниз, чтобы посмотреть следующий случайный видос. Пока не начнёшь новый круг, просмотренные больше не выпадут. А если хочется выбрать самому, загляни в каталог.',
]

const title = computed(() => props.content?.kind === 'about' ? 'О Сораче' : props.content?.title)
const description = computed(() =>
  props.content?.kind === 'description' ? linkifyDescription(props.content.text) : [],
)

watch(() => props.content, (content) => {
  const element = dialog.value
  if (!element) return
  if (!content) {
    element.close()
  } else if (!element.open) {
    // До блокировки проверяем, занимала ли полоса прокрутки место на странице.
    element.toggleAttribute('data-page-scrollbar', window.innerWidth > document.documentElement.clientWidth)
    element.showModal()
  }
}, { flush: 'post' })
</script>

<template>
  <dialog ref="dialog" class="sorach-dialog" :aria-labelledby="title ? titleId : undefined"
    :aria-label="title ? undefined : 'Описание ролика'" @cancel.prevent="emit('close')" @click.self="emit('close')">
    <article v-if="content" class="post">
      <div class="dialog-head">
        <div class="post-meta">
          <strong>Аноним</strong> <time datetime="2027-01-02T15:45:29">02/01/27 Суб 15:45:29</time> №339566681
        </div>
        <button type="button" class="sorach-round" autofocus aria-label="Закрыть" @click="emit('close')">
          <Icon name="close" />
        </button>
        <h2 v-if="title" :id="titleId">{{ title }}</h2>
      </div>
      <div class="dialog-body">
        <template v-if="content.kind === 'about'">
          <p v-for="paragraph in about" :key="paragraph">{{ paragraph }}</p>
        </template>
        <div v-else class="description"><template v-for="(part, index) in description" :key="index"><a v-if="part.href" :href="part.href" target="_blank" rel="noopener noreferrer">{{ part.text }}</a><template v-else>{{ part.text }}</template></template></div>
      </div>
    </article>
  </dialog>
</template>

<style scoped>
.sorach-dialog {
  position: fixed;
  box-sizing: border-box;
  inset: 0;
  width: 100%;
  height: 100%;
  max-width: none;
  max-height: none;
  margin: 0;
  padding: var(--sorach-top) var(--sorach-right) var(--sorach-bottom) var(--sorach-left);
  border: none;
  background: transparent;
  color: var(--sorach-ink);
  overflow: hidden;
}

.sorach-dialog::backdrop {
  background: rgb(0 0 0 / 50%);
}

.sorach-dialog[open] {
  display: grid;
  place-items: center;
  grid-template: minmax(0, 1fr) / minmax(0, 1fr);
}

.post {
  --post-padding: clamp(0.75em, 4vw, 1.5em);
  box-sizing: border-box;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  width: 100%;
  max-width: 43.75em;
  max-height: 100%;
  border: 1px solid var(--sorach-border);
  border-radius: 4px;
  background: var(--sorach-paper);
  overflow-wrap: anywhere;
  line-height: 1.55;
}

.dialog-head {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  column-gap: 0.75em;
  padding: 0.75em 0.75em 0.625em var(--post-padding);
}

.dialog-head > button {
  width: 40px;
  height: 40px;
}

.dialog-body {
  overflow: auto;
  overscroll-behavior: contain;
  padding: 0 var(--post-padding) var(--post-padding);
}

.post-meta {
  color: var(--sorach-muted);
  font-size: clamp(0.8125rem, 3.5vw, 0.875rem);
  text-wrap: balance;
}

.post-meta strong {
  color: var(--sorach-ink);
  font-weight: 600;
}

.post h2 {
  grid-column: 1 / -1;
  margin: 0.25em 0 0;
  color: var(--sorach-muted);
  font-size: inherit;
  font-weight: 600;
}

.post p {
  margin: 0 0 1em;
}

.post p:last-child {
  margin-bottom: 0;
}

.description {
  white-space: pre-wrap;
}

.post a {
  text-decoration: underline;
}
</style>
