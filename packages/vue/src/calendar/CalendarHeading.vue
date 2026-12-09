<script setup lang="ts">
import { createTextVNode, type VNode } from 'vue';
import { Primitive } from '@cocokits/vue-core';
import { isEmptyContent } from '../internal/own-content';
import { useCalendarContext } from './calendar.context';
import type { CalendarHeadingProps } from './calendar-parts.types';
import { useCalendarPart } from './use-calendar-part';

defineOptions({ name: 'CckCalendarHeading', inheritAttrs: false });

withDefaults(defineProps<CalendarHeadingProps>(), { as: 'span', asChild: false });
defineSlots<{
  /**
   * The visible text. When not set, the heading shows what the calendar shows, such as "December 2026".
   *
   * @example
   * <CalendarHeading />
   */
  default?(): unknown;
}>();

const ctx = useCalendarContext('CalendarHeading');
const { bound, priority } = useCalendarPart('heading', 'CalendarHeading');
/** The content of an `asChild` child: its own, else the heading text. */
const content = (own: VNode[] | undefined): VNode[] =>
  isEmptyContent(own) ? [createTextVNode(ctx.parts.value.layout.heading)] : (own ?? []);
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="asChild" :priority-attrs="priority" :as-child-content="content">
    <slot>{{ ctx.parts.value.layout.heading }}</slot>
  </Primitive>
</template>
