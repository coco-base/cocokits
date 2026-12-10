<script setup lang="ts">
import { h, type VNode } from 'vue';
import { calendarAnatomy } from '@cocokits/machines/calendar';
import { Primitive } from '@cocokits/vue-core';
import { partIconNodes } from '../internal/own-content';
import { usePartIcon } from '../internal/use-part-icon';
import { SvgIcon } from '../svg-icon';
import type { CalendarViewTriggerIconProps } from './calendar-parts.types';
import { useCalendarPart } from './use-calendar-part';

defineOptions({ name: 'CckCalendarViewTriggerIcon', inheritAttrs: false });

withDefaults(defineProps<CalendarViewTriggerIconProps>(), { as: 'span', asChild: false });
defineSlots<{
  /**
   * The icon. When not set, the part draws the icon of the theme.
   *
   * @example
   * <CalendarViewTriggerIcon>v</CalendarViewTriggerIcon>
   */
  default?(): unknown;
}>();

const { bound, priority } = useCalendarPart('viewTriggerIcon', 'CalendarViewTriggerIcon');
const iconName = usePartIcon(calendarAnatomy.block, 'viewTriggerIcon');
/** The content of an `asChild` child: its own, else the icon. */
const content = (own: VNode[] | undefined): VNode[] => partIconNodes(own, h(SvgIcon, { iconName: iconName.value }));
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="asChild" :priority-attrs="priority" :as-child-content="content">
    <slot><SvgIcon :icon-name="iconName" /></slot>
  </Primitive>
</template>
