<script setup lang="ts">
import { computed, h, inject, mergeProps, onMounted, useAttrs, useSlots, type VNode } from 'vue';
import {
  getTableSortIndicatorProps,
  getTableSortTriggerProps,
  tableAnatomy,
  tableMessages,
} from '@cocokits/machines/table';
import { isDevelopment, Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { Nodes } from '../internal/own-content';
import { usePartIcon } from '../internal/use-part-icon';
import { SvgIcon } from '../svg-icon';
import { isDisabledAttr } from './is-disabled-attr';
import { TABLE_HEADER_CELL_KEY, useTableContext } from './table.context';
import type { TableSortTriggerProps } from './table.types';

defineOptions({ name: 'CckTableSortTrigger', inheritAttrs: false });

const props = withDefaults(defineProps<TableSortTriggerProps>(), { as: 'button', asChild: false });
defineSlots<{
  /**
   * The header text, which is also the accessible name. The sort indicator is added after it. When not set, the
   * trigger has no name, so you must give it an `aria-label`.
   *
   * @example
   * <TableSortTrigger>Total</TableSortTrigger>
   *
   * @cckSemantic table.default
   * @cckParity The content of the part.
   */
  default?(): unknown;
}>();

const ctx = useTableContext('TableSortTrigger');
const column = computed(() => inject(TABLE_HEADER_CELL_KEY, undefined)?.column.value);
const themeAttrs = useThemeAttrs(tableAnatomy);
const attrs = useAttrs();
const slots = useSlots();
const iconName = usePartIcon(tableAnatomy.block, 'sortIndicator');
// The native `disabled` attribute passes through to the element; the machine reads it too.
const disabled = computed(() => isDisabledAttr(attrs.disabled));
const trigger = computed(() => getTableSortTriggerProps(ctx.state.value, column.value, disabled.value, ctx.send));
// The state marker comes last, so a consumer value never replaces it.
const bound = computed(() => mergeProps(themeAttrs.value.sortTrigger, attrs, { ...trigger.value }));
const priorityAttrs = ['data-sort-direction'];

const isChild = computed(() => props.asChild || props.as === 'template');
/** The indicator is the last child of the trigger, whatever element renders it. */
function indicator(): VNode {
  return h(
    'span',
    { ...themeAttrs.value.sortIndicator, ...getTableSortIndicatorProps(ctx.state.value, column.value) },
    [h(SvgIcon, { iconName: iconName.value })],
  );
}
const withIndicator = (hostChildren: VNode[] = []): VNode[] => [...hostChildren, indicator()];

onMounted(() => {
  if (column.value === undefined && isDevelopment()) console.error(tableMessages.sortTriggerWithoutColumn);
});
</script>

<template>
  <Primitive
    v-bind="bound"
    :as="as"
    :as-child="asChild"
    :priority-attrs="priorityAttrs"
    :as-child-content="withIndicator"
  >
    <slot v-if="isChild" />
    <Nodes v-else :nodes="withIndicator(slots.default?.())" />
  </Primitive>
</template>
