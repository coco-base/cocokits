<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { breadcrumbAnatomy, getBreadcrumbProps } from '@cocokits/machines/breadcrumb';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import type { BreadcrumbItemProps } from './breadcrumb.types';

defineOptions({ name: 'CckBreadcrumbItem', inheritAttrs: false });

withDefaults(defineProps<BreadcrumbItemProps>(), { as: 'li', asChild: false });
defineSlots<{
  /**
   * One link, the page, or an ellipsis with its control. When not set, the item is empty.
   *
   * @example
   * <BreadcrumbItem><BreadcrumbLink href="/">Home</BreadcrumbLink></BreadcrumbItem>
   */
  default?(): unknown;
}>();

const attrs = useAttrs();
const themeAttrs = useThemeAttrs(breadcrumbAnatomy);
const parts = getBreadcrumbProps();
const bound = computed(() => mergeProps(themeAttrs.value.item, attrs, { ...parts.item }));
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="asChild"><slot /></Primitive>
</template>
