<script setup lang="ts">
import { CalendarCellTrigger as BaseCalendarCellTrigger, type CalendarCellState } from '@cocokits/vue/calendar';
import { provideThemeOptions } from '@cocokits/vue-core';
import type { CalendarCellTriggerProps } from './calendar.types';

defineOptions({ name: 'CalendarCellTrigger' });

// `undefined` lets the base decide each default.
const props = withDefaults(defineProps<CalendarCellTriggerProps>(), {
  as: undefined,
  asChild: undefined,
  dayTone: undefined,
});

defineSlots<{
  /**
   * The content of the button. The slot gets the cell state: its date, text, name and the facts shown as `data-*`.
   * When not set, the button shows the day number, the month or the year.
   *
   * @example
   * <CalendarCellTrigger v-slot="cell"><span>{{ cell.text }}</span></CalendarCellTrigger>
   */
  default?(props: CalendarCellState): unknown;
}>();

provideThemeOptions('calendar', () => ({ dayTone: props.dayTone }));
</script>

<template>
  <BaseCalendarCellTrigger :as="as" :as-child="asChild">
    <template #default="cell">
      <slot v-bind="cell" />
    </template>
  </BaseCalendarCellTrigger>
</template>
