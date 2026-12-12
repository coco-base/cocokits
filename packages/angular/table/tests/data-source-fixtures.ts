import { Component, signal, type WritableSignal } from '@angular/core';
import { CckPaginator } from '@cocokits/angular/paginator';
import { CckTableDataSource, CckTableImports, type CckTableDataSourceOptions } from '../index';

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

/** The options of the host's data source; a test sets them before the first render. */
export const hostOptions: { current: CckTableDataSourceOptions<Order> } = { current: {} };

/** A table and a paginator over one data source, as an app writes them. */
@Component({
  imports: [...CckTableImports, CckPaginator],
  template: `
    <table cckTable aria-label="Orders" [(sort)]="source.sort">
      <thead cckTableHeader>
        <tr cckTableHeaderRow>
          <th cckTableHeaderCell column="id"><button cckTableSortTrigger>Id</button></th>
          <th cckTableHeaderCell column="total"><button cckTableSortTrigger>Total</button></th>
        </tr>
      </thead>
      <tbody cckTableBody>
        @for (order of source.rows(); track order.id; let i = $index) {
          <tr cckTableRow [value]="order.id" [index]="i">
            <th cckTableRowHeaderCell>{{ order.id }}</th>
            <td cckTableCell>{{ order.total }}</td>
          </tr>
        }
      </tbody>
    </table>
    <cck-paginator
      [(pageIndex)]="source.pageIndex"
      [(pageSize)]="source.pageSize"
      [length]="source.length()"
      (pageIndexChange)="pageEvents.set(pageEvents() + 1)"
    />
  `,
})
export class OrdersHost {
  protected readonly note = 'Orders';
  readonly source = new CckTableDataSource<Order>(hostOptions.current);
  readonly pageEvents: WritableSignal<number> = signal(0);
}

/** The ids of the rendered rows, in order. */
export const renderedIds = (): string[] =>
  Array.from(document.querySelectorAll('tbody th')).map((cell) => cell.textContent.trim());
