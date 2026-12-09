<script setup lang="ts">
import { computed, h, mergeProps, useAttrs, useSlots, type VNode } from 'vue';
import { collapsibleAnatomy } from '@cocokits/machines/collapsible';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { Nodes, partIconNodes } from '../internal/own-content';
import { usePartIcon } from '../internal/use-part-icon';
import { SvgIcon } from '../svg-icon';
import { useCollapsibleContext } from './collapsible.context';
import type { CollapsibleIndicatorProps } from './collapsible.types';

defineOptions({ name: 'CckCollapsibleIndicator', inheritAttrs: false });

const props = withDefaults(defineProps<CollapsibleIndicatorProps>(), { as: 'span', asChild: false });
defineSlots<{
  /**
   * The icon to draw in place of the icon of the part. When not set, the part shows the icon its theme names, else
   * the default `chevron-down`.
   *
   * @example
   * <CollapsibleIndicator><SvgIcon icon-name="arrow-down" /></CollapsibleIndicator>
   */
  default?(): unknown;
}>();

const ctx = useCollapsibleContext('CollapsibleIndicator');
const themeAttrs = useThemeAttrs(collapsibleAnatomy);
const attrs = useAttrs();
const bound = computed(() => mergeProps(themeAttrs.value.indicator, attrs, { ...ctx.parts.value.indicator }));
const slots = useSlots();
const iconName = usePartIcon(collapsibleAnatomy.block, 'indicator');
/** Whether the part merges onto its slot child: `asChild`, or `as="template"`, which means the same. */
const merges = computed(() => props.asChild || props.as === 'template');
/** The content of the part: the author's, else its icon. With `asChild` the child's own children. */
const content = (own: VNode[] | undefined): VNode[] => partIconNodes(own, h(SvgIcon, { iconName: iconName.value }));
</script>

<template>
  <Primitive
    v-bind="bound"
    :as="as"
    :as-child="merges"
    :priority-attrs="['aria-hidden', 'data-state']"
    :as-child-content="content"
  >
    <slot v-if="merges" />
    <Nodes v-else :nodes="content(slots.default?.())" />
  </Primitive>
</template>
