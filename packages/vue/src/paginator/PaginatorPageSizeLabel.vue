<script setup lang="ts">
import { computed, createTextVNode, mergeProps, useAttrs, type VNode } from 'vue';
import { paginatorAnatomy } from '@cocokits/machines/paginator';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { Nodes } from '../internal/own-content';
import { usePaginatorContext } from './paginator.context';
import type { PaginatorPageSizeLabelProps } from './paginator.types';

defineOptions({ name: 'CckPaginatorPageSizeLabel', inheritAttrs: false });

const props = withDefaults(defineProps<PaginatorPageSizeLabelProps>(), { as: 'span', asChild: false });
defineSlots<{
  /**
   * The element to put the text in, when you use `asChild`. The part writes `labels.pageSize` into it. When not set, the part renders its own element.
   *
   * @example
   * <PaginatorPageSizeLabel as-child><b /></PaginatorPageSizeLabel>
   *
   * @cckSemantic none
   * @cckParity The `asChild` host element; the part takes no children.
   */
  default?(): unknown;
}>();

const { view } = usePaginatorContext('PaginatorPageSizeLabel');
const themeAttrs = useThemeAttrs(paginatorAnatomy);
const attrs = useAttrs();
const bound = computed(() => mergeProps(themeAttrs.value.pageSizeLabel, attrs, { ...view.value.parts.pageSizeLabel }));
/** Whether the part merges onto its slot child: `asChild`, or `as="template"`, which means the same. */
const merges = computed(() => props.asChild || props.as === 'template');
const content = (): VNode[] => [createTextVNode(view.value.labels.pageSize)];
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="merges" :as-child-content="content">
    <slot v-if="merges" />
    <Nodes v-else :nodes="content()" />
  </Primitive>
</template>
