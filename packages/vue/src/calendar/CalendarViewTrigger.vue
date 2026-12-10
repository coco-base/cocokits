<script setup lang="ts">
import { Fragment, h, type VNode } from 'vue';
import { Primitive } from '@cocokits/vue-core';
import { partIconNodes } from '../internal/own-content';
import CalendarHeading from './CalendarHeading.vue';
import CalendarViewTriggerIcon from './CalendarViewTriggerIcon.vue';
import type { CalendarViewTriggerProps } from './calendar-parts.types';
import { useCalendarPart } from './use-calendar-part';

defineOptions({ name: 'CckCalendarViewTrigger', inheritAttrs: false });

const props = withDefaults(defineProps<CalendarViewTriggerProps>(), { as: 'button', asChild: false });
defineSlots<{
  /**
   * The content of the button. When not set, the button shows the heading and its icon.
   *
   * @example
   * <CalendarViewTrigger>
   *   <CalendarHeading />
   *   <CalendarViewTriggerIcon />
   * </CalendarViewTrigger>
   */
  default?(): unknown;
}>();

const { bound, priority } = useCalendarPart('viewTrigger', 'CalendarViewTrigger', () => props);
/** The content of an `asChild` child: its own, else the heading and the icon. */
const content = (own: VNode[] | undefined): VNode[] =>
  partIconNodes(own, h(Fragment, [h(CalendarHeading), h(CalendarViewTriggerIcon)]));
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="asChild" :priority-attrs="priority" :as-child-content="content">
    <slot><CalendarHeading /><CalendarViewTriggerIcon /></slot>
  </Primitive>
</template>
