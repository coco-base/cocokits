<script setup lang="ts">
import { Primitive } from '@cocokits/vue-core';
import type { CalendarHeaderProps } from './calendar-parts.types';
import { useCalendarPart } from './use-calendar-part';

defineOptions({ name: 'CckCalendarHeader', inheritAttrs: false });

withDefaults(defineProps<CalendarHeaderProps>(), { as: 'div', asChild: false });
defineSlots<{
  /**
   * The header content: the previous, view and next buttons, in any order, and your own content. When not set, the
   * header is empty.
   *
   * @example
   * <CalendarHeader>
   *   <CalendarPrev />
   *   <CalendarViewTrigger />
   *   <CalendarNext />
   * </CalendarHeader>
   */
  default?(): unknown;
}>();

const { bound, priority } = useCalendarPart('header', 'CalendarHeader');
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="asChild" :priority-attrs="priority"><slot /></Primitive>
</template>
