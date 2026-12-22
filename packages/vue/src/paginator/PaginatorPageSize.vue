<script setup lang="ts">
import { computed, h, mergeProps, useAttrs, type VNode } from 'vue';
import { paginatorAnatomy } from '@cocokits/machines/paginator';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { Nodes } from '../internal/own-content';
import { usePaginatorContext } from './paginator.context';
import { PaginatorPageSizeSelect } from './paginator-page-size-select';
import type { PaginatorPageSizeProps } from './paginator.types';

defineOptions({ name: 'CckPaginatorPageSize', inheritAttrs: false });

const props = withDefaults(defineProps<PaginatorPageSizeProps>(), { as: 'div', asChild: false });
defineSlots<{
  /**
   * The element to put the Select in, when you use `asChild`. The part writes the Select, or the size as text, into it. When not set, the part renders its own element.
   *
   * @example
   * <PaginatorPageSize as-child><section /></PaginatorPageSize>
   *
   * @cckSemantic none
   * @cckParity The `asChild` host element; the part takes no children.
   */
  default?(): unknown;
}>();

const { view } = usePaginatorContext('PaginatorPageSize');
const themeAttrs = useThemeAttrs(paginatorAnatomy);
const attrs = useAttrs();
const bound = computed(() => mergeProps(themeAttrs.value.pageSize, attrs, { ...view.value.parts.pageSize }));
/** Whether the part merges onto its slot child: `asChild`, or `as="template"`, which means the same. */
const merges = computed(() => props.asChild || props.as === 'template');
const content = (): VNode[] => [h(PaginatorPageSizeSelect)];
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="merges" :as-child-content="content">
    <slot v-if="merges" />
    <Nodes v-else :nodes="content()" />
  </Primitive>
</template>
