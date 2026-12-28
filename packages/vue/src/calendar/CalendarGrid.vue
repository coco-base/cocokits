<script setup lang="ts">
import { mergeProps, useAttrs } from 'vue';
import { calendarAnatomy, type CalendarGridState } from '@cocokits/machines/calendar';
import { useThemeAttrs } from '@cocokits/vue-core';
import { withoutEmptyName } from '../internal/record';
import CalendarGridBody from './CalendarGridBody.vue';
import CalendarGridHead from './CalendarGridHead.vue';
import CalendarScope from './internal/CalendarScope.vue';
import { CALENDAR_GRID_KEY, useCalendarContext } from './calendar.context';
import type { CalendarGridProps } from './calendar-parts.types';
import { toCalendarVueProps, withAuthorName } from './calendar-vue-props';

defineOptions({ name: 'CckCalendarGrid', inheritAttrs: false });

defineProps<CalendarGridProps>();
defineSlots<{
  /**
   * The content of one grid, drawn once for each visible month. When not set, the grid draws a head and a body.
   *
   * @example
   * <CalendarGrid>
   *   <CalendarGridHead />
   *   <CalendarGridBody />
   * </CalendarGrid>
   */
  default?(): unknown;
}>();

const ctx = useCalendarContext('CalendarGrid');
const themeAttrs = useThemeAttrs(calendarAnatomy);
const attrs = useAttrs();
const bound = (grid: CalendarGridState): Record<string, unknown> =>
  mergeProps(
    themeAttrs.value.grid,
    withoutEmptyName(attrs),
    withAuthorName(toCalendarVueProps(ctx.parts.value.grid(grid)), attrs),
  );
</script>

<template>
  <CalendarScope
    v-for="grid in ctx.parts.value.layout.grids"
    :key="grid.id"
    :scope-key="CALENDAR_GRID_KEY"
    :value="grid"
  >
    <table v-bind="bound(grid)">
      <slot>
        <CalendarGridHead />
        <CalendarGridBody />
      </slot>
    </table>
  </CalendarScope>
</template>
