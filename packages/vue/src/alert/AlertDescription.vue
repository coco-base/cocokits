<script setup lang="ts">
import { useTemplateRef, type ComponentPublicInstance } from 'vue';
import { alertAnatomy, getAlertProps } from '@cocokits/machines/alert';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { rootElementOf } from '../internal/root-element';
import type { AlertDescriptionProps } from './alert.types';

defineOptions({ name: 'CckAlertDescription' });

withDefaults(defineProps<AlertDescriptionProps>(), { as: 'div', asChild: false });

defineSlots<{
  /**
   * The text of the description. When not set, the part is empty.
   *
   * @example
   * <AlertDescription>Check the card number and try again.</AlertDescription>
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
   * <AlertDescription ref="part">...</AlertDescription>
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
  <Primitive ref="root" :as="as" :as-child="asChild" v-bind="{ ...themeAttrs.description, ...parts.description }"
    ><slot
  /></Primitive>
</template>
