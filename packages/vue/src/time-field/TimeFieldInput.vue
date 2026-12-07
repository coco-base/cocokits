<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { timeFieldAnatomy } from '@cocokits/machines/time-field';
import { useThemeAttrs } from '@cocokits/vue-core';
import { SegmentElement, useSegmentedFieldContext } from '../internal/segmented-field';
import type { TimeFieldInputProps } from './time-field.types';

defineOptions({ name: 'CckTimeFieldInput', inheritAttrs: false });

const props = withDefaults(defineProps<TimeFieldInputProps>(), { segmentId: undefined, as: 'span' });

defineSlots<{
  /**
   * The content of the segment, in place of its text. When not set, the segment shows its own text: the number, the
   * label of an empty unit, or the separator.
   *
   * @example
   * <TimeFieldInput :part="s.part" :segment-id="s.id"><b>{{ s.value }}</b></TimeFieldInput>
   * @cckSemantic none
   * @cckParity Replaces the text of the segment.
   */
  default?(): unknown;
}>();

const attrs = useAttrs();
const handle = useSegmentedFieldContext('TimeFieldInput');
const themeAttrs = useThemeAttrs(timeFieldAnatomy);
const segment = computed(() =>
  handle.segments.value.find((entry) =>
    props.segmentId === undefined ? entry.type === props.part : entry.id === props.segmentId,
  ),
);
</script>

<template>
  <SegmentElement
    v-if="segment"
    v-bind="attrs"
    :handle="handle"
    :segment="segment"
    :theme-attrs="themeAttrs.segment"
    :as="as"
  >
    <slot>{{ segment.text }}</slot>
  </SegmentElement>
</template>
