<script setup lang="ts">
import { computed, h, mergeProps, useAttrs, useSlots, type VNode } from 'vue';
import { breadcrumbAnatomy, getBreadcrumbProps } from '@cocokits/machines/breadcrumb';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { Nodes, partIconNodes } from '../internal/own-content';
import { usePartIcon } from '../internal/use-part-icon';
import { SvgIcon } from '../svg-icon';
import type { BreadcrumbSeparatorProps } from './breadcrumb.types';

defineOptions({ name: 'CckBreadcrumbSeparator', inheritAttrs: false });

const props = withDefaults(defineProps<BreadcrumbSeparatorProps>(), { as: 'li', asChild: false });
defineSlots<{
  /**
   * Your own mark, such as a text or an icon. When not set, the part draws the icon its theme names, else the default `chevron-right`.
   *
   * @example
   * <BreadcrumbSeparator>/</BreadcrumbSeparator>
   */
  default?(): unknown;
}>();

const attrs = useAttrs();
const slots = useSlots();
const themeAttrs = useThemeAttrs(breadcrumbAnatomy);
const parts = getBreadcrumbProps();
const iconName = usePartIcon(breadcrumbAnatomy.block, 'separator');
/** Whether the part merges onto its slot child: `asChild`, or `as="template"`, which means the same. */
const merges = computed(() => props.asChild || props.as === 'template');
/** The content of the part: the author's, else its icon. */
const content = (own: VNode[] | undefined): VNode[] => partIconNodes(own, h(SvgIcon, { iconName: iconName.value }));
const bound = computed(() => mergeProps(themeAttrs.value.separator, attrs, { ...parts.separator }));
const priorityAttrs = ['aria-hidden'];
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="merges" :as-child-content="content" :priority-attrs="priorityAttrs">
    <slot v-if="merges" />
    <Nodes v-else :nodes="content(slots.default?.())" />
  </Primitive>
</template>
