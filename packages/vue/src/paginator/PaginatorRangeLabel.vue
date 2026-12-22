<script setup lang="ts">
import { computed, createTextVNode, mergeProps, useAttrs, type VNode } from 'vue';
import { getRangeDetails, paginatorAnatomy } from '@cocokits/machines/paginator';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { Nodes } from '../internal/own-content';
import { usePaginatorContext } from './paginator.context';
import type { PaginatorRangeLabelProps } from './paginator.types';

defineOptions({ name: 'CckPaginatorRangeLabel', inheritAttrs: false });

const props = withDefaults(defineProps<PaginatorRangeLabelProps>(), { as: 'div', asChild: false });
defineSlots<{
  /**
   * The element to put the range text in, when you use `asChild`. The part writes `labels.range` into it. When not set, the part renders its own element.
   *
   * @example
   * <PaginatorRangeLabel as-child><p /></PaginatorRangeLabel>
   *
   * @cckSemantic none
   * @cckParity The `asChild` host element; the part takes no children.
   */
  default?(): unknown;
}>();

const { view } = usePaginatorContext('PaginatorRangeLabel');
const themeAttrs = useThemeAttrs(paginatorAnatomy);
const attrs = useAttrs();
const bound = computed(() => mergeProps(themeAttrs.value.rangeLabel, attrs, { ...view.value.parts.rangeLabel }));
/** Whether the part merges onto its slot child: `asChild`, or `as="template"`, which means the same. */
const merges = computed(() => props.asChild || props.as === 'template');
const content = (): VNode[] => [
  createTextVNode(
    view.value.labels.range(
      getRangeDetails(view.value.pageIndex, view.value.pageSize, view.value.length, view.value.format),
    ),
  ),
];
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="merges" :as-child-content="content">
    <slot v-if="merges" />
    <Nodes v-else :nodes="content()" />
  </Primitive>
</template>
