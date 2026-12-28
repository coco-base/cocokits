<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { datePickerAnatomy, getTriggerProps } from '@cocokits/machines/date-picker';
import { useThemeAttrs } from '@cocokits/vue-core';
import { omit, withoutEmptyName } from '../internal/record';
import { PopoverTrigger } from '../popover';
import DatePickerTriggerIcon from './DatePickerTriggerIcon.vue';
import { useDatePickerContext } from './date-picker.context';
import type { DatePickerTriggerProps } from './date-picker-parts.types';

defineOptions({ name: 'CckDatePickerTrigger', inheritAttrs: false });

withDefaults(defineProps<DatePickerTriggerProps>(), { as: 'button', asChild: false });
defineSlots<{
  /**
   * The content of the trigger. When not set, the trigger shows the `DatePickerTriggerIcon`.
   *
   * @example
   * <DatePickerTrigger>Pick a date</DatePickerTrigger>
   */
  default?(): unknown;
}>();

const attrs = useAttrs();
const ctx = useDatePickerContext('DatePickerTrigger');
const themeAttrs = useThemeAttrs(datePickerAnatomy);
// The Popover trigger adds its own class, `aria-expanded`, `aria-controls` and `data-state`; the picker adds its
// class, its name and the native `disabled`.
const bound = computed(() => {
  const { class: own, 'aria-label': label, disabled } = getTriggerProps(ctx.machine.value);
  return mergeProps(themeAttrs.value.trigger, { disabled }, omit(attrs, 'class'), {
    class: [own, attrs.class],
    'aria-label': withoutEmptyName(attrs)['aria-label'] ?? label,
  });
});
</script>

<template>
  <PopoverTrigger v-bind="bound" :as="as" :as-child="asChild">
    <slot><DatePickerTriggerIcon /></slot>
  </PopoverTrigger>
</template>
