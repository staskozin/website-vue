<script setup lang="ts">
import '~/assets/globals.css'
import AnalyticsConsent from '../components/AnalyticsConsent.vue'
import { useSorachAccess } from '../components/sorach/access'
import SorachDisclaimer from '../components/sorach/Disclaimer.vue'
import SorachDialogWindow from '../components/sorach/Dialog.vue'
import SorachHeader from '../components/sorach/Header.vue'
import { readBrowserValue, writeBrowserValue, type SorachDialog } from '../shared/sorach/browser-state'

type Theme = 'system' | 'light' | 'dark'
const accepted = useSorachAccess()
const savedTheme = ref<Theme>('system')
const theme = computed(() => accepted.value ? savedTheme.value : 'system')
const systemDark = ref(false)
const dark = computed(() => theme.value === 'dark' || (theme.value === 'system' && systemDark.value))
const animateTheme = ref(false)
const pointerFocus = ref(false)
const dialog = useState<SorachDialog | null>('sorach:dialog', () => null)
let colorScheme: MediaQueryList | undefined

function acceptDisclaimer() {
  accepted.value = true
  writeBrowserValue('accepted', true)
}

function onKeydown(event: KeyboardEvent) {
  if (['Tab', 'Enter', ' ', 'Escape'].includes(event.key) || event.key.startsWith('Arrow')) {
    pointerFocus.value = false
  }
}

function syncSystemTheme() {
  if (theme.value === 'system') animateTheme.value = false
  systemDark.value = colorScheme?.matches ?? false
}

function changeTheme(value: Theme) {
  const wasDark = dark.value
  savedTheme.value = value
  animateTheme.value = wasDark !== dark.value
  writeBrowserValue('theme', value)
}

// До первой отрисовки выставляем те же атрибуты, которыми затем управляет Nuxt.
useServerHead({
  script: [{
    innerHTML: `(() => {
      let mode
      try {
        if (JSON.parse(localStorage.getItem('sorach:accepted')) === true) {
          mode = JSON.parse(localStorage.getItem('sorach:theme'))
        }
      } catch {}
      if (mode !== 'light' && mode !== 'dark') mode = 'system'
      const root = document.documentElement
      root.dataset.sorachTheme = mode
      root.dataset.sorachDark = mode === 'dark' || (mode === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
    })()`,
  }],
})

onMounted(() => {
  accepted.value ??= readBrowserValue('accepted') === true
  window.addEventListener('keydown', onKeydown, true)
  const saved = readBrowserValue('theme')
  if (saved === 'light' || saved === 'dark') savedTheme.value = saved
  colorScheme = window.matchMedia('(prefers-color-scheme: dark)')
  syncSystemTheme()
  colorScheme.addEventListener('change', syncSystemTheme)
  useHead({
    htmlAttrs: {
      'data-sorach-theme': () => theme.value,
      'data-sorach-dark': () => String(dark.value),
    },
  })
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown, true)
  colorScheme?.removeEventListener('change', syncSystemTheme)
  dialog.value = null
})

useHead({
  link: [{ rel: 'icon', type: 'image/svg+xml', href: '/images/sorach/favicon.svg' }],
})
</script>

<template>
  <div class="sorach-shell" :class="{ 'sorach-animate-theme': animateTheme, 'sorach-pointer': pointerFocus }"
    @pointerdown.capture="pointerFocus = true" @transitionend.self="animateTheme = false">
    <SorachHeader v-if="accepted" :theme="theme" @theme="changeTheme" @about="dialog = { kind: 'about' }" />
    <main class="sorach-main">
      <SorachDisclaimer v-if="accepted === false" @accept="acceptDisclaimer" />
      <!-- Страница задаёт метаданные прямой ссылки ещё на сервере. -->
      <slot />
    </main>
    <template v-if="accepted">
      <AnalyticsConsent />
      <SorachDialogWindow :content="dialog" @close="dialog = null" />
    </template>
  </div>
</template>

<style>
/* Анимируем палитру один раз, включая цвета, которые наследуют дочерние элементы. */
@property --sorach-paper { syntax: "<color>"; inherits: true; initial-value: transparent; }
@property --sorach-ink { syntax: "<color>"; inherits: true; initial-value: transparent; }
@property --sorach-surface { syntax: "<color>"; inherits: true; initial-value: transparent; }
@property --sorach-round-glow { syntax: "<color>"; inherits: true; initial-value: transparent; }
@property --sorach-muted { syntax: "<color>"; inherits: true; initial-value: transparent; }
@property --sorach-border { syntax: "<color>"; inherits: true; initial-value: transparent; }
@property --sorach-accent { syntax: "<color>"; inherits: true; initial-value: transparent; }
@property --sorach-accent-hover { syntax: "<color>"; inherits: true; initial-value: transparent; }
@property --sorach-fill { syntax: "<color>"; inherits: true; initial-value: transparent; }
@property --sorach-on-fill { syntax: "<color>"; inherits: true; initial-value: transparent; }
@property --sorach-error { syntax: "<color>"; inherits: true; initial-value: transparent; }

