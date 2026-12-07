<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { getSliderProps, sliderAnatomy } from '@cocokits/machines/slider';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { useSliderContext } from './slider.context';
import type { SliderRangeProps } from './slider.types';

defineOptions({ name: 'CckSliderRange', inheritAttrs: false });

withDefaults(defineProps<SliderRangeProps>(), { as: 'span', asChild: false });

const ctx = useSliderContext('SliderRange');
const attrs = useAttrs();
const themeAttrs = useThemeAttrs(sliderAnatomy);
const range = computed(() => getSliderProps(ctx.state.value, () => undefined, ctx.field.value).range);

// The attrs are not reactive, so the template reads them through a function.
const bound = (): Record<string, unknown> => mergeProps(themeAttrs.value.range, attrs, { ...range.value });
</script>

<template>
  <Primitive v-bind="bound()" :as="as" :as-child="asChild" :priority-attrs="['data-orientation']" />
</template>
