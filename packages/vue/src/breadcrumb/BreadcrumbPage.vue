<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { breadcrumbAnatomy, getBreadcrumbProps } from '@cocokits/machines/breadcrumb';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import type { BreadcrumbPageProps } from './breadcrumb.types';

defineOptions({ name: 'CckBreadcrumbPage', inheritAttrs: false });

withDefaults(defineProps<BreadcrumbPageProps>(), { as: 'span', asChild: false });
defineSlots<{
  /**
   * The text of the current page, with an icon if you like. When not set, the page is empty.
   *
   * @example
   * <BreadcrumbPage>Order 1042</BreadcrumbPage>
   */
  default?(): unknown;
}>();

const attrs = useAttrs();
const themeAttrs = useThemeAttrs(breadcrumbAnatomy);
const parts = getBreadcrumbProps();
const bound = computed(() => mergeProps(themeAttrs.value.page, attrs, { ...parts.page }));
const priorityAttrs = ['aria-current'];
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="asChild" :priority-attrs="priorityAttrs"><slot /></Primitive>
</template>
