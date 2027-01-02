<script setup lang="ts">
import { createPlayerLayout } from './player-dom'

const props = defineProps<{
  presentation: number
  videoWidth: number
  videoHeight: number
  actionCount: number
  idle: boolean
}>()

const root = useTemplateRef('root')
const caption = useTemplateRef('caption')
const actions = useTemplateRef('actions')
let controller: ReturnType<typeof createPlayerLayout> | undefined

onMounted(() => {
  if (!root.value || !caption.value || !actions.value) return
  controller = createPlayerLayout(root.value, caption.value, actions.value, () => props)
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
      <div ref="caption" class="sp-caption"><slot name="caption" /></div>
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
  overflow: clip;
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
  overflow: clip;
  border-radius: 12px;
  left: var(--sp-video-x, 0);
  top: var(--sp-video-y, 0);
  width: var(--sp-video-w, 100%);
  height: var(--sp-video-h, 100%);
}

.sp-media > :slotted(video) {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.sp-phone .sp-media {
  border-radius: 0;
}

.sp-phone .sp-media > :slotted(video:not(:fullscreen)) {
  object-fit: cover;
}

.sp-caption,
.sp-actions {
  position: absolute;
  top: var(--sp-row-top);
  transition: opacity 160ms;
}

.sp-caption {
  bottom: var(--sp-text-bottom, 56px);
  left: var(--sp-text-x, 12px);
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
  bottom: var(--sp-actions-bottom, 56px);
  left: var(--sp-actions-x);
  right: auto;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--sp-action-gap, 6px);
}

.sp:not([data-actions]) .sp-actions {
  left: auto;
  right: 12px;
}

.sp-actions > :slotted(button) {
  box-sizing: border-box;
  width: var(--sp-size, 38px);
  height: var(--sp-size, 38px);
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
