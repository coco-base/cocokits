<script setup lang="ts">
import { computed, mergeProps, useAttrs, useSlots } from 'vue';
import { toastAnatomy } from '@cocokits/machines/toast';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { isEmptyContent } from '../internal/own-content';
import { useRenderedCount } from './toast-registration';
import { useRootContext } from './toast.context';
import type { ToastTitleProps } from './toast.types';

defineOptions({ name: 'CckToastTitle', inheritAttrs: false });

const props = withDefaults(defineProps<ToastTitleProps>(), { as: 'div', asChild: false });
defineSlots<{
  /**
   * The text of the title. When not set, the part shows the title of the toast and renders nothing when the toast
   * has none.
   *
   * @example
   * <ToastTitle>Saved</ToastTitle>
   *
   * @cckSemantic toast.default
   */
  default?(): unknown;
}>();

const root = useRootContext('<ToastTitle>');
const themeAttrs = useThemeAttrs(toastAnatomy);
const attrs = useAttrs();
const slots = useSlots();
const hasContent = (): boolean => !isEmptyContent(slots.default?.());
const shown = (): boolean => props.asChild || hasContent() || root.toast.value.title !== undefined;
const bound = computed(() => mergeProps(themeAttrs.value.title, attrs, { ...root.parts.value.title }));
const priorityAttrs = ['id'];
useRenderedCount(root.titles, shown);
</script>

<template>
  <Primitive v-if="shown()" v-bind="bound" :as="as" :as-child="asChild" :priority-attrs="priorityAttrs">
    <slot v-if="hasContent()" />
    <template v-else>{{ root.toast.value.title }}</template>
  </Primitive>
</template>
