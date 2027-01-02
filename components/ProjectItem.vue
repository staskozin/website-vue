<template>
  <component
    :is="props.href ? 'a' : 'div'"
    class="project"
    :href="props.href"
  >
    <ImageResponsive>
      <slot />
    </ImageResponsive>
    <span class="text">{{ props.text }}</span>
  </component>
</template>

<script setup lang="ts">
const props = defineProps<{
  href?: string
  text: string
}>()
</script>

<style scoped>
.project {
  display: block;
  width: 100%;
}

.project>div {
  margin-bottom: calc(1em / 6);
}

.text {
  line-height: 1.25;
}
</style>
