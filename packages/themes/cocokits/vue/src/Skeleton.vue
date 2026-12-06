<script setup lang="ts">
import { Skeleton as BaseSkeleton } from '@cocokits/vue/skeleton';
import { provideThemeOptions } from '@cocokits/vue-core';
import type { SkeletonProps } from './skeleton.types';

defineOptions({ name: 'Skeleton' });

const props = withDefaults(defineProps<SkeletonProps>(), {
  shape: undefined,
  animation: undefined,
});

provideThemeOptions('skeleton', () => ({ shape: props.shape, animation: props.animation }));
</script>

<template>
  <BaseSkeleton />
</template>
