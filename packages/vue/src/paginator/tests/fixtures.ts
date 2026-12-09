import { h, type VNode } from 'vue';
import {
  PaginatorControls,
  PaginatorFirst,
  PaginatorLast,
  PaginatorList,
  PaginatorNext,
  PaginatorPageSize,
  PaginatorPageSizeLabel,
  PaginatorPrevious,
  PaginatorRangeLabel,
  PaginatorRoot,
} from '../index';

export { stubOverlayBrowser } from '../../internal/tests/stub-overlay-browser';
export { mountView } from '../../internal/tests/mount-helpers';

/** The props of the root in a test, with the listeners by their Vue names. */
export type RootProps = Record<string, unknown>;

/** The default layout in one order: page size, range label, controls with first to last. */
export function full(props: RootProps = {}, links = true): VNode {
  return h(PaginatorRoot, props, () => [
    h(PaginatorPageSizeLabel),
    h(PaginatorPageSize),
    h(PaginatorRangeLabel),
    h(PaginatorControls, null, () => [
      h(PaginatorFirst),
      h(PaginatorPrevious),
      links ? h(PaginatorList) : null,
      h(PaginatorNext),
      h(PaginatorLast),
    ]),
  ]);
}

/** The paginator with the options of the usual Table footer: 237 items, sizes 10, 25 and 50. */
export function example(props: RootProps = {}): VNode {
  return full({ length: 237, pageSizeOptions: [10, 25, 50], defaultPageSize: 10, ...props });
}
