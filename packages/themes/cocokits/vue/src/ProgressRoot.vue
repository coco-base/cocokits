<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { ProgressRoot as BaseProgressRoot } from '@cocokits/vue/progress';
import { provideThemeOptions } from '@cocokits/vue-core';
import type { ProgressRootProps } from './progress.types';

defineOptions({ name: 'ProgressRoot' });

// `undefined` lets the base decide each default.
const props = withDefaults(defineProps<ProgressRootProps>(), {
  value: undefined,
  min: undefined,
  max: undefined,
  format: undefined,
  locale: undefined,
  getValueLabel: undefined,
  id: undefined,
  ariaLabel: undefined,
  ariaLabelledby: undefined,
  as: undefined,
  asChild: undefined,
  shape: undefined,
  size: undefined,
  color: undefined,
  animation: undefined,
  speed: undefined,
});

defineSlots<{
  /** The `ProgressTrack`, `ProgressLabel` and `ProgressValue` of the progress. */
  default?(): unknown;
}>();

const base = useTemplateRef<{ readonly element: Element | null }>('base');

defineExpose({
  /**
   * The DOM element of the progress: the `<span>`, or the element of the `as` component or `asChild` child.
   * `null` before mount.
   *
   * @cckSemantic none
   * @remarks Templates reach the DOM node through the component ref.
   */
  get element(): Element | null {
    return base.value?.element ?? null;
  },
});

provideThemeOptions('progress', () => ({
  shape: props.shape,
  size: props.size,
  color: props.color,
  animation: props.animation,
  speed: props.speed,
}));
</script>

<template>
  <BaseProgressRoot
    ref="base"
    :value="value"
    :min="min"
    :max="max"
    :format="format"
    :locale="locale"
    :get-value-label="getValueLabel"
    :id="id"
    :aria-label="ariaLabel"
    :aria-labelledby="ariaLabelledby"
    :as="as"
    :as-child="asChild"
  >
    <slot />
  </BaseProgressRoot>
</template>
