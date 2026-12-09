<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { calendarAnatomy } from '@cocokits/machines/calendar';
import { useThemeAttrs } from '@cocokits/vue-core';
import CalendarCellTrigger from './CalendarCellTrigger.vue';
import { useCalendarCell, useCalendarContext } from './calendar.context';
import type { CalendarCellProps } from './calendar-parts.types';
import { toCalendarVueProps } from './calendar-vue-props';

defineOptions({ name: 'CckCalendarCell', inheritAttrs: false });

defineProps<CalendarCellProps>();
defineSlots<{
  /**
   * The content of the cell. When not set, the cell holds its button. A cell that has a description also renders the
   * hidden description after the content.
   *
   * @example
   * <CalendarCell>
   *   <CalendarCellTrigger />
   * </CalendarCell>
   */
  default?(): unknown;
}>();

const ctx = useCalendarContext('CalendarCell');
const cell = useCalendarCell('CalendarCell');
const themeAttrs = useThemeAttrs(calendarAnatomy);
const attrs = useAttrs();
const bound = computed(() =>
  mergeProps(themeAttrs.value.cell, attrs, toCalendarVueProps(ctx.parts.value.cell(cell.value))),
);
const description = computed(() => ctx.parts.value.cellDescription(cell.value));
const descriptionBound = computed(() =>
  mergeProps(themeAttrs.value.cellDescription, toCalendarVueProps(description.value ?? {})),
);
</script>

<template>
  <td v-bind="bound">
    <slot><CalendarCellTrigger /></slot>
    <span v-if="description" v-bind="descriptionBound">{{ description.text }}</span>
  </td>
</template>
