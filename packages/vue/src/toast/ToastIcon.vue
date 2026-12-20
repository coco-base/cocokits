<script setup lang="ts">
import { computed, mergeProps, useAttrs, useSlots } from 'vue';
import { toastAnatomy } from '@cocokits/machines/toast';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { isEmptyContent } from '../internal/own-content';
import { SvgIcon } from '../svg-icon';
import { useRootContext } from './toast.context';
import type { ToastIconProps } from './toast.types';

defineOptions({ name: 'CckToastIcon', inheritAttrs: false });

const props = withDefaults(defineProps<ToastIconProps>(), { as: 'span', asChild: false });
defineSlots<{
  /**
   * The icon. When not set, the part shows the registered icon named by the `icon` of the toast and renders nothing
   * when the toast has none. The icon is hidden from screen readers, so the meaning must be in the text.
   *
   * @example
   * <ToastIcon><SvgIcon icon-name="bell" /></ToastIcon>
   *
   * @cckSemantic toast.default
   */
  default?(): unknown;
}>();

const root = useRootContext('<ToastIcon>');
const themeAttrs = useThemeAttrs(toastAnatomy);
const attrs = useAttrs();
const slots = useSlots();
const hasContent = (): boolean => !isEmptyContent(slots.default?.());
const shown = (): boolean => props.asChild || hasContent() || !!root.toast.value.icon;
const bound = computed(() => mergeProps(themeAttrs.value.icon, attrs, { ...root.parts.value.icon }));
</script>

<template>
  <Primitive v-if="shown()" v-bind="bound" :as="as" :as-child="asChild">
    <slot v-if="hasContent() || asChild" />
    <SvgIcon v-else :icon-name="root.toast.value.icon" />
  </Primitive>
</template>
