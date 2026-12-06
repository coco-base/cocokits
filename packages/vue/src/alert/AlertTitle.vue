<script setup lang="ts">
import { useTemplateRef, type ComponentPublicInstance } from 'vue';
import { alertAnatomy, getAlertProps } from '@cocokits/machines/alert';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { rootElementOf } from '../internal/root-element';
import type { AlertTitleProps } from './alert.types';

defineOptions({ name: 'CckAlertTitle' });

withDefaults(defineProps<AlertTitleProps>(), { as: 'div', asChild: false });

defineSlots<{
  /**
   * The text of the title. When not set, the part is empty.
   *
   * @example
   * <AlertTitle as="h3">Payment failed</AlertTitle>
   */
  default?(): unknown;
}>();

const themeAttrs = useThemeAttrs(alertAnatomy);
const parts = getAlertProps();

const root = useTemplateRef<ComponentPublicInstance>('root');

defineExpose({
  /**
   * The DOM element of the part, or `null` before mount.
   *
   * @example
   * <AlertTitle ref="part">...</AlertTitle>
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
  <Primitive ref="root" :as="as" :as-child="asChild" v-bind="{ ...themeAttrs.title, ...parts.title }"
    ><slot
  /></Primitive>
</template>
