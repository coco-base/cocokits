<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { calendarAnatomy } from '@cocokits/machines/calendar';
import { useThemeAttrs } from '@cocokits/vue-core';
import { useCalendarContext, useCalendarWeekday } from './calendar.context';
import type { CalendarHeadCellProps } from './calendar-parts.types';
import { toCalendarVueProps } from './calendar-vue-props';

defineOptions({ name: 'CckCalendarHeadCell', inheritAttrs: false });

defineProps<CalendarHeadCellProps>();
defineSlots<{
  /**
   * The text of the weekday. When not set, the cell shows the weekday by `weekdayFormat`.
   *
   * @example
   * <CalendarHeadCell>M</CalendarHeadCell>
   */
  default?(): unknown;
}>();

const ctx = useCalendarContext('CalendarHeadCell');
const weekday = useCalendarWeekday('CalendarHeadCell');
const themeAttrs = useThemeAttrs(calendarAnatomy);
const attrs = useAttrs();
const bound = computed(() =>
  mergeProps(themeAttrs.value.headCell, attrs, toCalendarVueProps(ctx.parts.value.headCell(weekday.value))),
);
</script>

<template>
  <th v-bind="bound">
    <slot>{{ weekday.text }}</slot>
  </th>
</template>
