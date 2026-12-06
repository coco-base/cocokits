<script setup lang="ts">
import { useTemplateRef, type ComponentPublicInstance } from 'vue';
import { alertAnatomy, getAlertProps } from '@cocokits/machines/alert';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { rootElementOf } from '../internal/root-element';
import type { AlertActionsProps } from './alert.types';

defineOptions({ name: 'CckAlertActions' });

withDefaults(defineProps<AlertActionsProps>(), { as: 'div', asChild: false });

defineSlots<{
  /**
   * The buttons or links. When not set, the part is empty.
   *
   * @example
   * <AlertActions><Button>Retry</Button></AlertActions>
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
   * <AlertActions ref="part">...</AlertActions>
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
  <Primitive ref="root" :as="as" :as-child="asChild" v-bind="{ ...themeAttrs.actions, ...parts.actions }"
    ><slot
  /></Primitive>
</template>
