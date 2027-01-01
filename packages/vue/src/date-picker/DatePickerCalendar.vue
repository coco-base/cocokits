<script setup lang="ts">
import { computed, provide } from 'vue';
import { CalendarRoot, RangeCalendarRoot, type DateRange } from '../calendar';
import { CALENDAR_HOST_KEY } from '../internal/calendar-host';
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
provide(CALENDAR_HOST_KEY, { value: computed(() => calendar.value.value), onPickedAgain: ctx.onPickedAgain });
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
    :default-focused-value="calendar.defaultFocusedValue"
    :default-view="calendar.defaultView"
    :number-of-months="calendar.numberOfMonths"
    :paged-navigation="calendar.pagedNavigation"
    :locale="calendar.locale"
    :allow-non-contiguous-ranges="calendar.allowNonContiguousRanges"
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
    :default-focused-value="calendar.defaultFocusedValue"
    :default-view="calendar.defaultView"
    :number-of-months="calendar.numberOfMonths"
    :paged-navigation="calendar.pagedNavigation"
    :locale="calendar.locale"
    :min-view="calendar.minView"
    @update:model-value="ctx.onPick"
  >
    <slot />
  </CalendarRoot>
</template>
