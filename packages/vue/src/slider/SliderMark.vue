<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { getSliderMarkIssues, getSliderProps, resolveSliderScale, sliderAnatomy } from '@cocokits/machines/slider';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { useSliderContext } from './slider.context';
import type { SliderMarkProps } from './slider.types';
import { useMarkWarnings } from './use-mark-warnings';

defineOptions({ name: 'CckSliderMark', inheritAttrs: false });

const props = withDefaults(defineProps<SliderMarkProps>(), { as: 'span', asChild: false });
defineSlots<{
  /**
   * The label of the mark: any content. When not set, the mark is a dot.
   *
   * @example
   * <SliderMark :value="50">50</SliderMark>
   *
   * @cckSemantic slider.default
   */
  default?(): unknown;
}>();

const ctx = useSliderContext('SliderMark');
const attrs = useAttrs();
const themeAttrs = useThemeAttrs(sliderAnatomy);
const mark = computed(() => getSliderProps(ctx.state.value, () => undefined, ctx.field.value).mark(props.value));
useMarkWarnings(
  computed(() => getSliderMarkIssues(resolveSliderScale(ctx.state.value), [props.value]).map((issue) => issue.message)),
);

// The attrs are not reactive, so the template reads them through a function.
const bound = (): Record<string, unknown> => mergeProps(themeAttrs.value.mark, attrs, { ...mark.value });
</script>

<template>
  <Primitive v-bind="bound()" :as="as" :as-child="asChild" :priority-attrs="['data-orientation']">
    <slot />
  </Primitive>
</template>
