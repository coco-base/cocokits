import { defineComponent, h, nextTick, type PropType, type VNode } from 'vue';
import { PaginatorControls, PaginatorNext, PaginatorPrevious, PaginatorRoot } from '../../paginator';
import {
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableHeaderRow,
  TableRoot,
  TableRow,
  TableRowHeaderCell,
  TableSortTrigger,
  useTableData,
  type TableData,
  type TableDataOptions,
} from '../index';

export { mountView } from '../../internal/tests/mount-helpers';

/** One order of the fixture. */
export interface Order {
  readonly id: string;
  readonly status: string;
  readonly total: number;
}

const statuses = ['open', 'paid', 'pending', 'refunded', 'paid'] as const;

/** 25 orders: `o01` to `o25`, a status in turn, and a total that falls as the id grows. */
export const orders: readonly Order[] = Array.from({ length: 25 }, (_, index) => ({
  id: `o${String(index + 1).padStart(2, '0')}`,
  status: statuses[index % statuses.length] ?? 'open',
  total: 1000 - index * 10,
}));

/** The props of {@link OrdersHost}. */
export interface OrdersHostProps {
  /** The options of the data source. */
  readonly options: TableDataOptions<Order>;
  /** Called once in `setup` with the data source, so a test can read and write its refs. */
  readonly onSource: (source: TableData<Order>) => void;
  /** Called for every `update:pageIndex` event of the paginator. */
  readonly onPageIndexChange?: () => void;
}

/** A table and a paginator over one data source, as an app writes them. */
export const OrdersHost = defineComponent({
  props: {
    options: { type: Object as PropType<TableDataOptions<Order>>, required: true },
    onSource: { type: Function as PropType<OrdersHostProps['onSource']>, required: true },
    onPageIndexChange: { type: Function as PropType<() => void>, default: undefined },
  },
  setup(props): () => VNode[] {
    const source = useTableData<Order>(props.options);
    props.onSource(source);
    return () => [
      h(
        TableRoot,
        {
          'aria-label': 'Orders',
          sort: source.sort.value,
          'onUpdate:sort': (next: typeof source.sort.value) => {
            source.sort.value = next;
          },
        },
        () => [
          h(TableHeader, null, () =>
            h(TableHeaderRow, null, () => [
              h(TableHeaderCell, { column: 'id' }, () => h(TableSortTrigger, null, () => 'Id')),
              h(TableHeaderCell, { column: 'total' }, () => h(TableSortTrigger, null, () => 'Total')),
            ]),
          ),
          h(TableBody, null, () =>
            source.rows.value.map((order, index) =>
              h(TableRow, { key: order.id, value: order.id, index }, () => [
                h(TableRowHeaderCell, null, () => order.id),
                h(TableCell, null, () => String(order.total)),
              ]),
            ),
          ),
        ],
      ),
      h(
        PaginatorRoot,
        {
          pageIndex: source.pageIndex.value,
          pageSize: source.pageSize.value,
          length: source.length.value,
          'onUpdate:pageIndex': (next: number) => {
            source.pageIndex.value = next;
            props.onPageIndexChange?.();
          },
          'onUpdate:pageSize': (next: number) => {
            source.pageSize.value = next;
          },
        },
        () => h(PaginatorControls, null, () => [h(PaginatorPrevious), h(PaginatorNext)]),
      ),
    ];
  },
});

/** The ids of the rendered rows, in order. */
export const renderedIds = (): string[] =>
  Array.from(document.querySelectorAll('tbody th')).map((cell) => cell.textContent.trim());

/** The ids `from` to `to` of the fixture, one-based and included. */
export const ids = (from: number, to: number): string[] => orders.slice(from - 1, to).map((order) => order.id);

/** Waits until Vue has flushed the watchers and the render after a write. */
export async function flush(): Promise<void> {
  await nextTick();
  await nextTick();
}
