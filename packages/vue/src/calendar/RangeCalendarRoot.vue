<script setup lang="ts">
import { Primitive } from '@cocokits/vue-core';
import CalendarAnnouncement from './internal/CalendarAnnouncement.vue';
import CalendarDefaultLayout from './internal/CalendarDefaultLayout.vue';
import type { RangeCalendarRootEmits, RangeCalendarRootProps, CalendarSlotState } from './calendar.types';
import { useCalendarRoot } from './use-calendar-root';

defineOptions({ name: 'CckRangeCalendarRoot', inheritAttrs: false });

// A Boolean prop that is absent would be `false`; `undefined` lets the config levels below decide `fixedWeeks`.
const props = withDefaults(defineProps<RangeCalendarRootProps>(), {
  as: 'div',
  asChild: false,
  modelValue: undefined,
  defaultValue: undefined,
  focusedValue: undefined,
  view: undefined,
  defaultView: 'day',
  fixedWeeks: undefined,
  allowNonContiguousRanges: false,
});
defineEmits<RangeCalendarRootEmits>();
defineSlots<{
  /**
   * The parts of the calendar. The slot gets the facts of the calendar. When not set, the root draws the default
   * layout: the header with its three buttons and the grids.
   *
   * @example
   * <RangeCalendarRoot v-model="range" aria-label="Trip dates">
   *   <CalendarHeader>
   *     <CalendarPrev />
   *     <CalendarViewTrigger />
   *     <CalendarNext />
   *   </CalendarHeader>
   *   <CalendarGrid />
   * </RangeCalendarRoot>
   */
  default?(props: CalendarSlotState): unknown;
}>();

const root = useCalendarRoot('range', props);

defineExpose({
  /**
   * The DOM element of the range calendar: the `<div>`, or the element of the `as` component or the `asChild` child. It is
   * `null` before mount.
   *
   * @example
   * <RangeCalendarRoot ref="calendar" />
   * <!-- In the script: const calendar = useTemplateRef('calendar'); then calendar.value?.element is the element. -->
   * @cckSemantic none
   * @cckParity Templates reach the DOM node through the component ref.
   */
  get element(): HTMLElement | null {
    return root.element();
  },
  /**
   * Moves the focus to the day with the focus stop, or to that month or year in the other views. It opens and reports
   * nothing. It does nothing before mount and in a disabled calendar.
   *
   * @example
   * <RangeCalendarRoot ref="calendar" aria-label="Trip dates" />
   * <!-- In the script: const calendar = useTemplateRef('calendar'); then calendar.value?.focus(). -->
   *
   * @cckSemantic *.focus
   */
  focus(options?: FocusOptions): void {
    root.focus(options);
  },
});
</script>

<template>
  <Primitive
    :ref="root.follow"
    v-bind="root.bound.value"
    :as="as"
    :as-child="asChild"
    :priority-attrs="root.priority.value"
    :as-child-content="root.content"
  >
    <slot v-if="asChild" v-bind="root.state.value" />
    <template v-else>
      <slot v-bind="root.state.value"><CalendarDefaultLayout /></slot>
      <CalendarAnnouncement />
    </template>
  </Primitive>
</template>
