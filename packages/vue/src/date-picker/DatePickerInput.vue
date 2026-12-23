<script setup lang="ts">
import { useAttrs } from 'vue';
import { datePickerAnatomy } from '@cocokits/machines/date-picker';
import { useThemeAttrs } from '@cocokits/vue-core';
import { SegmentElement, useSegmentedFieldContext } from '../internal/segmented-field';
import type { DatePickerInputProps } from './date-picker-parts.types';

defineOptions({ name: 'CckDatePickerInput', inheritAttrs: false });

const props = defineProps<DatePickerInputProps>();

defineSlots<{
  /**
   * The content of the segment, in place of its text. When not set, the segment shows its own text: the number, the
   * label of an empty unit, or the separator.
   *
   * @example
   * <DatePickerInput :segment="s"><b>{{ s.text }}</b></DatePickerInput>
   * @cckSemantic none
   * @cckParity Replaces the text of the segment.
   */
  default?(): unknown;
}>();

const attrs = useAttrs();
const handle = useSegmentedFieldContext('DatePickerInput');
const themeAttrs = useThemeAttrs(datePickerAnatomy);
</script>

<template>
  <SegmentElement v-bind="attrs" :handle="handle" :segment="props.segment" :theme-attrs="themeAttrs.segment">
    <slot>{{ props.segment.text }}</slot>
  </SegmentElement>
</template>
