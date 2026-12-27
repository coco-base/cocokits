<script setup lang="ts">
import { computed, mergeProps, provide, ref, useAttrs } from 'vue';
import { formatNumber } from '@cocokits/cdk/i18n';
import {
  PAGINATOR_DEFAULT_LABELS,
  getDisplayedPageSizeOptions,
  getPageCount,
  getPageIndexAfterPageSizeChange,
  getPageItems,
  getPageTarget,
  getPageWindowStart,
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
// `undefined` until the user picks a size: the size then follows the config and the options.
const pageSizeModel = useDefaultModel(props, 'pageSize', props.defaultPageSize);

// The window of the last press, written only by presses (never during render), so the server and the first client
// draw agree. Each draw keeps it while it draws the current page.
const windowStart = ref<number | undefined>(undefined);

/** The first page of the window to draw: the remembered one while it draws `pageIndex`. */
function drawnStart(pageIndex: number, pageCount: number): number {
  const { siblingCount, showEdges } = config.value;
  return getPageWindowStart(pageIndex, pageCount, siblingCount, showEdges, windowStart.value);
}

const view = computed((): PaginatorView => {
  const { pageSize: configPageSize, pageSizeOptions, siblingCount, showEdges, labels: configLabels } = config.value;
  const pageIndex = Math.max(pageIndexModel.value ?? 0, 0);
  const pageSize = resolvePageSize(pageSizeModel.value, configPageSize, pageSizeOptions);
  const pageCount = getPageCount(props.length, pageSize);
  const labels = { ...PAGINATOR_DEFAULT_LABELS, ...configLabels };
  return {
    pageIndex,
    pageSize,
    pageCount,
    length: props.length,
    pageSizeOptions: getDisplayedPageSizeOptions(pageSizeOptions, pageSize),
    items: getPageItems(pageIndex, pageCount, siblingCount, showEdges, drawnStart(pageIndex, pageCount)),
    disabled: props.disabled,
    labels,
    format,
    parts: getPaginatorProps({ pageIndex, pageCount, disabled: props.disabled, labels, format }),
  };
});

/** Remembers the window that draws `pageIndex` of `pageCount`, starting from the window drawn now. */
function remember(pageIndex: number, pageCount: number): void {
  const { siblingCount, showEdges } = config.value;
  const { pageIndex: shown, pageCount: shownCount } = view.value;
  windowStart.value = getPageWindowStart(pageIndex, pageCount, siblingCount, showEdges, drawnStart(shown, shownCount));
}

const context: PaginatorContextValue = {
  view,
  press(target) {
    const { pageIndex, pageCount, disabled } = view.value;
    const next = getPageTarget(target, pageIndex, pageCount);
    if (disabled || next === null) return;
    remember(next, pageCount);
    pageIndexModel.value = next; // emits update:pageIndex
  },
  // The page size first, then the page when it moved, so the first shown item stays on the page.
  pickPageSize(next) {
    const { pageIndex, pageSize, disabled } = view.value;
    if (disabled || next === pageSize) return;
    const nextIndex = getPageIndexAfterPageSizeChange(pageIndex, pageSize, next);
    remember(nextIndex, getPageCount(props.length, next));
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
