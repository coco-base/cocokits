<script setup lang="ts">
import { computed, useTemplateRef, type ComponentPublicInstance } from 'vue';
import { alertAnatomy, getAlertProps } from '@cocokits/machines/alert';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { rootElementOf } from '../internal/root-element';
import type { AlertRootProps } from './alert.types';

defineOptions({ name: 'CckAlertRoot' });

const props = withDefaults(defineProps<AlertRootProps>(), { role: 'alert', as: 'div', asChild: false });

defineSlots<{
  /**
   * The parts of the Alert: an icon, a content part with the title and the description, and optional actions. When not set, the Alert is empty.
   *
   * @example
   * <AlertRoot><AlertContent>...</AlertContent></AlertRoot>
   */
  default?(): unknown;
}>();

const themeAttrs = useThemeAttrs(alertAnatomy);
const parts = computed(() => getAlertProps({ role: props.role }));

const root = useTemplateRef<ComponentPublicInstance>('root');

defineExpose({
  /**
   * The DOM element of the Alert: the `<div>`, or the element of the `as` component or the `asChild` child. It is
   * `null` before mount.
   *
   * @example
   * <AlertRoot ref="alert">...</AlertRoot>
   *
   * @cckSemantic none
   * @cckParity Templates reach the DOM node through the component ref.
   */
  get element(): Element | null {
    return rootElementOf(root.value);
  },
});
</script>

<template>
  <Primitive ref="root" :as="as" :as-child="asChild" v-bind="{ ...themeAttrs.root, ...parts.root }"><slot /></Primitive>
</template>
