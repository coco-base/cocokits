import {
  Component,
  Directive,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  computed,
  inject,
  input,
} from '@angular/core';
import { CckAttrs, bindAttrs, injectPartIconName } from '@cocokits/angular-core';
import { CckSvgIcon } from '@cocokits/angular/svg-icon';
import {
  getTableHeaderCellProps,
  getTableSortIndicatorProps,
  getTableSortTriggerProps,
  tableAnatomy,
  tableMessages,
} from '@cocokits/machines/table';
import { injectCckTable } from './table';

/**
 * A header cell, on a native `th`. It has `scope="col"` unless you set another `scope`.
 *
 * Give it a `column` to make a sort trigger inside it sort that column. While its column is the sorted one, the cell has `aria-sort` and `data-sort-direction`.
 *
 * @example
 * <th cckTableHeaderCell column="total"><button cckTableSortTrigger>Total</button></th>
 * @cckPart headerCell
 * @cckSlot default - The header text, or a sort trigger. When not set, the cell is empty.
 */
@Directive({
  selector: 'th[cckTableHeaderCell]',
  exportAs: 'cckTableHeaderCell',
  host: {
    '[class]': 'props().class',
    '[attr.scope]': 'props().scope',
    '[attr.aria-sort]': 'props()["aria-sort"] ?? null',
    '[attr.data-sort-direction]': 'props()["data-sort-direction"] ?? null',
    '[attr.column]': 'null',
  },
})
export class CckTableHeaderCell {
  /**
   * The name of the column. The sort of the table names it, and the sort trigger in this cell sorts it. When not set, the column cannot be sorted.
   * @remarks Write it only for a column that can be sorted.
   * @cckSemantic table.headerCell.column
   */
  readonly column = input<string | undefined>(undefined);

  /**
   * The cells this header names, as the native `scope`. When not set, it is `col`.
   * @defaultValue 'col'
   * @cckSemantic none
   * @cckParity The native attribute.
   */
  readonly scope = input<string | undefined>(undefined);

  private readonly table = injectCckTable('th[cckTableHeaderCell]');

  /** The props of the header cell. */
  protected readonly props = computed(() => getTableHeaderCellProps(this.table._state(), this.column(), this.scope()));

  constructor() {
    bindAttrs(inject<ElementRef<Element>>(ElementRef).nativeElement, () => this.table._theme().headerCell);
  }
}

/**
 * The button in a header cell that sorts the column of the cell. It ends with the sort indicator, an icon that your theme names.
 *
 * Put the header text inside. A press changes the `sort` of the table: first the start direction, then the other one, then no sort.
 * Write `disabled` to turn it off. It needs a header cell with a `column`; in development it logs an error without one.
 *
 * @example
 * <th cckTableHeaderCell column="total"><button cckTableSortTrigger>Total</button></th>
 * @cckPart sortTrigger
 * @cckSlot default - The header text. When not set, the button is empty, so name it with `aria-label`.
 */
@Component({
  selector: 'button[cckTableSortTrigger]',
  exportAs: 'cckTableSortTrigger',
  encapsulation: ViewEncapsulation.None,
  imports: [CckAttrs, CckSvgIcon],
  host: {
    '[class]': 'props().class',
    '[attr.type]': 'props().type',
    '[attr.data-sort-direction]': 'props()["data-sort-direction"] ?? null',
    '(click)': 'props().onClick($event)',
  },
  template: `
    <ng-content />
    <span
      [class]="indicator().class"
      [attr.aria-hidden]="indicator()['aria-hidden']"
      [attr.data-sort-direction]="indicator()['data-sort-direction'] ?? null"
      [cckAttrs]="table._theme().sortIndicator"
    >
      <cck-svg-icon [iconName]="indicatorIconName()" />
    </span>
  `,
})
export class CckTableSortTrigger {
  /** The table the trigger sits in. @internal */
  protected readonly table = injectCckTable('button[cckTableSortTrigger]');
  private readonly headerCell = inject(CckTableHeaderCell, { optional: true });

  /** The theme's icon when registered, else the default. */
  protected readonly indicatorIconName = injectPartIconName(tableAnatomy.block, 'sortIndicator');

  /** The props of the trigger. */
  protected readonly props = computed(() =>
    getTableSortTriggerProps(this.table._state(), this.headerCell?.column(), false, (event) => {
      this.table._send(event);
    }),
  );

  /** The props of the sort indicator. */
  protected readonly indicator = computed(() =>
    getTableSortIndicatorProps(this.table._state(), this.headerCell?.column()),
  );

  constructor() {
    bindAttrs(inject<ElementRef<Element>>(ElementRef).nativeElement, () => this.table._theme().sortTrigger);
    afterNextRender(() => {
      if (typeof ngDevMode !== 'undefined' && !ngDevMode) return;
      if (this.headerCell?.column() === undefined) console.error(tableMessages.sortTriggerWithoutColumn);
    });
  }
}
