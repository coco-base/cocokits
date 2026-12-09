<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { getSkeletonProps, skeletonAnatomy } from '@cocokits/machines/skeleton';
import { useThemeAttrs } from '@cocokits/vue-core';

defineOptions({ name: 'CckSkeleton', inheritAttrs: false });

const themeAttrs = useThemeAttrs(skeletonAnatomy);
const attrs = useAttrs();
const parts = getSkeletonProps();
// The machine props come last: the author's `aria-hidden` never wins.
const bound = computed(() => mergeProps(themeAttrs.value.root, attrs, { ...parts.root }));
</script>

<template>
  <span v-bind="bound" />
</template>
