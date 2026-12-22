<script setup lang="ts">
import { computed, createTextVNode, mergeProps, useAttrs, useSlots, type VNode } from 'vue';
import { paginatorAnatomy } from '@cocokits/machines/paginator';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { Nodes, partIconNodes } from '../internal/own-content';
import { PAGINATOR_BUTTON_PRIORITY_ATTRS, paginatorButtonAttrs } from './paginator-button';
import { usePaginatorContext } from './paginator.context';
import type { PaginatorItemProps } from './paginator.types';

defineOptions({ name: 'CckPaginatorItem', inheritAttrs: false });

const props = withDefaults(defineProps<PaginatorItemProps>(), { as: 'button', asChild: false });
defineSlots<{
  /**
   * Content that replaces the page number. When not set, the item shows `pageIndex + 1` in the locale of the app.
   *
   * @example
   * <PaginatorItem :page-index="2">Third</PaginatorItem>
   *
   * @cckSemantic paginator.default
   */
  default?(): unknown;
}>();

const ctx = usePaginatorContext('PaginatorItem');
const themeAttrs = useThemeAttrs(paginatorAnatomy);
const attrs = useAttrs();
const slots = useSlots();
const bound = computed(() =>
  mergeProps(
    themeAttrs.value.item,
    attrs,
    paginatorButtonAttrs(ctx.view.value.parts.item(props.pageIndex), props.as, props.asChild),
    {
      onClick: (event: MouseEvent) => {
        if (event.defaultPrevented) return;
        ctx.press(props.pageIndex);
      },
    },
  ),
);
/** Whether the part merges onto its slot child: `asChild`, or `as="template"`, which means the same. */
const merges = computed(() => props.asChild || props.as === 'template');
const content = (own: VNode[] | undefined): VNode[] =>
  partIconNodes(own, createTextVNode(ctx.view.value.format(props.pageIndex + 1)));
</script>

<template>
  <Primitive
    v-bind="bound"
    :as="as"
    :as-child="merges"
    :priority-attrs="PAGINATOR_BUTTON_PRIORITY_ATTRS"
    :as-child-content="content"
  >
    <slot v-if="merges" />
    <Nodes v-else :nodes="content(slots.default?.())" />
  </Primitive>
</template>
