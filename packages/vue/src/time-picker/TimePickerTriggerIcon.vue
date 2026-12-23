<script setup lang="ts">
import { computed, h, mergeProps, useAttrs, useSlots, type VNode } from 'vue';
import { timePickerAnatomy } from '@cocokits/machines/time-picker';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { omit } from '../internal/record';
import { Nodes, partIconNodes } from '../internal/own-content';
import { usePartIcon } from '../internal/use-part-icon';
import { SvgIcon } from '../svg-icon';
import { useTimePickerContext } from './time-picker.context';
import type { TimePickerTriggerIconProps } from './time-picker.types';

defineOptions({ name: 'CckTimePickerTriggerIcon', inheritAttrs: false });

const props = withDefaults(defineProps<TimePickerTriggerIconProps>(), { as: 'span', asChild: false });
defineSlots<{
  /**
   * The icon to draw in place of the icon of the part. When not set, the part shows the icon its theme names, else
   * the default `clock`.
   *
   * @example
   * <TimePickerTriggerIcon><SvgIcon icon-name="calendar" /></TimePickerTriggerIcon>
   * @cckSemantic time-picker.triggerIcon
   */
  default?(): unknown;
}>();

const ctx = useTimePickerContext('TimePickerTriggerIcon');
const themeAttrs = useThemeAttrs(timePickerAnatomy);
const attrs = useAttrs();
const bound = computed(() =>
  mergeProps(themeAttrs.value.triggerIcon, omit(attrs, 'class', 'aria-hidden'), {
    ...ctx.parts.value.triggerIcon,
    class: [ctx.parts.value.triggerIcon.class, attrs.class],
  }),
);
const slots = useSlots();
const iconName = usePartIcon(timePickerAnatomy.block, 'triggerIcon');
/** Whether the part merges onto its slot child: `asChild`, or `as="template"`, which means the same. */
const merges = computed(() => props.asChild || props.as === 'template');
/** The content of the part: the author's, else its icon. With `asChild` the child's own children. */
const content = (own: VNode[] | undefined): VNode[] => partIconNodes(own, h(SvgIcon, { iconName: iconName.value }));
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="merges" :as-child-content="content">
    <slot v-if="merges" />
    <Nodes v-else :nodes="content(slots.default?.())" />
  </Primitive>
</template>
