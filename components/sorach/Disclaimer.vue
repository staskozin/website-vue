<script setup lang="ts">
import Logo from './Logo.vue'

const emit = defineEmits<{ accept: [] }>()
</script>

<template>
  <section class="disclaimer">
    <h1><Logo /> <span class="age">18<span>+</span></span></h1>
    <p>Все видосы здесь — нейрослоп из Sora&nbsp;2. Всё, что в них происходит, выдумано.</p>
    <button type="button" @click="emit('accept')">Мне есть 18, хочу смотреть</button>
    <NuxtLink to="/">Уйти на главную</NuxtLink>
  </section>
</template>

<style scoped>
.disclaimer {
  display: grid;
  justify-items: center;
  align-content: center;
  box-sizing: border-box;
  min-height: 100%;
  padding-top: var(--sorach-top);
  text-align: center;
  font-size: 1.125rem;
}

h1 {
  display: flex;
  align-items: center;
  gap: 0.625em;
  margin: 0;
  font-size: clamp(1.125rem, 6cqi, 1.5rem);
}

.sorach-logo {
  width: 8em;
}

.age {
  padding: 0.1em 0.275em 0.125em 0.375em;
  border: 0.1em solid var(--sorach-accent);
  border-radius: 0.375em;
  font-weight: 650;
}

.age span {
  position: relative;
  bottom: 0.05em;
}

p {
  max-width: 24em;
  margin: 1.5em 0;
  text-wrap: balance;
  line-height: 1.5;
}

button {
  min-height: 44px;
  padding: 0.625em 1.125em;
  border: 0;
  border-radius: 0.5em;
  background: color-mix(in srgb, var(--sorach-ink), var(--sorach-muted) calc(var(--sorach-hover) / 3));
  color: var(--sorach-paper);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

a {
  display: grid;
  align-items: center;
  min-height: 44px;
  margin-top: 0.25em;
  color: color-mix(in srgb, var(--sorach-ink), var(--sorach-accent-hover) var(--sorach-hover));
  font-size: 1rem;
}
</style>
