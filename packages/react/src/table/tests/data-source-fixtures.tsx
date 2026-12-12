import type { ReactElement } from 'react';
import { Paginator } from '../../paginator';
import { Table, useTableData, type TableData, type TableDataOptions } from '../index';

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

/** Props of the {@link OrdersHost}. */
export interface OrdersHostProps {
  /** The options of the data source. Keep `data` the same between renders. */
  readonly options: TableDataOptions<Order>;
  /** Called in every render with the data source, so a test can read and write it. */
  readonly onSource: (source: TableData<Order>) => void;
  /** Called for every change event of the paginator. */
  readonly onPageIndexChange?: () => void;
  /** Children inside the table, such as a provider's own part. */
  readonly wrap?: (table: ReactElement) => ReactElement;
}

/** A table and a paginator over one data source, as an app writes them. */
export function OrdersHost({ options, onSource, onPageIndexChange, wrap }: OrdersHostProps): ReactElement {
  const source = useTableData<Order>(options);
  onSource(source);
  const table = (
    <Table.Root aria-label="Orders" sort={source.sort} onSortChange={source.setSort}>
      <Table.Header>
        <Table.HeaderRow>
          <Table.HeaderCell column="id">
            <Table.SortTrigger>Id</Table.SortTrigger>
          </Table.HeaderCell>
          <Table.HeaderCell column="total">
            <Table.SortTrigger>Total</Table.SortTrigger>
          </Table.HeaderCell>
        </Table.HeaderRow>
      </Table.Header>
      <Table.Body>
        {source.rows.map((order, index) => (
          <Table.Row key={order.id} value={order.id} index={index}>
            <Table.RowHeaderCell>{order.id}</Table.RowHeaderCell>
            <Table.Cell>{order.total}</Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
    </Table.Root>
  );
  return (
    <>
      {wrap === undefined ? table : wrap(table)}
      <Paginator.Root
        pageIndex={source.pageIndex}
        pageSize={source.pageSize}
        length={source.length}
        onPageIndexChange={(next) => {
          source.setPageIndex(next);
          onPageIndexChange?.();
        }}
        onPageSizeChange={source.setPageSize}
      >
        <Paginator.Controls>
          <Paginator.Previous />
          <Paginator.Next />
        </Paginator.Controls>
      </Paginator.Root>
    </>
  );
}

/** The ids of the rendered rows, in order. */
export const renderedIds = (): string[] =>
  Array.from(document.querySelectorAll('tbody th')).map((cell) => cell.textContent.trim());

/** The ids `from` to `to` of the fixture, one-based and included. */
export const ids = (from: number, to: number): string[] => orders.slice(from - 1, to).map((order) => order.id);
