<script setup lang="ts">
import { Primitive } from '@cocokits/vue-core';
import DatePickerInput from './DatePickerInput.vue';
import type { FieldSegment } from '../internal/segmented-field.types';
import type { DatePickerFieldProps } from './date-picker-parts.types';
import { useDatePickerField } from './use-date-picker-field';

defineOptions({ name: 'CckDatePickerField', inheritAttrs: false });

const props = withDefaults(defineProps<DatePickerFieldProps>(), { position: 'start', as: 'span', asChild: false });
defineSlots<{
  /**
   * The segments, laid out by you. Give each entry to a `DatePickerInput` as its `segment`. When not set, the field
   * renders one `DatePickerInput` for each segment.
   *
   * @example
   * <DatePickerField v-slot="{ segments }">
   *   <DatePickerInput v-for="s in segments" :key="s.id" :segment="s" />
   * </DatePickerField>
   * @cckSemantic none
   * @cckParity Only this framework lays out the segments in a slot.
   */
  default?(props: {
    /**
     * The segments in reading order. Give each one to a `DatePickerInput` as its `segment`.
     *
     * @cckSemantic none
     * @cckParity The `segments` of the slot of the reference.
     */
    segments: readonly FieldSegment[];
  }): unknown;
}>();

// The side is read once: a field does not move to the other side.
const { handle, bound } = useDatePickerField(props.position);
const priority = ['data-position', 'role', 'aria-label'];
</script>

<template>
  <Primitive :ref="handle.setRoot" v-bind="bound" :as="as" :as-child="asChild" :priority-attrs="priority">
    <slot :segments="handle.segments.value">
      <DatePickerInput v-for="segment in handle.segments.value" :key="segment.id" :segment="segment" />
    </slot>
  </Primitive>
</template>
