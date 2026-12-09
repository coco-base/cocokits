<script setup lang="ts">
import { computed, mergeProps, useAttrs, useSlots } from 'vue';
import { toastAnatomy } from '@cocokits/machines/toast';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { isEmptyContent } from '../internal/own-content';
import { useRenderedCount } from './toast-registration';
import { useRootContext } from './toast.context';
import type { ToastDescriptionProps } from './toast.types';

defineOptions({ name: 'CckToastDescription', inheritAttrs: false });

const props = withDefaults(defineProps<ToastDescriptionProps>(), { as: 'div', asChild: false });
defineSlots<{
  /**
   * The text of the description. When not set, the part shows the description of the toast and renders nothing when
   * the toast has none.
   *
   * @example
   * <ToastDescription>Your changes are saved.</ToastDescription>
   *
   * @cckSemantic toast.default
   */
  default?(): unknown;
}>();

const root = useRootContext('<ToastDescription>');
const themeAttrs = useThemeAttrs(toastAnatomy);
const attrs = useAttrs();
const slots = useSlots();
const hasContent = (): boolean => !isEmptyContent(slots.default?.());
const shown = (): boolean => props.asChild || hasContent() || root.toast.value.description !== undefined;
const bound = computed(() => mergeProps(themeAttrs.value.description, attrs, { ...root.parts.value.description }));
const priorityAttrs = ['id'];
useRenderedCount(root.descriptions, shown);
</script>

<template>
  <Primitive v-if="shown()" v-bind="bound" :as="as" :as-child="asChild" :priority-attrs="priorityAttrs">
    <slot v-if="hasContent()" />
    <template v-else>{{ root.toast.value.description }}</template>
  </Primitive>
</template>
