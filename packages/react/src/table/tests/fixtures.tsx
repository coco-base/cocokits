import { StrictMode, type ReactElement, type ReactNode } from 'react';
import { Table, type TableExpandTriggerProps, type TableRootProps, type TableRowProps } from '../index';

/** Props of the {@link Example}: the Root props and the facts of the rows. */
export interface ExampleProps extends Omit<TableRootProps, 'children'> {
  readonly secondRow?: TableRowProps;
  /** Props of the expand trigger of the first row. */
  readonly expandTrigger?: TableExpandTriggerProps;
  readonly sortDisabled?: boolean;
  readonly named?: boolean;
  readonly extra?: ReactNode;
}

/** A table with two sortable columns and two rows that expand; the second row takes the props of `secondRow`. */
export function Example({
  secondRow,
  expandTrigger,
  sortDisabled = false,
  named = true,
  extra,
  ...root
}: ExampleProps): ReactElement {
  return (
    <StrictMode>
      <Table.Container>
        <Table.Root {...(named ? { 'aria-label': 'Orders' } : {})} {...root}>
          <Table.Header>
            <Table.HeaderRow>
              <Table.HeaderCell column="name">
                <Table.SortTrigger>Name</Table.SortTrigger>
              </Table.HeaderCell>
              <Table.HeaderCell column="total">
                <Table.SortTrigger disabled={sortDisabled}>Total</Table.SortTrigger>
              </Table.HeaderCell>
              <Table.HeaderCell>Actions</Table.HeaderCell>
            </Table.HeaderRow>
          </Table.Header>
          <Table.Body>
            <Table.Row value="a">
              <Table.RowHeaderCell>Ada</Table.RowHeaderCell>
              <Table.Cell>20</Table.Cell>
              <Table.Cell>
                <Table.ExpandTrigger {...expandTrigger} />
              </Table.Cell>
            </Table.Row>
            <Table.DetailRow value="a">
              <Table.DetailCell colSpan={3}>Detail of Ada</Table.DetailCell>
            </Table.DetailRow>
            <Table.Row value="b" {...secondRow}>
              <Table.RowHeaderCell>Bo</Table.RowHeaderCell>
              <Table.Cell>5</Table.Cell>
              <Table.Cell>
                <Table.ExpandTrigger />
              </Table.Cell>
            </Table.Row>
            <Table.DetailRow value="b">
              <Table.DetailCell colSpan={3}>Detail of Bo</Table.DetailCell>
            </Table.DetailRow>
            <Table.EmptyRow>
              <Table.EmptyCell colSpan={3}>No more</Table.EmptyCell>
            </Table.EmptyRow>
          </Table.Body>
          <Table.Footer>
            <Table.FooterRow>
              <Table.FooterCell colSpan={3}>Sum</Table.FooterCell>
            </Table.FooterRow>
          </Table.Footer>
          {extra}
        </Table.Root>
      </Table.Container>
    </StrictMode>
  );
}

/** The `aria-sort` and `data-sort-direction` of every header cell that has a column, as text. */
export function sortFacts(): string[] {
  return [...document.querySelectorAll('.cck-table__header-cell')].map(
    (cell) => `${String(cell.getAttribute('aria-sort'))}/${String(cell.getAttribute('data-sort-direction'))}`,
  );
}

/** The element, or a failed test when the query found none. */
export function must(element: Element | null): HTMLElement {
  if (element === null) throw new Error('The element is not in the document.');
  return element as HTMLElement;
}
