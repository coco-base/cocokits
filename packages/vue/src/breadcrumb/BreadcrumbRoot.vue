<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { BREADCRUMB_LABELS, breadcrumbAnatomy, getBreadcrumbProps } from '@cocokits/machines/breadcrumb';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { useBreadcrumbConfig } from './breadcrumb.config';
import type { BreadcrumbRootProps } from './breadcrumb.types';

defineOptions({ name: 'CckBreadcrumbRoot', inheritAttrs: false });

const props = withDefaults(defineProps<BreadcrumbRootProps>(), {
  ariaLabel: undefined,
  ariaLabelledby: undefined,
  labels: undefined,
  as: 'nav',
  asChild: false,
});
defineSlots<{
  /**
   * The `BreadcrumbList` with the trail. When not set, the navigation is empty.
   *
   * @example
   * <BreadcrumbRoot><BreadcrumbList>...</BreadcrumbList></BreadcrumbRoot>
   */
  default?(): unknown;
}>();

const attrs = useAttrs();
const themeAttrs = useThemeAttrs(breadcrumbAnatomy);
const config = useBreadcrumbConfig(() => ({ labels: props.labels }));
const parts = computed(() =>
  getBreadcrumbProps({
    ariaLabel: props.ariaLabel,
    ariaLabelledBy: props.ariaLabelledby,
    labels: { ...BREADCRUMB_LABELS, ...config.value.labels },
  }),
);
const bound = computed(() => mergeProps(themeAttrs.value.root, attrs, { ...parts.value.root }));
const priorityAttrs = ['aria-label', 'aria-labelledby'];
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="asChild" :priority-attrs="priorityAttrs"><slot /></Primitive>
</template>
