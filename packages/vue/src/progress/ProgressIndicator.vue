<script setup lang="ts">
import { computed, mergeProps, useAttrs, useTemplateRef, type ComponentPublicInstance } from 'vue';
import { progressAnatomy } from '@cocokits/machines/progress';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { rootElementOf } from '../internal/root-element';
import { useProgressContext } from './progress.context';
import type { ProgressIndicatorProps } from './progress.types';

defineOptions({ name: 'CckProgressIndicator', inheritAttrs: false });

withDefaults(defineProps<ProgressIndicatorProps>(), { as: 'span', asChild: false });
defineSlots<{
  /**
   * Own content for the indicator. When not set, the indicator is empty and the theme draws it.
   *
   * @example
   * <ProgressIndicator />
   */
  default?(): unknown;
}>();

const parts = useProgressContext('ProgressIndicator');
const themeAttrs = useThemeAttrs(progressAnatomy);
const attrs = useAttrs();
const bound = computed(() => mergeProps(themeAttrs.value.indicator, attrs, { ...parts.value.indicator }));
const root = useTemplateRef<ComponentPublicInstance>('root');

defineExpose({
  /**
   * The DOM element of the part: the `<span>`, or the element of the `as` component or the `asChild` child. It is
   * `null` before mount.
   *
   * @example
   * <ProgressIndicator ref="part" />
   * <!-- In the script: const part = useTemplateRef('part'); then part.value?.element is the element. -->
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
  <Primitive ref="root" v-bind="bound" :as="as" :as-child="asChild"><slot /></Primitive>
</template>
