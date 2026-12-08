import { h, type VNode } from 'vue';
import {
  TableBody,
  TableCaption,
  TableCell,
  TableContainer,
  TableDetailCell,
  TableDetailRow,
  TableEmptyCell,
  TableEmptyRow,
  TableExpandTrigger,
  TableFooter,
  TableFooterCell,
  TableFooterRow,
  TableHeader,
  TableHeaderCell,
  TableHeaderRow,
  TableRoot,
  TableRow,
  TableRowHeaderCell,
  TableSortTrigger,
} from '../index';

export { mountView } from '../../internal/tests/mount-helpers';

/** The options of {@link tableView}. */
export interface TableViewOptions {
  /** Props and listeners of the root. */
  readonly root?: Record<string, unknown>;
  /** Props of the second row (value `b`). */
  readonly secondRow?: Record<string, unknown>;
  /** Attributes of the trigger of the Total column. */
  readonly totalTrigger?: Record<string, unknown>;
  /** Whether the root has an `aria-label`; the default is `true`. */
  readonly named?: boolean;
  /** Attributes of the expand trigger of the first row. */
  readonly expandTrigger?: Record<string, unknown>;
  /** The content of the expand trigger of the first row. */
  readonly expandContent?: () => string;
}

/** A table with two sortable columns and two rows that expand, an empty row and a footer. */
export function tableView(options: TableViewOptions = {}): () => VNode {
  return () =>
    h(TableContainer, null, () =>
      h(TableRoot, { ...(options.named === false ? {} : { 'aria-label': 'Orders' }), ...options.root }, () => [
        h(TableHeader, null, () =>
          h(TableHeaderRow, null, () => [
            h(TableHeaderCell, { column: 'name' }, () => h(TableSortTrigger, null, () => 'Name')),
            h(TableHeaderCell, { column: 'total' }, () => h(TableSortTrigger, options.totalTrigger, () => 'Total')),
            h(TableHeaderCell, null, () => 'Actions'),
          ]),
        ),
        h(TableBody, null, () => [
          h(TableRow, { value: 'a' }, () => [
            h(TableRowHeaderCell, null, () => 'Ada'),
            h(TableCell, null, () => '20'),
            h(TableCell, null, () => h(TableExpandTrigger, options.expandTrigger, options.expandContent)),
          ]),
          h(TableDetailRow, { value: 'a' }, () => h(TableDetailCell, { colspan: 3 }, () => 'Detail of Ada')),
          h(TableRow, { value: 'b', ...options.secondRow }, () => [
            h(TableRowHeaderCell, null, () => 'Bo'),
            h(TableCell, null, () => '5'),
            h(TableCell, null, () => h(TableExpandTrigger)),
          ]),
          h(TableDetailRow, { value: 'b' }, () => h(TableDetailCell, { colspan: 3 }, () => 'Detail of Bo')),
          h(TableEmptyRow, null, () => h(TableEmptyCell, { colspan: 3 }, () => 'No more')),
        ]),
        h(TableFooter, null, () => h(TableFooterRow, null, () => h(TableFooterCell, { colspan: 3 }, () => 'Sum'))),
      ]),
    );
}

/** A root with a caption instead of an `aria-label`. */
export function captionedView(): () => VNode {
  return () => h(TableRoot, null, () => h(TableCaption, null, () => 'Orders'));
}

/** The `aria-sort` and `data-sort-direction` of every header cell, as text. */
export function sortFacts(): string[] {
  return [...document.querySelectorAll('.cck-table__header-cell')].map(
    (cell) => `${String(cell.getAttribute('aria-sort'))}/${String(cell.getAttribute('data-sort-direction'))}`,
  );
}

/** The element, or a failed test when the query found none. */
export function must(selector: string, index = 0): HTMLElement {
  const element = [...document.querySelectorAll<HTMLElement>(selector)].at(index);
  if (!element) throw new Error(`No element matches ${selector}`);
  return element;
}
