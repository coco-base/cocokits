<script setup lang="ts">
import { computed, h, mergeProps, useAttrs, type VNode } from 'vue';
import { datePickerAnatomy, getTriggerIconProps } from '@cocokits/machines/date-picker';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { omit } from '../internal/record';
import { partIconNodes } from '../internal/own-content';
import { usePartIcon } from '../internal/use-part-icon';
import { SvgIcon } from '../svg-icon';
import type { DatePickerTriggerIconProps } from './date-picker-parts.types';

defineOptions({ name: 'CckDatePickerTriggerIcon', inheritAttrs: false });

withDefaults(defineProps<DatePickerTriggerIconProps>(), { as: 'span', asChild: false });
defineSlots<{
  /**
   * The icon. When not set, the part draws the icon of the theme.
   *
   * @example
   * <DatePickerTriggerIcon>v</DatePickerTriggerIcon>
   * @cckSemantic date-picker.triggerIcon
   */
  default?(): unknown;
}>();

const attrs = useAttrs();
const themeAttrs = useThemeAttrs(datePickerAnatomy);
const iconName = usePartIcon(datePickerAnatomy.block, 'triggerIcon');
const bound = computed(() =>
  mergeProps(
    omit(attrs, 'class', 'aria-hidden'),
    themeAttrs.value.triggerIcon,
    { ...getTriggerIconProps() },
    {
      class: attrs.class,
    },
  ),
);
/** The content of an `asChild` child: its own, else the icon. */
const content = (own: VNode[] | undefined): VNode[] =>
  partIconNodes(own, iconName.value === '' ? undefined : h(SvgIcon, { iconName: iconName.value }));
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="asChild" :priority-attrs="['aria-hidden']" :as-child-content="content">
    <slot><SvgIcon v-if="iconName !== ''" :icon-name="iconName" /></slot>
  </Primitive>
</template>
