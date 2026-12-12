<script setup lang="ts">
import { computed } from 'vue';
import { CalendarRoot, RangeCalendarRoot, type DateRange } from '../calendar';
import { useDatePickerContext } from './date-picker.context';

defineOptions({ name: 'CckDatePickerCalendar' });

defineSlots<{
  /**
   * The parts of the calendar: the `Calendar*` parts, written as under a `CalendarRoot`. When not set, the calendar
   * draws its default layout.
   *
   * @example
   * <DatePickerCalendar>
   *   <CalendarHeader>
   *     <CalendarPrev />
   *     <CalendarHeading />
   *     <CalendarNext />
   *   </CalendarHeader>
   *   <CalendarGrid />
   * </DatePickerCalendar>
   */
  default?(): unknown;
}>();

const ctx = useDatePickerContext('DatePickerCalendar');
const calendar = ctx.calendar;
const single = computed(() => calendar.value.value as Date | null);
const range = computed(() => calendar.value.value as DateRange | null);
</script>

<template>
  <RangeCalendarRoot
    v-if="ctx.range"
    :model-value="range"
    :min="calendar.min"
    :max="calendar.max"
    :is-date-unavailable="calendar.isDateUnavailable"
    :day-config="calendar.dayConfig"
    :default-placeholder="calendar.defaultPlaceholder"
    :default-view="calendar.defaultView"
    :number-of-months="calendar.numberOfMonths"
    :paged-navigation="calendar.pagedNavigation"
    :locale="calendar.locale"
    :allow-non-contiguous-ranges="calendar.allowNonContiguousRanges"
    initial-focus
    @update:model-value="ctx.onPick"
  >
    <slot />
  </RangeCalendarRoot>
  <CalendarRoot
    v-else
    :model-value="single"
    :min="calendar.min"
    :max="calendar.max"
    :is-date-unavailable="calendar.isDateUnavailable"
    :day-config="calendar.dayConfig"
    :default-placeholder="calendar.defaultPlaceholder"
    :default-view="calendar.defaultView"
    :number-of-months="calendar.numberOfMonths"
    :paged-navigation="calendar.pagedNavigation"
    :locale="calendar.locale"
    :min-view="calendar.minView"
    initial-focus
    @update:model-value="ctx.onPick"
  >
    <slot />
  </CalendarRoot>
</template>
