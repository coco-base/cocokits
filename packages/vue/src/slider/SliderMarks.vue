<script setup lang="ts">
import { computed, mergeProps, useAttrs, useSlots } from 'vue';
import {
  getSliderMarkIssues,
  getSliderMarkValues,
  getSliderProps,
  resolveSliderScale,
  sliderAnatomy,
} from '@cocokits/machines/slider';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { useSliderContext } from './slider.context';
import type { SliderMarksProps } from './slider.types';
import { useMarkWarnings } from './use-mark-warnings';

defineOptions({ name: 'CckSliderMarks', inheritAttrs: false });

withDefaults(defineProps<SliderMarksProps>(), { as: 'span', asChild: false });
defineSlots<{
  /**
   * The `SliderMark` parts to draw. When not set, the part draws one mark at every step.
   *
   * @example
   * <SliderMarks>
   *   <SliderMark :value="0">Low</SliderMark>
   *   <SliderMark :value="100">High</SliderMark>
   * </SliderMarks>
   *
   * @cckSemantic slider.default
   */
  default?(): unknown;
}>();

const ctx = useSliderContext('SliderMarks');
const attrs = useAttrs();
const slots = useSlots();
const themeAttrs = useThemeAttrs(sliderAnatomy);
const parts = computed(() => getSliderProps(ctx.state.value, () => undefined, ctx.field.value));
const scale = computed(() => resolveSliderScale(ctx.state.value));
const values = computed(() => (slots.default ? [] : getSliderMarkValues(scale.value)));
useMarkWarnings(computed(() => (slots.default ? [] : getSliderMarkIssues(scale.value).map((issue) => issue.message))));

// The attrs are not reactive, so the template reads them through a function.
const bound = (): Record<string, unknown> => mergeProps(themeAttrs.value.marks, attrs, { ...parts.value.marks });
const markProps = (value: number): Record<string, unknown> =>
  mergeProps(themeAttrs.value.mark, { ...parts.value.mark(value) });
</script>

<template>
  <Primitive v-bind="bound()" :as="as" :as-child="asChild" :priority-attrs="['data-orientation']">
    <slot>
      <span v-for="value in values" :key="value" v-bind="markProps(value)" />
    </slot>
  </Primitive>
</template>
