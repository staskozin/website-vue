<script setup lang="ts">
import '~/assets/globals.css'
import AnalyticsConsent from '../components/AnalyticsConsent.vue'
import SorachDialogWindow from '../components/sorach/Dialog.vue'
import SorachHeader from '../components/sorach/Header.vue'
import { readBrowserValue, writeBrowserValue, type SorachDialog } from '../shared/sorach/browser-state'

type Theme = 'system' | 'light' | 'dark'
const theme = ref<Theme>('system')
const systemDark = ref(false)
const dark = computed(() => theme.value === 'dark' || (theme.value === 'system' && systemDark.value))
const dialog = useState<SorachDialog | null>('sorach:dialog', () => null)
let colorScheme: MediaQueryList | undefined

function syncSystemTheme() {
  systemDark.value = colorScheme?.matches ?? false
}

function changeTheme(value: Theme) {
  theme.value = value
  writeBrowserValue('theme', value)
}

onMounted(() => {
  const saved = readBrowserValue('theme')
  if (saved === 'light' || saved === 'dark') theme.value = saved
  colorScheme = window.matchMedia('(prefers-color-scheme: dark)')
  syncSystemTheme()
  colorScheme.addEventListener('change', syncSystemTheme)
})
onBeforeUnmount(() => {
  colorScheme?.removeEventListener('change', syncSystemTheme)
  dialog.value = null
})

useHead({
  link: [{ rel: 'icon', type: 'image/svg+xml', href: '/images/sorach/favicon.svg' }],
})
</script>

<template>
  <div class="sorach-shell" :class="{ 'sorach-dark': dark }">
    <SorachHeader :theme="theme" :dark="dark" @theme="changeTheme" @about="dialog = { kind: 'about' }" />
    <main class="sorach-main">
      <slot />
    </main>
    <AnalyticsConsent />
    <SorachDialogWindow :content="dialog" @close="dialog = null" />
  </div>
</template>

<style>
html:has(.sorach-dialog[open]),
body:has(.sorach-dialog[open]) {
  overflow: hidden;
}

.sorach-shell {
  --sorach-paper: #f7f7f7;
  --sorach-ink: #202020;
  --sorach-surface: #eaeae7;
  --sorach-muted: #636360;
  --sorach-border: #d8d4cf;
  --sorach-post: #f1ebe3;
  --sorach-link: #9d3700;
  --sorach-accent: #ff8317;
  --background-color: var(--sorach-paper);
  --link-color: var(--sorach-link);
  box-sizing: border-box;
  min-height: 100vh;
  min-height: 100dvh;
  display: grid;
  grid-template-rows: auto 1fr;
  padding: 0 max(10px, env(safe-area-inset-right)) max(8px, env(safe-area-inset-bottom)) max(10px, env(safe-area-inset-left));
  background: var(--sorach-paper);
  color: var(--sorach-ink);
  color-scheme: light;
  font-size: 16px;
  line-height: 1.35;
  transition: background-color 300ms cubic-bezier(.4, 0, .2, 1), color 300ms cubic-bezier(.4, 0, .2, 1);
}

.sorach-shell:has(.sorach-feed) {
  height: 100vh;
  height: 100dvh;
  min-height: 190px;
}

.sorach-shell > .sorach-header {
  position: sticky;
  top: 0;
  padding-block: max(8px, env(safe-area-inset-top)) clamp(5px, 1.2dvh, 14px);
  background: inherit;
}

.sorach-shell > .consent-banner {
  max-width: calc(100% - 24px);
}

.sorach-shell.sorach-dark {
  --sorach-paper: #202020;
  --sorach-ink: #eee;
  --sorach-surface: #393939;
  --sorach-muted: #bcbcbc;
  --sorach-border: #534c53;
  --sorach-post: #222638;
  --sorach-link: #ffab66;
  color-scheme: dark;
}

.sorach-dark .consent-banner .error {
  color: #ffad9a;
}

.sorach-main {
  min-width: 0;
  min-height: 0;
}

.sorach-shell :focus-visible {
  outline: 2px solid var(--sorach-accent);
  outline-offset: 2px;
}

.sorach-round {
  display: grid;
  place-items: center;
  flex: none;
  padding: 0;
  border: 1px solid var(--sorach-border);
  border-radius: 50%;
  background: var(--sorach-surface);
  color: var(--sorach-ink);
  cursor: pointer;
}

.sorach-round svg {
  width: 22px;
  height: 22px;
}

.sorach-round:hover {
  border-color: var(--sorach-muted);
}

@media (prefers-reduced-motion: reduce) {
  .sorach-shell {
    transition: none;
  }
}
</style>
