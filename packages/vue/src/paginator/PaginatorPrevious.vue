<script setup lang="ts">
import { useSlots } from 'vue';
import { Nodes } from '../internal/own-content';
import { Primitive } from '@cocokits/vue-core';
import { usePaginatorControl } from './use-paginator-control';
import type { PaginatorPreviousProps } from './paginator.types';

defineOptions({ name: 'CckPaginatorPrevious', inheritAttrs: false });

const props = withDefaults(defineProps<PaginatorPreviousProps>(), { as: 'button', asChild: false });
defineSlots<{
  /**
   * Content that replaces the icon of the control. When not set, the control draws its icon.
   *
   * @example
   * <PaginatorPrevious>Previous</PaginatorPrevious>
   *
   * @cckSemantic paginator.default
   */
  default?(): unknown;
}>();

const slots = useSlots();
const { bound, merges, content, priorityAttrs } = usePaginatorControl('previous', props);
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="merges" :priority-attrs="priorityAttrs" :as-child-content="content">
    <slot v-if="merges" />
    <Nodes v-else :nodes="content(slots.default?.())" />
  </Primitive>
</template>
