<script setup lang="ts">
import { useTemplateRef, type ComponentPublicInstance } from 'vue';
import { alertAnatomy, getAlertProps } from '@cocokits/machines/alert';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { rootElementOf } from '../internal/root-element';
import type { AlertContentProps } from './alert.types';

defineOptions({ name: 'CckAlertContent' });

withDefaults(defineProps<AlertContentProps>(), { as: 'div', asChild: false });

defineSlots<{
  /**
   * The title, the description and the actions. When not set, the part is empty.
   *
   * @example
   * <AlertContent><AlertTitle>Saved</AlertTitle></AlertContent>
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
   * <AlertContent ref="part">...</AlertContent>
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
  <Primitive ref="root" :as="as" :as-child="asChild" v-bind="{ ...themeAttrs.content, ...parts.content }"
    ><slot
  /></Primitive>
</template>
