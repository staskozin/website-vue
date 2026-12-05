<template>
  <h3 id="form-example">Рецепт с расчётом ингредиентов</h3>
  <p class="instruction">Измените количество или назначение риса. Ингредиенты и шаги обновятся сразу.</p>

  <div class="recipe-example">
    <form class="recipe-form" @submit.prevent>
      <BaseSwitcher
        v-model="purpose"
        text="Для чего"
        :options="purposeOptions"
      />
      <div>
        <InputIntPositive
          v-model="rice"
          :default-value="100"
          :max-value="2000000"
          text-before="Количество риса"
          text-after="г"
        />
        <p class="note">От 1 до 2 000 000&nbsp;г. По умолчанию 100&nbsp;г.</p>
      </div>
      <div class="ingredients-example">
        <RiceIngredients
          :purpose="purpose"
          :rice="rice || 0"
          :water="water"
          :vinegar="Math.round(rice * 0.11)"
          :sugar="Math.round(rice * 0.09)"
          :salt="Math.round(rice * 0.01)"
        />
        <p class="note">Нажмите кнопку рядом с заголовком, чтобы скопировать список.</p>
      </div>
    </form>

    <RiceRecipe :water="water" :purpose="purpose" />
  </div>
</template>

<script setup lang="ts">
import type { Purpose } from '../../pages/rice-calculator.vue'

const rice = ref(100)
const purpose = ref<Purpose>('sushi')
const water = computed(() => Math.round(rice.value * 1.15))

const purposeOptions = {
  sushi: { name: 'Для суши', disabled: false },
  side: { name: 'На гарнир к основному блюду', disabled: false },
  porridge: { name: 'Для молочной каши', disabled: true },
}
</script>

<style scoped>
.instruction {
  max-width: 59ch;
  line-height: 1.4;
}

.recipe-example {
  display: grid;
  gap: 24px;
  align-items: start;
}

.recipe-form {
  display: grid;
  gap: 20px;
  max-width: 28ch;
  min-width: 0;
  font-size: 18px;
}

.ingredients-example {
  overflow-wrap: normal;
}

.note {
  margin-block: 0.4em 0;
  line-height: 1.4;
}

@media screen and (min-width: 677px) {
  .recipe-example {
    grid-template-columns: minmax(250px, 320px) minmax(0, 1fr);
  }
}
</style>
