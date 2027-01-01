<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { calendarAnatomy, type CalendarWeekdayState } from '@cocokits/machines/calendar';
import { useThemeAttrs } from '@cocokits/vue-core';
import CalendarHeadCell from './CalendarHeadCell.vue';
import CalendarScope from './internal/CalendarScope.vue';
import { CALENDAR_WEEKDAY_KEY, useCalendarContext } from './calendar.context';
import type { CalendarGridHeadProps } from './calendar-parts.types';
import { toCalendarVueProps } from './calendar-vue-props';

defineOptions({ name: 'CckCalendarGridHead', inheritAttrs: false });

defineProps<CalendarGridHeadProps>();
defineSlots<{
  /**
   * What to draw for each weekday. The slot gets the weekday: its text by `weekdayFormat`, its long name and whether
   * it is a weekend day. When not set, the head draws a head cell with the weekday text.
   *
   * @remarks
   * The head draws nothing in the month and year views.
   *
   * @example
   * <CalendarGridHead v-slot="weekday">
   *   <CalendarHeadCell>{{ weekday.label }}</CalendarHeadCell>
   * </CalendarGridHead>
   */
  default?(weekday: CalendarWeekdayState): unknown;
}>();

const ctx = useCalendarContext('CalendarGridHead');
const themeAttrs = useThemeAttrs(calendarAnatomy);
const attrs = useAttrs();
const bound = computed(() =>
  mergeProps(themeAttrs.value.gridHead, attrs, toCalendarVueProps(ctx.parts.value.gridHead)),
);
const rowBound = computed(() => mergeProps(themeAttrs.value.gridRow, toCalendarVueProps(ctx.parts.value.gridRow)));
</script>

<template>
  <thead v-if="ctx.view.value === 'day'" v-bind="bound">
    <tr v-bind="rowBound">
      <CalendarScope
        v-for="weekday in ctx.parts.value.layout.weekdays"
        :key="weekday.label"
        :scope-key="CALENDAR_WEEKDAY_KEY"
        :value="weekday"
      >
        <slot v-bind="weekday"><CalendarHeadCell /></slot>
      </CalendarScope>
    </tr>
  </thead>
</template>
