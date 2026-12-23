<script setup lang="ts">
import { computed, createTextVNode, mergeProps, useAttrs, type VNode } from 'vue';
import { getSliderProps, sliderAnatomy } from '@cocokits/machines/slider';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { Nodes } from '../internal/own-content';
import { useSliderContext } from './slider.context';
import type { SliderValueProps } from './slider.types';

defineOptions({ name: 'CckSliderValue', inheritAttrs: false });

const props = withDefaults(defineProps<SliderValueProps>(), { as: 'output', asChild: false });
defineSlots<{
  /**
   * The element to show the value text in, with `asChild`. The part writes the text into it. When not set, the part
   * renders its own element, and the slot is not used.
   *
   * @example
   * <SliderValue as-child><strong /></SliderValue>
   *
   * @cckSemantic none
   * @cckParity The `asChild` host element; the part shows the value text.
   */
  default?(): unknown;
}>();

const ctx = useSliderContext('SliderValue');
const attrs = useAttrs();
const themeAttrs = useThemeAttrs(sliderAnatomy);
const parts = computed(() => getSliderProps(ctx.state.value, () => undefined, ctx.field.value));
/** Whether the part merges onto its slot child: `asChild`, or `as="template"`, which means the same. */
const merges = computed(() => props.asChild || props.as === 'template');
const content = (): VNode[] => [createTextVNode(parts.value.valueText)];

// The attrs are not reactive, so the template reads them through a function.
const bound = (): Record<string, unknown> => mergeProps(themeAttrs.value.value, attrs, { ...parts.value.value });
</script>

<template>
  <Primitive
    v-bind="bound()"
    :as="as"
    :as-child="merges"
    :priority-attrs="['data-orientation']"
    :as-child-content="content"
  >
    <slot v-if="merges" />
    <Nodes v-else :nodes="content()" />
  </Primitive>
</template>
