<script setup lang="ts">
import Logo from './Logo.vue'
import Icon from './Icon.vue'
import { catalogLocation } from '../../shared/sorach/catalog'
import { SORACH_PATH } from '../../shared/sorach/collection'
import { isPlainLinkClick, useSorachCatalogTransfer } from './catalog-navigation'

type Theme = 'system' | 'light' | 'dark'

defineProps<{ theme: Theme }>()
const emit = defineEmits<{ theme: [value: Theme]; about: [] }>()
const router = useRouter()
const transfer = useSorachCatalogTransfer()
const catalogTarget = computed(() => transfer.value?.kind === 'viewing'
  ? transfer.value.origin.location
  : catalogLocation())

const themes = [
  { value: 'system', label: 'Системная' },
  { value: 'light', label: 'Светлая' },
  { value: 'dark', label: 'Тёмная' },
] as const

const picker = useTemplateRef('picker')
const trigger = useTemplateRef('trigger')
const menuId = useId()
const open = ref(false)

function closeMenu(restoreFocus = false) {
  open.value = false
  if (restoreFocus) trigger.value?.focus()
}

function onOutsideClick(event: PointerEvent) {
  if (open.value && !picker.value?.contains(event.target as Node)) closeMenu()
}

function followCatalog(event: MouseEvent, navigate: (event: MouseEvent) => unknown) {
  if (transfer.value?.kind === 'viewing' && isPlainLinkClick(event)) {
    event.preventDefault()
    router.back()
  } else {
    void navigate(event)
  }
}

onMounted(() => document.addEventListener('pointerdown', onOutsideClick))
onBeforeUnmount(() => document.removeEventListener('pointerdown', onOutsideClick))
</script>

<template>
  <header class="sorach-header">
    <nav aria-label="Навигация Сорача">
      <NuxtLink class="logo-link" :to="{ path: SORACH_PATH, force: true }" aria-label="Сорач — открыть случайный ролик">
        <Logo />
      </NuxtLink>
      <NuxtLink v-slot="{ href, navigate, isExactActive }" :to="catalogTarget" custom>
        <span v-if="isExactActive" class="nav-button" aria-current="page">Каталог</span>
        <a v-else :href="href ?? undefined" class="nav-button catalog-link"
          @click="followCatalog($event, navigate)">Каталог</a>
      </NuxtLink>
      <button type="button" class="nav-button" @click="emit('about')">Что?</button>
      <NuxtLink class="nav-button" to="/">Главная</NuxtLink>
    </nav>

    <div ref="picker" class="theme-picker" @keydown.esc.stop="closeMenu(true)">
      <button ref="trigger" type="button" class="sorach-round" aria-label="Тема оформления"
        :title="'Тема оформления — ' + themes.find(option => option.value === theme)?.label"
        :aria-controls="menuId" :aria-expanded="open" @click="open = !open">
        <Icon v-for="option in themes" :key="option.value" :name="option.value" :class="option.value" />
      </button>
      <div v-show="open" :id="menuId" class="theme-menu" role="group" aria-label="Тема оформления">
        <button v-for="option in themes" :key="option.value" type="button"
          :aria-pressed="theme === option.value"
          @click="emit('theme', option.value); closeMenu(true)">
          <Icon :name="option.value" />
          <span>{{ option.label }}</span>
          <Icon v-if="theme === option.value" name="check" />
        </button>
      </div>
    </div>
  </header>
</template>

<style scoped>
.sorach-header {
  position: relative;
  z-index: 2;
  display: flex;
  justify-content: space-between;
}

nav {
  --item-padding: clamp(0.1875rem, 4cqi - 0.625rem, 1rem);
  display: flex;
  flex-wrap: wrap;
}

/* Отступы входят в область нажатия каждого пункта. */
nav > *,
.theme-picker {
  padding-block: max(var(--sorach-header-padding), env(safe-area-inset-top)) var(--sorach-header-padding);
}

nav > * {
  /* Поверх расширенной зоны переключателя остаются только сами ссылки и кнопки. */
  z-index: 1;
  display: flex;
  align-items: center;
  padding-inline: var(--item-padding);
}

nav > :focus-visible {
  outline-offset: -2px;
}

.logo-link {
  flex: 0 0 auto;
  width: clamp(60px, 50cqi - 76px, 120px);
  padding-left: var(--sorach-left);
  color: var(--sorach-ink);
}

@media screen and (min-width: 667px) {
  .logo-link {
    width: min(18cqi, 156px);
  }
}

.logo-link:hover {
  color: var(--sorach-ink);
}

.nav-button {
  border: 0;
  border-radius: 0;
  background: transparent;
  color: var(--link-color);
  font: inherit;
  font-size: clamp(0.8125rem, 4cqi, 1.125rem);
  white-space: nowrap;
  cursor: pointer;
}

.nav-button[aria-current='page'] {
  color: inherit;
  cursor: default;
}

.theme-picker {
  position: relative;
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  padding-right: var(--sorach-right);
}

.theme-picker > button::after {
  content: "";
  position: absolute;
  inset: 0 0 0 -8px;
}

.theme-menu {
  position: absolute;
  top: 100%;
  right: var(--sorach-right);
  display: grid;
  width: min(10.25em, 80cqi);
  overflow-wrap: anywhere;
  gap: 0.125em;
  padding: 0.25em;
  border: 1px solid var(--sorach-border);
  border-radius: 0.75em;
  background: var(--sorach-paper);
  box-shadow: 0 8px 28px #0003;
}

.theme-menu button {
  display: grid;
  grid-template-columns: 1.25em 1fr 1.25em;
  align-items: center;
  gap: 0.5625em;
  padding: 0.5em;
  border: 0;
  border-radius: 0.5em;
  background: var(--sorach-hover-surface);
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.theme-menu button[aria-pressed='true'] {
  background: var(--sorach-surface);
}

.theme-menu button svg {
  width: 1.125em;
  height: 1.125em;
}

.theme-picker > button {
  width: 46px;
  height: 46px;
}

@media (width < 667px) {
  nav {
    flex-grow: 1;
    padding-right: var(--item-padding);
  }

  .logo-link,
  nav > :last-child {
    margin-right: auto;
  }

  .theme-picker > button {
    width: 38px;
    height: 38px;
  }

  .theme-picker > button svg {
    width: 20px;
    height: 20px;
  }
}

[data-sorach-theme="dark"] .theme-picker > button svg:not(.dark),
[data-sorach-theme="light"] .theme-picker > button svg:not(.light),
html:not([data-sorach-theme="dark"], [data-sorach-theme="light"]) .theme-picker > button svg:not(.system) {
  display: none;
}
</style>
