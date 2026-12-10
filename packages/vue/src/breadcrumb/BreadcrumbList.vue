<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { breadcrumbAnatomy, getBreadcrumbProps } from '@cocokits/machines/breadcrumb';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import type { BreadcrumbListProps } from './breadcrumb.types';

defineOptions({ name: 'CckBreadcrumbList', inheritAttrs: false });

withDefaults(defineProps<BreadcrumbListProps>(), { as: 'ol', asChild: false });
defineSlots<{
  /**
   * The items and the separators, as direct children. When not set, the list is empty.
   *
   * @example
   * <BreadcrumbList><BreadcrumbItem>...</BreadcrumbItem></BreadcrumbList>
   */
  default?(): unknown;
}>();

const attrs = useAttrs();
const themeAttrs = useThemeAttrs(breadcrumbAnatomy);
const parts = getBreadcrumbProps();
const bound = computed(() => mergeProps(themeAttrs.value.list, attrs, { ...parts.list }));
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="asChild"><slot /></Primitive>
</template>
