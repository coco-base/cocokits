<script setup lang="ts">
import { h, type VNode } from 'vue';
import { calendarAnatomy } from '@cocokits/machines/calendar';
import { Primitive } from '@cocokits/vue-core';
import { partIconNodes } from '../internal/own-content';
import { usePartIcon } from '../internal/use-part-icon';
import { SvgIcon } from '../svg-icon';
import type { CalendarNextProps } from './calendar-parts.types';
import { useCalendarPart } from './use-calendar-part';

defineOptions({ name: 'CckCalendarNext', inheritAttrs: false });

const props = withDefaults(defineProps<CalendarNextProps>(), { as: 'button', asChild: false });
defineSlots<{
  /**
   * The content of the button. When not set, the button shows the icon of the theme.
   *
   * @example
   * <CalendarNext>Forward</CalendarNext>
   */
  default?(): unknown;
}>();

const { bound, priority } = useCalendarPart('nextTrigger', 'CalendarNext', () => props);
const iconName = usePartIcon(calendarAnatomy.block, 'nextTrigger');
/** The content of an `asChild` child: its own, else the icon. */
const content = (own: VNode[] | undefined): VNode[] => partIconNodes(own, h(SvgIcon, { iconName: iconName.value }));
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="asChild" :priority-attrs="priority" :as-child-content="content">
    <slot><SvgIcon :icon-name="iconName" /></slot>
  </Primitive>
</template>