/* Доля цвета при наведении меняется независимо от анимации палитры. */
@property --sorach-hover { syntax: "<percentage>"; inherits: false; initial-value: 0%; }

html:has(.sorach-dialog[open]) {
  overflow: hidden;
}

html:has(.sorach-dialog[open][data-page-scrollbar]) {
  scrollbar-gutter: stable;
}

/* Safari использует фон документа под нижней панелью браузера. */
html:has(.sorach-shell) {
  --sorach-night: #15202b;
  --sorach-paper: #eeeeee;
  --sorach-theme-duration: 0ms;
  --background-color: var(--sorach-paper);
  background-color: var(--background-color);
  color-scheme: light;

  &[data-sorach-dark="true"] {
    --sorach-paper: var(--sorach-night);
    color-scheme: dark;
  }
}

.sorach-shell {
  --sorach-gutter: 0.75rem;
  --sorach-header-padding: var(--sorach-gutter);
  --sorach-top: max(var(--sorach-gutter), env(safe-area-inset-top));
  --sorach-right: max(var(--sorach-gutter), env(safe-area-inset-right));
  --sorach-bottom: max(var(--sorach-gutter), env(safe-area-inset-bottom));
  --sorach-left: max(var(--sorach-gutter), env(safe-area-inset-left));

  --sorach-orange: #ff6600;
  --sorach-orange-light: #ff8b12;
  --sorach-ink: #333333;
  --sorach-round-glow: #ffffffa6;
  --sorach-accent: var(--sorach-orange);
  --sorach-accent-hover: #a74300;
  --sorach-fill: var(--sorach-orange);
  --sorach-on-fill: #fff;
  --sorach-error: #a31919;
  /* В обеих темах это 8%, 18% и 75% цвета текста на фоне страницы.
     Вложенные color-mix в рамке тега вызывают сбой WebKit на Windows. */
  --sorach-surface: #dfdfdf;
  --sorach-border: #cccccc;
  --sorach-muted: #626262;
  --link-color: var(--sorach-accent);
  --link-hover-color: var(--sorach-accent-hover);

  /* Цвета поверх видео и обложек не зависят от темы страницы. */
  --sorach-media-panel: #18181be8;
  --sorach-caption-filter: drop-shadow(0 0 1px #000) drop-shadow(0 1px 0 #0008);

  /* Шапка и фильтры учитывают ширину, занятую полосой прокрутки. */
  container-type: inline-size;
  box-sizing: border-box;
  min-height: 100vh;
  min-height: 100dvh;
  display: grid;
  grid-template-rows: auto 1fr;
  padding-bottom: var(--sorach-bottom);
  background: var(--sorach-paper);
  color: var(--sorach-ink);
  font-size: 1rem;
  line-height: 1.35;
}

@media screen and (min-width: 667px) {
  .sorach-shell {
    --sorach-gutter: 1.5rem;
    --sorach-header-padding: 1rem;
  }
}

.sorach-shell a {
  transition: none;
}

.sorach-shell :is(a:not(.cover-link, .logo-link), button) {
  --sorach-hover: 0%;
  --sorach-hover-border: color-mix(in srgb, var(--sorach-border), var(--sorach-muted) var(--sorach-hover));
  --sorach-hover-surface: color-mix(in srgb, transparent, var(--sorach-surface) var(--sorach-hover));
  --link-color: color-mix(in srgb, var(--sorach-accent), var(--link-hover-color) var(--sorach-hover));
  transition: none;

  @media (hover: hover) {
    &:not(:disabled):hover {
      --sorach-hover: 100%;
    }
  }

  @media (hover: hover) and (prefers-reduced-motion: no-preference) {
    &:not(:disabled, :hover) {
      transition: --sorach-hover 220ms ease-out;
    }
  }
}

@media (prefers-reduced-motion: no-preference) {
  html:has(.sorach-animate-theme) {
    --sorach-theme-duration: 300ms;
    transition-property: --sorach-paper;
  }

  .sorach-animate-theme {
    transition-property: --sorach-ink, --sorach-surface, --sorach-round-glow, --sorach-muted,
                         --sorach-border, --sorach-accent, --sorach-accent-hover,
                         --sorach-fill, --sorach-on-fill, --sorach-error;
  }

  html:has(.sorach-animate-theme),
  .sorach-animate-theme {
    transition-duration: var(--sorach-theme-duration);
    transition-timing-function: cubic-bezier(.4, 0, .2, 1);
  }
}

.sorach-shell:has(.sorach-feed) {
  height: 100vh;
  height: 100dvh;
  min-height: 190px;
}

.sorach-shell > .sorach-header {
  position: sticky;
  top: 0;
  background: inherit;
}

.sorach-shell > .consent-banner {
  font-size: 1.125rem;
  right: var(--sorach-right);
  bottom: var(--sorach-bottom);
  max-width: calc(100% - var(--sorach-left) - var(--sorach-right));
  max-height: calc(100dvh - var(--sorach-top) - var(--sorach-bottom));
  overflow: auto;
  overflow-wrap: anywhere;
  transition: box-shadow var(--sorach-theme-duration) cubic-bezier(.4, 0, .2, 1);
}

.sorach-shell > .consent-banner button {
  --button-bg: color-mix(in srgb, var(--sorach-fill), black calc(var(--sorach-hover) / 10));
  --button-hover: var(--button-bg);
  border-radius: 0.45em;
  color: var(--sorach-on-fill);
  font-weight: 600;
}

.sorach-shell > .consent-banner .decline {
  --button-bg: color-mix(in srgb, var(--sorach-surface), var(--sorach-border) var(--sorach-hover));
  color: var(--sorach-ink);
}

.sorach-shell > .consent-banner button:focus-visible {
  outline-color: var(--sorach-ink);
}

[data-sorach-dark="true"] .sorach-shell {
  --sorach-ink: #cccccc;
  --sorach-round-glow: #ffffff0e;
  --sorach-accent: var(--sorach-orange-light);
  --sorach-accent-hover: #ffad66;
  --sorach-fill: #c3672a;
  --sorach-on-fill: #e6e6e6;
  --sorach-error: #ffad9a;
  --sorach-surface: #242e38;
  --sorach-border: #363f48;
  --sorach-muted: #9ea1a4;
}

[data-sorach-dark="true"] .sorach-shell > .consent-banner {
  box-shadow: 0 8px 30px rgb(0 0 0 / 45%), inset 0 0 0 1px var(--sorach-border);
}

.sorach-shell .consent-banner .error {
  color: var(--sorach-error);
}

.sorach-main {
  grid-row: 2;
  min-width: 0;
  min-height: 0;
  margin-inline: var(--sorach-left) var(--sorach-right);
}

@media (width < 667px) and (orientation: portrait) {
  .sorach-main:has(.sorach-feed) {
    --sorach-full-width: 1;
    margin-inline: env(safe-area-inset-left) env(safe-area-inset-right);
  }
}

.sorach-shell :focus-visible {
  outline: 2px solid var(--sorach-accent);
  outline-offset: 2px;
}

/* Safari применяет :focus-visible и к автофокусу диалога после тапа. */
.sorach-shell.sorach-pointer :focus-visible {
  outline: none;
}

.sorach-round {
  --round-base: color-mix(in srgb, var(--sorach-surface) 70%, var(--sorach-paper));
  --round-icon: var(--sorach-ink);
  display: grid;
  place-items: center;
  flex: none;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background:
    radial-gradient(ellipse 78% 90% at 50% 0%, var(--sorach-round-glow), transparent),
    linear-gradient(transparent, #0000000e),
    color-mix(in srgb, var(--round-base), var(--round-icon) calc(var(--sorach-hover) / 10));
  box-shadow: inset 0 1px 0 #ffffff1f, 0 2px 5px #0000000d;
  color: var(--round-icon);
  cursor: pointer;
}

.sorach-round:enabled:active {
  box-shadow: inset 0 2px 4px #0002;
}

.sorach-feed .sorach-round {
  box-sizing: border-box;
  width: var(--sp-size, 48px);
  height: var(--sp-size, 48px);
}

.clip-tools .sorach-round,
.sp[data-actions='overlay'] .clip-button,
.feed-track:has(> .sp-nav-overlay:not([hidden])) ~ .feed-nav .sorach-round {
  --round-base: #2d2d30db;
  --round-icon: white;
  --sorach-round-glow: #ffffff0e;
}

@media (forced-colors: active) {
  .sorach-round {
    border: 1px solid ButtonText;
  }
}

.sorach-round svg {
  width: 22px;
  height: 22px;
}
</style>
