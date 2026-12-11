<script setup lang="ts">
import { useSlots } from 'vue';
import { Nodes } from '../internal/own-content';
import { Primitive } from '@cocokits/vue-core';
import { usePaginatorControl } from './use-paginator-control';
import type { PaginatorFirstProps } from './paginator.types';

defineOptions({ name: 'CckPaginatorFirst', inheritAttrs: false });

const props = withDefaults(defineProps<PaginatorFirstProps>(), { as: 'button', asChild: false });
defineSlots<{
  /**
   * Content that replaces the icon of the control. When not set, the control draws its icon.
   *
   * @example
   * <PaginatorFirst>First</PaginatorFirst>
   *
   * @cckSemantic paginator.default
   */
  default?(): unknown;
}>();

const slots = useSlots();
const { bound, merges, content, priorityAttrs } = usePaginatorControl('first', props);
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="merges" :priority-attrs="priorityAttrs" :as-child-content="content">
    <slot v-if="merges" />
    <Nodes v-else :nodes="content(slots.default?.())" />
  </Primitive>
</template>
