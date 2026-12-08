<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { calendarAnatomy, type CalendarCellState } from '@cocokits/machines/calendar';
import { useThemeAttrs } from '@cocokits/vue-core';
import CalendarCell from './CalendarCell.vue';
import CalendarScope from './internal/CalendarScope.vue';
import { CALENDAR_CELL_KEY, useCalendarContext, useCalendarGrid } from './calendar.context';
import type { CalendarGridBodyProps } from './calendar-parts.types';
import { toCalendarVueProps } from './calendar-vue-props';

defineOptions({ name: 'CckCalendarGridBody', inheritAttrs: false });

defineProps<CalendarGridBodyProps>();
defineSlots<{
  /**
   * What to draw for each cell. The slot gets the cell state: its date, text, name and the facts shown as `data-*`.
   * When not set, the body draws a cell that holds its button.
   *
   * @example
   * <CalendarGridBody v-slot="cell">
   *   <CalendarCell>
   *     <CalendarCellTrigger>{{ cell.text }}</CalendarCellTrigger>
   *   </CalendarCell>
   * </CalendarGridBody>
   */
  default?(props: CalendarCellState): unknown;
}>();

const ctx = useCalendarContext('CalendarGridBody');
const grid = useCalendarGrid('CalendarGridBody');
const themeAttrs = useThemeAttrs(calendarAnatomy);
const attrs = useAttrs();
const bound = computed(() =>
  mergeProps(themeAttrs.value.gridBody, attrs, toCalendarVueProps(ctx.parts.value.gridBody)),
);
const rowBound = computed(() => mergeProps(themeAttrs.value.gridRow, toCalendarVueProps(ctx.parts.value.gridRow)));
</script>

<template>
  <tbody v-bind="bound">
    <tr v-for="week in grid.weeks" :key="week[0]?.date.getTime()" v-bind="rowBound">
      <CalendarScope v-for="cell in week" :key="cell.date.getTime()" :scope-key="CALENDAR_CELL_KEY" :value="cell">
        <slot v-bind="cell"><CalendarCell /></slot>
      </CalendarScope>
    </tr>
  </tbody>
</template>
