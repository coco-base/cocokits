<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { breadcrumbAnatomy, getBreadcrumbProps } from '@cocokits/machines/breadcrumb';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import type { BreadcrumbLinkProps } from './breadcrumb.types';

defineOptions({ name: 'CckBreadcrumbLink', inheritAttrs: false });

withDefaults(defineProps<BreadcrumbLinkProps>(), { as: 'a', asChild: false });
defineSlots<{
  /**
   * The text of the link, with an icon if you like. When not set, the link has no accessible name.
   *
   * @example
   * <BreadcrumbLink href="/orders"><SvgIcon icon-name="home" /> Orders</BreadcrumbLink>
   */
  default?(): unknown;
}>();

const attrs = useAttrs();
const themeAttrs = useThemeAttrs(breadcrumbAnatomy);
const parts = getBreadcrumbProps();
const bound = computed(() => mergeProps(themeAttrs.value.link, attrs, { ...parts.link }));
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="asChild"><slot /></Primitive>
</template>
