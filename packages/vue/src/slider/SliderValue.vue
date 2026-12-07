<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { getSliderProps, sliderAnatomy } from '@cocokits/machines/slider';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { useSliderContext } from './slider.context';
import type { SliderValueProps } from './slider.types';

defineOptions({ name: 'CckSliderValue', inheritAttrs: false });

withDefaults(defineProps<SliderValueProps>(), { as: 'output', asChild: false });
defineSlots<{
  /**
   * Your own text for the value. When not set, the part shows the formatted number, or for a range the text of the
   * `range` label, such as `20 – 80`.
   *
   * @example
   * <SliderValue />
   *
   * @cckSemantic slider.default
   */
  default?(): unknown;
}>();

const ctx = useSliderContext('SliderValue');
const attrs = useAttrs();
const themeAttrs = useThemeAttrs(sliderAnatomy);
const parts = computed(() => getSliderProps(ctx.state.value, () => undefined, ctx.field.value));

// The attrs are not reactive, so the template reads them through a function.
const bound = (): Record<string, unknown> => mergeProps(themeAttrs.value.value, attrs, { ...parts.value.value });
</script>

<template>
  <Primitive v-bind="bound()" :as="as" :as-child="asChild" :priority-attrs="['data-orientation']">
    <slot>{{ parts.valueText }}</slot>
  </Primitive>
</template>
