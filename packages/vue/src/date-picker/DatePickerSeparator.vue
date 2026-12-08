<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { datePickerAnatomy, getSeparatorProps } from '@cocokits/machines/date-picker';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { omit } from '../internal/record';
import type { DatePickerSeparatorProps } from './date-picker-parts.types';

defineOptions({ name: 'CckDatePickerSeparator', inheritAttrs: false });

withDefaults(defineProps<DatePickerSeparatorProps>(), { as: 'span', asChild: false });
defineSlots<{
  /**
   * The text between the two fields. When not set, the separator shows an en dash.
   *
   * @example
   * <DatePickerSeparator>to</DatePickerSeparator>
   */
  default?(): unknown;
}>();

const attrs = useAttrs();
const themeAttrs = useThemeAttrs(datePickerAnatomy);
const bound = computed(() =>
  mergeProps(
    omit(attrs, 'class', 'aria-hidden'),
    themeAttrs.value.separator,
    { ...getSeparatorProps() },
    {
      class: attrs.class,
    },
  ),
);
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="asChild" :priority-attrs="['aria-hidden']">
    <slot>&ndash;</slot>
  </Primitive>
</template>
