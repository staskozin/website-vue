<template>
  <div class="ingredients">
    <div class="head">
      <span>Ингредиенты</span>
      <button
        type="button"
        @click="copyIngredients"
      ></button>
      <div class="copied">
        <span ref="copyNotificationRef">Скопировано</span>
      </div>
    </div>
    <ul ref="ingredientsRef">
      <li>Рис — {{ props.rice }} г</li>
      <li>Вода — {{ props.water }} г</li>
      <template v-if="props.purpose === 'sushi'">
        <li>Для заправки:</li>
        <li>Уксус 3% — {{ props.vinegar }} мл</li>
        <li>Сахар — {{ props.sugar }} г</li>
        <li>Соль — {{ props.salt }} г</li>
      </template>
    </ul>
  </div>
</template>

<script setup lang="ts">
import type { Purpose } from '../pages/rice-calculator.vue';

const props = defineProps<IngredientsProps>()

const copyNotificationRef = useTemplateRef<HTMLSpanElement>('copyNotificationRef')
const ingredientsRef = useTemplateRef<HTMLUListElement>('ingredientsRef')

function copyIngredients() {
  navigator.clipboard.writeText(ingredientsRef.value!.innerText)
  copyNotificationRef.value!.classList.remove('play')
  copyNotificationRef.value!.offsetWidth
  copyNotificationRef.value!.classList.add('play')
}

type IngredientsProps = {
  purpose: Purpose
  rice: number
  water: number
  vinegar: number
  sugar: number
  salt: number
};
</script>

<style scoped>
.ingredients {
  line-height: 1.333333em;
}

.head {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-weight: bold;
  margin-bottom: 0.5rem;
}

.head button {
  flex: none;
  font-size: inherit;
  width: 1em;
  height: 1em;
  padding: 0;
  background-image: url(/img/ui/copy.svg);
  background-size: contain;
  background-repeat: no-repeat;
  background-color: rgba(0, 0, 0, 0);
  border: none;
  margin-top: 0.125rem;
  cursor: pointer;
}

.copied {
  position: relative;
}

.copied span:last-child {
  position: absolute;
  white-space: nowrap;
  font-size: 0.8em;
  font-weight: normal;
  background-color: rgb(0 0 0 / 80%);
  color: white;
  border-radius: 0.25rem;
  padding: 0 0.5rem 0.25rem;
  top: -0.8125rem;
  opacity: 0;
}

/* В узкой колонке показываем сообщение над заголовком. */
@container (width < 15rem) {
  .head {
    position: relative;
    gap: 0.2em;
    padding-top: 1em;
  }

  .head > span {
    font-size: min(1em, 12.5cqi);
  }

  .copied {
    position: static;
  }

  .copied span:last-child {
    top: -0.875em;
    left: 0;
  }
}

.play {
  animation: 2s popup;
}

@keyframes popup {
  from {
    opacity: 0;
  }

  6% {
    opacity: 1;
  }

  50% {
    opacity: 1;
  }

  to {
    opacity: 0;
  }
}

.ingredients ul {
  padding: 0;
  margin: 0;
  list-style-type: none;
}

.ingredients ul>li {
  margin-bottom: 0.5rem;
}
</style>
