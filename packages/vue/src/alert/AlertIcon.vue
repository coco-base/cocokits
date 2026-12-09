<script setup lang="ts">
import { useTemplateRef, type ComponentPublicInstance } from 'vue';
import { alertAnatomy, getAlertProps } from '@cocokits/machines/alert';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { rootElementOf } from '../internal/root-element';
import type { AlertIconProps } from './alert.types';

defineOptions({ name: 'CckAlertIcon' });

withDefaults(defineProps<AlertIconProps>(), { as: 'span', asChild: false });

defineSlots<{
  /**
   * The icon, usually an `SvgIcon`. When not set, the part is empty.
   *
   * @example
   * <AlertIcon><SvgIcon icon-name="info" /></AlertIcon>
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
   * <AlertIcon ref="part">...</AlertIcon>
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
  <Primitive ref="root" :as="as" :as-child="asChild" v-bind="{ ...themeAttrs.icon, ...parts.icon }"><slot /></Primitive>
</template>
