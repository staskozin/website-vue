<script setup lang="ts">
import { coverPath, mediaUrl } from '../../shared/sorach/collection'

const props = defineProps<{ file: string }>()
const emit = defineEmits<{ dimensions: [width: number, height: number] }>()

function loaded(event: Event) {
  const image = event.target as HTMLImageElement
  image.style.setProperty('--cover-ratio', String(image.naturalWidth / image.naturalHeight))
  emit('dimensions', image.naturalWidth, image.naturalHeight)
}

function fallback(event: Event) {
  const image = event.target as HTMLImageElement
  if (image.src.endsWith('.webp')) image.src = mediaUrl(coverPath(props.file, 'jpg'))
  else image.hidden = true
}
</script>

<template>
  <img :key="file" :src="mediaUrl(coverPath(file, 'webp'))" alt="" draggable="false"
    @load="loaded" @error="fallback">
</template>
