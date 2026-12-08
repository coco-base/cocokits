<script setup lang="ts">
import { computed, mergeProps, useAttrs, useTemplateRef, type ComponentPublicInstance } from 'vue';
import { progressAnatomy } from '@cocokits/machines/progress';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { rootElementOf } from '../internal/root-element';
import { useProgressContext } from './progress.context';
import type { ProgressLabelProps } from './progress.types';

defineOptions({ name: 'CckProgressLabel', inheritAttrs: false });

withDefaults(defineProps<ProgressLabelProps>(), { as: 'span', asChild: false });
defineSlots<{
  /**
   * The text that names the progress. When not set, the label is empty.
   *
   * @example
   * <ProgressLabel>Uploading photos</ProgressLabel>
   */
  default?(): unknown;
}>();

const parts = useProgressContext('ProgressLabel');
const themeAttrs = useThemeAttrs(progressAnatomy);
const attrs = useAttrs();
const bound = computed(() => mergeProps(themeAttrs.value.label, attrs, { ...parts.value.label }));
const root = useTemplateRef<ComponentPublicInstance>('root');

defineExpose({
  /**
   * The DOM element of the part: the `<span>`, or the element of the `as` component or the `asChild` child. It is
   * `null` before mount.
   *
   * @example
   * <ProgressLabel ref="part" />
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
