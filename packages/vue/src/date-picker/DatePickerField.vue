<script setup lang="ts">
import { Primitive } from '@cocokits/vue-core';
import DatePickerInput from './DatePickerInput.vue';
import type { DatePickerFieldProps, DatePickerSegmentItem } from './date-picker-parts.types';
import { useDatePickerField } from './use-date-picker-field';

defineOptions({ name: 'CckDatePickerField', inheritAttrs: false });

const props = withDefaults(defineProps<DatePickerFieldProps>(), { position: 'start', as: 'span', asChild: false });
defineSlots<{
  /**
   * The segments, laid out by you. Give each entry to a `DatePickerInput` as its `part`. When not set, the field
   * renders one `DatePickerInput` for each segment.
   *
   * @example
   * <DatePickerField v-slot="{ segments }">
   *   <DatePickerInput v-for="s in segments" :key="s.id" :part="s.part" :segment-id="s.id" />
   * </DatePickerField>
   * @cckSemantic none
   * @cckParity Only this framework lays out the segments in a slot.
   */
  default?(props: {
    /**
     * The segments in reading order: the unit (`part`), the text to show (`value`) and the `id`.
     *
     * @cckSemantic none
     * @cckParity The `segments` of the slot of the reference.
     */
    segments: readonly DatePickerSegmentItem[];
  }): unknown;
}>();

// The side is read once: a field does not move to the other side.
const { handle, bound } = useDatePickerField(props.position);
const priority = ['data-position', 'role', 'aria-label'];
</script>

<template>
  <Primitive :ref="handle.setRoot" v-bind="bound" :as="as" :as-child="asChild" :priority-attrs="priority">
    <slot :segments="handle.slotItems.value">
      <DatePickerInput
        v-for="segment in handle.segments.value"
        :key="segment.id"
        :part="segment.type"
        :segment-id="segment.id"
      />
    </slot>
  </Primitive>
</template>
