<script setup lang="ts">
import { computed, createTextVNode, mergeProps, useAttrs, useSlots, type VNode } from 'vue';
import { paginatorAnatomy } from '@cocokits/machines/paginator';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { Nodes, partIconNodes } from '../internal/own-content';
import { usePaginatorContext } from './paginator.context';
import type { PaginatorEllipsisProps } from './paginator.types';

defineOptions({ name: 'CckPaginatorEllipsis', inheritAttrs: false });

const props = withDefaults(defineProps<PaginatorEllipsisProps>(), { as: 'span', asChild: false });
defineSlots<{
  /**
   * Content that replaces the "…". When not set, the ellipsis shows "…".
   *
   * @example
   * <PaginatorEllipsis>More</PaginatorEllipsis>
   *
   * @cckSemantic paginator.default
   */
  default?(): unknown;
}>();

const { view } = usePaginatorContext('PaginatorEllipsis');
const themeAttrs = useThemeAttrs(paginatorAnatomy);
const attrs = useAttrs();
const slots = useSlots();
const bound = computed(() => mergeProps(themeAttrs.value.ellipsis, attrs, { ...view.value.parts.ellipsis }));
/** Whether the part merges onto its slot child: `asChild`, or `as="template"`, which means the same. */
const merges = computed(() => props.asChild || props.as === 'template');
const content = (own: VNode[] | undefined): VNode[] => partIconNodes(own, createTextVNode('…'));
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="merges" :as-child-content="content">
    <slot v-if="merges" />
    <Nodes v-else :nodes="content(slots.default?.())" />
  </Primitive>
</template>
