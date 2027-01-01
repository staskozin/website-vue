<script setup lang="ts">
import Icon from './Icon.vue'
import { linkifyDescription } from '../../shared/sorach/description'
import type { SorachDialog } from '../../shared/sorach/browser-state'

const props = defineProps<{ content: SorachDialog | null }>()
const emit = defineEmits<{ close: [] }>()
const dialog = useTemplateRef('dialog')
const manualCopy = useTemplateRef('manualCopy')
const titleId = useId()

const about = [
  'Осенью 2025 года OpenAI выпустила Sora 2. На Дваче тогда появились треды, куда аноны скидывали видосы, сгенерированные в Соре. Я залипал в этих тредах, пока Сору не закрыли.',
  'За это время у меня накопилась целая коллекция видосов. Решил выложить их сюда.',
  'Листай вниз, чтобы посмотреть следующий случайный видос. Пока не начнёшь новый круг, просмотренные больше не выпадут. А если хочется выбрать самому, загляни в каталог.',
]

const title = computed(() => {
  switch (props.content?.kind) {
    case 'about': return 'О Сораче'
    case 'copy': return 'Скопируйте ссылку'
    case 'description': return props.content.title
  }
})
const description = computed(() =>
  props.content?.kind === 'description' ? linkifyDescription(props.content.text) : [],
)

watch(() => props.content, (content) => {
  if (content) {
    if (!dialog.value?.open) dialog.value?.showModal()
    if (content.kind === 'copy') {
      manualCopy.value?.focus()
      manualCopy.value?.select()
    }
  } else {
    dialog.value?.close()
  }
}, { flush: 'post' })
</script>

<template>
  <dialog ref="dialog" class="sorach-dialog" :aria-labelledby="title ? titleId : undefined"
    :aria-label="title ? undefined : 'Описание ролика'" @cancel.prevent="emit('close')">
    <div class="dialog-head">
      <button type="button" class="sorach-round" autofocus aria-label="Закрыть" @click="emit('close')">
        <Icon name="close" />
      </button>
    </div>
    <div class="dialog-body">
      <article v-if="content" class="post">
        <h2 v-if="title" :id="titleId">{{ title }}</h2>
        <template v-if="content.kind === 'about'">
          <p v-for="paragraph in about" :key="paragraph">{{ paragraph }}</p>
        </template>
        <div v-else-if="content.kind === 'description'" class="description"><template v-for="(part, index) in description" :key="index"><a v-if="part.href" :href="part.href" target="_blank" rel="noopener noreferrer">{{ part.text }}</a><template v-else>{{ part.text }}</template></template></div>
        <input v-else ref="manualCopy" class="manual-copy" type="url" :value="content.url"
          readonly aria-label="Ссылка на ролик" @focus="manualCopy?.select()">
      </article>
    </div>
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
  padding: 0;
  border: none;
  background: var(--sorach-paper);
  color: var(--sorach-ink);
  overflow: hidden;
}

.sorach-dialog[open] {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
}

.dialog-head {
  display: flex;
  justify-content: flex-end;
  padding: max(10px, env(safe-area-inset-top)) max(10px, env(safe-area-inset-right)) 4px;
}

.dialog-head > button {
  width: 40px;
  height: 40px;
}

.dialog-body {
  overflow: auto;
  overscroll-behavior: contain;
  padding: 8px max(12px, env(safe-area-inset-right)) max(12px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left));
}

.post {
  max-width: 700px;
  margin: 0 auto;
  padding: clamp(12px, 4vw, 24px);
  border: 1px solid var(--sorach-border);
  background: var(--sorach-post);
  overflow-wrap: anywhere;
  line-height: 1.55;
}

.post h2 {
  margin: 0 0 10px;
  color: var(--sorach-muted);
  font-size: 16px;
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
  color: var(--sorach-link);
  text-decoration: underline;
}

.manual-copy {
  box-sizing: border-box;
  width: 100%;
  padding: 8px;
  border: 1px solid var(--sorach-border);
  border-radius: 4px;
  background: var(--sorach-paper);
  color: inherit;
  font: inherit;
}
</style>
