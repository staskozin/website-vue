<script setup lang="ts">
import { createPlayerLayout, type NavigationLayout } from './player-dom'

const props = defineProps<{
  presentation: number
  videoWidth: number
  videoHeight: number
  actionCount: number
  idle: boolean
}>()

const emit = defineEmits<{ navigation: [layout: NavigationLayout] }>()
const root = useTemplateRef('root')
const caption = useTemplateRef('caption')
const actions = useTemplateRef('actions')
let controller: ReturnType<typeof createPlayerLayout> | undefined

onMounted(() => {
  if (!root.value || !caption.value || !actions.value) return
  controller = createPlayerLayout(root.value, caption.value, actions.value, () => props,
    layout => emit('navigation', layout))
})

watch(
  () => [props.presentation, props.videoWidth, props.videoHeight, props.actionCount],
  ([id], [previousId]) => {
    if (id !== previousId && caption.value) caption.value.scrollTop = 0
    controller?.update()
  },
  { flush: 'post' },
)
onBeforeUnmount(() => controller?.destroy())
</script>

<template>
  <!-- Классами раскладки управляет player-dom. Смена idle не должна их сбрасывать. -->
  <div ref="root" class="sp" :data-idle="idle || undefined">
    <div class="sp-frame">
      <div class="sp-media"><slot /></div>
      <div ref="caption" class="sp-caption" data-feed-scroll><slot name="caption" /></div>
      <div ref="actions" class="sp-actions"><slot name="actions" /></div>
      <slot name="status" />
    </div>
  </div>
</template>

<style scoped>
.sp {
  position: relative;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow-x: clip;
  container-type: size;
}

.sp-frame,
.sp-media {
  position: absolute;
}

.sp-frame {
  inset: 0;
}

.sp-media {
  --sp-radius: 0.75rem;
  left: var(--sp-video-x, 0);
  top: var(--sp-video-y, 0);
  width: var(--sp-video-w, 100%);
  height: var(--sp-video-h, 100%);
}

.sp-phone .sp-media {
  --sp-radius: 0rem;
}

.sp-caption,
.sp-actions {
  position: absolute;
  top: var(--sp-row-top);
  transition: opacity 160ms;
}

.sp-caption {
  bottom: var(--sp-text-bottom, 48px);
  left: var(--sp-text-x, 16px);
  width: var(--sp-text-w, calc(100% - 142px));
  max-height: var(--sp-text-max-h, 50%);
  overflow-wrap: anywhere;
  overflow: auto;
  overscroll-behavior: contain;
}

.sp[data-caption='left'] .sp-caption {
  text-align: right;
}

.sp[data-caption='overlay'] .sp-caption {
  /* Тень снаружи прокручиваемого блока не обрезается по его границам. */
  filter: var(--sorach-caption-filter);
}

.sp-actions {
  bottom: var(--sp-actions-bottom, 48px);
  left: var(--sp-actions-x);
  right: auto;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--sp-action-gap, 6px);
}

.sp:not([data-actions]) .sp-actions {
  left: auto;
  right: 16px;
}

.sp-horizontal .sp-actions {
  flex-direction: row;
}

@media (hover: hover) and (pointer: fine) {
  .sp-auto-hide[data-idle][data-caption='overlay'] .sp-caption:not(:focus-within),
  .sp-auto-hide[data-idle][data-actions='overlay'] .sp-actions:not(:focus-within) {
    opacity: 0;
    pointer-events: none;
  }
}
</style>
