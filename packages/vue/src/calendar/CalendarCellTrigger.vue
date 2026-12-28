<script setup lang="ts">
import { computed, createTextVNode, mergeProps, useAttrs, type VNode } from 'vue';
import { calendarAnatomy, type CalendarCellState } from '@cocokits/machines/calendar';
import { Primitive, useItemThemeAttrs } from '@cocokits/vue-core';
import { buttonPartKind } from '../internal/button-part';
import { isEmptyContent } from '../internal/own-content';
import { omit } from '../internal/record';
import { useCalendarCell, useCalendarContext } from './calendar.context';
import type { CalendarCellTriggerProps } from './calendar-parts.types';
import { priorityOf, toCalendarButtonProps, withAuthorName } from './calendar-vue-props';

defineOptions({ name: 'CckCalendarCellTrigger', inheritAttrs: false });

const props = withDefaults(defineProps<CalendarCellTriggerProps>(), { as: 'button', asChild: false });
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

const ctx = useCalendarContext('CalendarCellTrigger');
const cell = useCalendarCell('CalendarCellTrigger');
const itemThemeAttrs = useItemThemeAttrs(calendarAnatomy);
const attrs = useAttrs();
const bound = computed(() =>
  mergeProps(
    itemThemeAttrs('cellTrigger', { dayTone: cell.value.tone }),
    attrs,
    withAuthorName(
      toCalendarButtonProps(buttonPartKind(props.as, props.asChild), ctx.parts.value.cellTrigger(cell.value)),
      attrs,
    ),
  ),
);
const priority = computed(() => priorityOf(omit(bound.value, 'aria-label')));
/** The content of an `asChild` child: its own, else the text of the cell. */
const content = (own: VNode[] | undefined): VNode[] =>
  isEmptyContent(own) ? [createTextVNode(cell.value.text)] : (own ?? []);
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="asChild" :priority-attrs="priority" :as-child-content="content">
    <slot v-bind="cell">{{ cell.text }}</slot>
  </Primitive>
</template>
