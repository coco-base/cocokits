<script setup lang="ts">
import { useAttrs } from 'vue';
import { timeFieldAnatomy } from '@cocokits/machines/time-field';
import { useThemeAttrs } from '@cocokits/vue-core';
import { SegmentElement, useSegmentedFieldContext } from '../internal/segmented-field';
import type { TimeFieldInputProps } from './time-field.types';

defineOptions({ name: 'CckTimeFieldInput', inheritAttrs: false });

const props = defineProps<TimeFieldInputProps>();

defineSlots<{
  /**
   * The content of the segment, in place of its text. When not set, the segment shows its own text: the number, the
   * label of an empty unit, or the separator.
   *
   * @example
   * <TimeFieldInput :segment="s"><b>{{ s.text }}</b></TimeFieldInput>
   * @cckSemantic none
   * @cckParity Replaces the text of the segment.
   */
  default?(): unknown;
}>();

const attrs = useAttrs();
const handle = useSegmentedFieldContext('TimeFieldInput');
const themeAttrs = useThemeAttrs(timeFieldAnatomy);
</script>

<template>
  <SegmentElement v-bind="attrs" :handle="handle" :segment="props.segment" :theme-attrs="themeAttrs.segment">
    <slot>{{ props.segment.text }}</slot>
  </SegmentElement>
</template>
