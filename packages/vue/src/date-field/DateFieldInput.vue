<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { dateFieldAnatomy } from '@cocokits/machines/date-field';
import { useThemeAttrs } from '@cocokits/vue-core';
import { SegmentElement, useSegmentedFieldContext } from '../internal/segmented-field';
import type { DateFieldInputProps } from './date-field.types';

defineOptions({ name: 'CckDateFieldInput', inheritAttrs: false });

const props = withDefaults(defineProps<DateFieldInputProps>(), { segmentId: undefined, as: 'span' });

defineSlots<{
  /**
   * The content of the segment, in place of its text. When not set, the segment shows its own text: the number, the
   * label of an empty unit, or the separator.
   *
   * @example
   * <DateFieldInput :part="s.part" :segment-id="s.id"><b>{{ s.value }}</b></DateFieldInput>
   * @cckSemantic none
   * @cckParity Replaces the text of the segment.
   */
  default?(): unknown;
}>();

const attrs = useAttrs();
const handle = useSegmentedFieldContext('DateFieldInput');
const themeAttrs = useThemeAttrs(dateFieldAnatomy);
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
