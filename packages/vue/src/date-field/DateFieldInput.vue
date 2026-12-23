<script setup lang="ts">
import { useAttrs } from 'vue';
import { dateFieldAnatomy } from '@cocokits/machines/date-field';
import { useThemeAttrs } from '@cocokits/vue-core';
import { SegmentElement, useSegmentedFieldContext } from '../internal/segmented-field';
import type { DateFieldInputProps } from './date-field.types';

defineOptions({ name: 'CckDateFieldInput', inheritAttrs: false });

const props = defineProps<DateFieldInputProps>();

defineSlots<{
  /**
   * The content of the segment, in place of its text. When not set, the segment shows its own text: the number, the
   * label of an empty unit, or the separator.
   *
   * @example
   * <DateFieldInput :segment="s"><b>{{ s.text }}</b></DateFieldInput>
   * @cckSemantic none
   * @cckParity Replaces the text of the segment.
   */
  default?(): unknown;
}>();

const attrs = useAttrs();
const handle = useSegmentedFieldContext('DateFieldInput');
const themeAttrs = useThemeAttrs(dateFieldAnatomy);
</script>

<template>
  <SegmentElement v-bind="attrs" :handle="handle" :segment="props.segment" :theme-attrs="themeAttrs.segment">
    <slot>{{ props.segment.text }}</slot>
  </SegmentElement>
</template>
