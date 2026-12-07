<script setup lang="ts">
import { computed, mergeProps, provide, useAttrs } from 'vue';
import { formatNumber } from '@cocokits/cdk/i18n';
import {
  PAGINATOR_DEFAULT_LABELS,
  getDisplayedPageSizeOptions,
  getPageCount,
  getPageIndexAfterPageSizeChange,
  getPageItems,
  getPageTarget,
  getPaginatorProps,
  paginatorAnatomy,
  resolvePageSize,
} from '@cocokits/machines/paginator';
import { Primitive, useLocale, useThemeAttrs } from '@cocokits/vue-core';
import { useDefaultModel } from '../internal/use-default-model';
import { PAGINATOR_KEY, type PaginatorContextValue, type PaginatorView } from './paginator.context';
import { usePaginatorConfig } from './paginator.config';
import type { PaginatorRootEmits, PaginatorRootProps } from './paginator.types';

defineOptions({ name: 'CckPaginatorRoot', inheritAttrs: false });

// A Boolean prop that is absent would be `false`; `undefined` lets the config decide.
const props = withDefaults(defineProps<PaginatorRootProps>(), {
  pageIndex: undefined,
  defaultPageIndex: 0,
  pageSize: undefined,
  defaultPageSize: undefined,
  length: 0,
  pageSizeOptions: undefined,
  siblingCount: undefined,
  showEdges: undefined,
  disabled: false,
  labels: undefined,
  as: 'div',
  asChild: false,
});
defineEmits<PaginatorRootEmits>();
defineSlots<{
  /**
   * The parts of the paginator, in the order you want them: `PaginatorPageSizeLabel`, `PaginatorPageSize`,
   * `PaginatorRangeLabel` and `PaginatorControls`. When not set, the root is empty.
   *
   * @example
   * <PaginatorRoot :length="237" :page-size-options="[10, 25, 50]">
   *   <PaginatorPageSizeLabel />
   *   <PaginatorPageSize />
   *   <PaginatorRangeLabel />
   *   <PaginatorControls>
   *     <PaginatorPrevious />
   *     <PaginatorNext />
   *   </PaginatorControls>
   * </PaginatorRoot>
   * @example
   * <PaginatorRoot :length="237" show-edges>
   *   <PaginatorControls>
   *     <PaginatorFirst />
   *     <PaginatorPrevious />
   *     <PaginatorList #default="{ items }">
   *       <template v-for="(item, index) in items" :key="index">
   *         <PaginatorItem v-if="item.type === 'page'" :page-index="item.pageIndex" />
   *         <PaginatorEllipsis v-else />
   *       </template>
   *     </PaginatorList>
   *     <PaginatorNext />
   *     <PaginatorLast />
   *   </PaginatorControls>
   * </PaginatorRoot>
   *
   * @cckSemantic paginator.default
   */
  default?(): unknown;
}>();

const attrs = useAttrs();
const themeAttrs = useThemeAttrs(paginatorAnatomy);
const config = usePaginatorConfig(() => ({
  pageSizeOptions: props.pageSizeOptions,
  siblingCount: props.siblingCount,
  showEdges: props.showEdges,
  labels: props.labels,
}));
const locale = useLocale();
const format = (value: number): string => formatNumber(value, locale.value);

const pageIndexModel = useDefaultModel(props, 'pageIndex', props.defaultPageIndex);
const pageSizeModel = useDefaultModel(
  props,
  'pageSize',
  resolvePageSize(props.defaultPageSize, config.value.pageSize, config.value.pageSizeOptions),
);

const view = computed((): PaginatorView => {
  const { pageSizeOptions = [], siblingCount = 2, showEdges = false, labels: configLabels } = config.value;
  const pageIndex = Math.max(pageIndexModel.value ?? 0, 0);
  const pageSize = pageSizeModel.value ?? 0;
  const pageCount = getPageCount(props.length, pageSize);
  const labels = { ...PAGINATOR_DEFAULT_LABELS, ...configLabels };
  return {
    pageIndex,
    pageSize,
    pageCount,
    length: props.length,
    pageSizeOptions: getDisplayedPageSizeOptions(pageSizeOptions, pageSize),
    items: getPageItems(pageIndex, pageCount, siblingCount, showEdges),
    disabled: props.disabled,
    labels,
    format,
    parts: getPaginatorProps({ pageIndex, pageCount, disabled: props.disabled, labels, format }),
  };
});

const context: PaginatorContextValue = {
  view,
  press(target) {
    const { pageIndex, pageCount, disabled } = view.value;
    const next = getPageTarget(target, pageIndex, pageCount);
    if (disabled || next === null) return;
    pageIndexModel.value = next; // emits update:pageIndex
  },
  // The page size first, then the page when it moved, so the first shown item stays on the page.
  pickPageSize(next) {
    const { pageIndex, pageSize, disabled } = view.value;
    if (disabled || next === pageSize) return;
    const nextIndex = getPageIndexAfterPageSizeChange(pageIndex, pageSize, next);
    pageSizeModel.value = next; // emits update:pageSize
    if (nextIndex !== pageIndex) pageIndexModel.value = nextIndex; // emits update:pageIndex
  },
};
provide(PAGINATOR_KEY, context);

const bound = computed(() => mergeProps(themeAttrs.value.root, attrs, { ...view.value.parts.root }));
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="asChild" :priority-attrs="['data-disabled']">
    <slot />
  </Primitive>
</template>
