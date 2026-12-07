<script setup lang="ts">
import { computed, h, inject, mergeProps, onMounted, useAttrs, useSlots, type VNode } from 'vue';
import { getTableExpandTriggerProps, tableAnatomy, tableMessages } from '@cocokits/machines/table';
import { isDevelopment, Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { Nodes, partIconNodes } from '../internal/own-content';
import { omit } from '../internal/record';
import { usePartIcon } from '../internal/use-part-icon';
import { SvgIcon } from '../svg-icon';
import { TABLE_ROW_KEY, useTableContext } from './table.context';
import type { TableExpandTriggerProps } from './table.types';

defineOptions({ name: 'CckTableExpandTrigger', inheritAttrs: false });

const props = withDefaults(defineProps<TableExpandTriggerProps>(), { as: 'button', asChild: false });
defineSlots<{
  /**
   * The content of the trigger. When not set, the trigger shows the icon of the theme, else a default chevron.
   *
   * @example
   * <TableExpandTrigger>More</TableExpandTrigger>
   *
   * @cckSemantic table.expandTrigger.default
   * @cckParity The content of the part.
   */
  default?(): unknown;
}>();

const ctx = useTableContext('TableExpandTrigger');
const row = computed(() => inject(TABLE_ROW_KEY, undefined)?.row.value ?? {});
const themeAttrs = useThemeAttrs(tableAnatomy);
const attrs = useAttrs();
const slots = useSlots();
const iconName = usePartIcon(tableAnatomy.block, 'expandTrigger');
const trigger = computed(() => {
  const label = attrs['aria-label'];
  const labelledby = attrs['aria-labelledby'];
  const machine = getTableExpandTriggerProps(
    ctx.state.value,
    row.value,
    {
      label: typeof label === 'string' ? label : undefined,
      labelledby: typeof labelledby === 'string' ? labelledby : undefined,
    },
    ctx.send,
  );
  // An absent `disabled` must not erase the author's own native `disabled`.
  return machine.disabled === undefined ? omit(machine, 'disabled') : machine;
});
// The state markers come last, so a consumer value never replaces them.
const bound = computed(() => mergeProps(themeAttrs.value.expandTrigger, attrs, { ...trigger.value }));
const priorityAttrs = ['aria-expanded', 'aria-controls', 'aria-label', 'disabled', 'data-expanded', 'data-disabled'];

const isChild = computed(() => props.asChild || props.as === 'template');
const withIcon = (content?: VNode[]): VNode[] => partIconNodes(content, h(SvgIcon, { iconName: iconName.value }));

onMounted(() => {
  if (row.value.value === undefined && isDevelopment()) console.error(tableMessages.expandTriggerWithoutValue);
});
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="asChild" :priority-attrs="priorityAttrs" :as-child-content="withIcon">
    <slot v-if="isChild" />
    <Nodes v-else :nodes="withIcon(slots.default?.())" />
  </Primitive>
</template>
