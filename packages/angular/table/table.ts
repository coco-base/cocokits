import { Directive, ElementRef, booleanAttribute, computed, inject, input, model } from '@angular/core';
import {
  IdGenerator,
  checkNameWhenAttached,
  injectComponentConfig,
  themeAttrs,
  type ThemeAttrsSignal,
} from '@cocokits/angular-core';
import {
  defaultTableLabels,
  getTablePartProps,
  tableAnatomy,
  tableMessages,
  transitionTable,
  type TableEvent,
  type TableExpandMode,
  type TableLabels,
  type TableRowConfig,
  type TableRowState,
  type TableSort,
  type TableSortDirection,
  type TableState,
} from '@cocokits/machines/table';
import { CCK_TABLE_CONFIG, type CckTableConfig } from './table-config';

/** The built-in defaults of the config, the lowest level. */
const TABLE_DEFAULTS: CckTableConfig = {
  sortStart: 'ascending',
  sortDisableClear: false,
  labels: defaultTableLabels,
};

/**
 * Turns a boolean attribute into a boolean and keeps `undefined`, so that a lower level can decide.
 * @internal
 */
export const optionalBoolean = (value: boolean | string | undefined): boolean | undefined =>
  value === undefined ? undefined : booleanAttribute(value);

/**
 * A native table that holds the sort of one column and the rows that are expanded. You write the rows and cells with the other parts.
 *
 * The table never sorts, filters or pages your data. A click on a sort trigger changes `sort`, and you sort your rows. The helper `sortRows` can do it, or give `CckTableDataSource` the data and bind its `sort`.
 *
 * Use `[(sort)]` and `[(expandedKeys)]` to read and write the state. Name the table with a `caption`, `aria-label` or `aria-labelledby`. In development a table without a name logs a warning.
 *
 * @example
 * <cck-table-container>
 *   <table cckTable [(sort)]="sort">
 *     <caption cckTableCaption>Orders. Column headers with buttons sort the table.</caption>
 *     <thead cckTableHeader>
 *       <tr cckTableHeaderRow>
 *         <th cckTableHeaderCell column="order"><button cckTableSortTrigger>Order</button></th>
 *         <th cckTableHeaderCell>Status</th>
 *       </tr>
 *     </thead>
 *     <tbody cckTableBody>
 *       @for (order of orders(); track order.id) {
 *         <tr cckTableRow [value]="order.id" [selected]="order.selected">
 *           <th cckTableRowHeaderCell>{{ order.id }}</th>
 *           <td cckTableCell>{{ order.status }} <button cckTableExpandTrigger></button></td>
 *         </tr>
 *         <tr cckTableDetailRow [value]="order.id"><td cckTableDetailCell colspan="2">{{ order.note }}</td></tr>
 *       } @empty {
 *         <tr cckTableEmptyRow><td cckTableEmptyCell colspan="2">No orders</td></tr>
 *       }
 *     </tbody>
 *     <tfoot cckTableFooter><tr cckTableFooterRow><td cckTableFooterCell colspan="2">Total</td></tr></tfoot>
 *   </table>
 * </cck-table-container>
 * @cckPart root
 * @cckSlot default - The `caption`, `thead`, `tbody` and `tfoot` parts. When not set, the table is empty.
 */
@Directive({
  selector: 'table[cckTable]',
  exportAs: 'cckTable',
  host: {
    '[class]': 'rootProps.class',
    '[attr.sort]': 'null',
    '[attr.sortstart]': 'null',
    '[attr.sortdisableclear]': 'null',
    '[attr.expandedkeys]': 'null',
    '[attr.expandmode]': 'null',
    '[attr.rowconfig]': 'null',
    '[attr.labels]': 'null',
  },
})
export class CckTable {
  /**
   * The sort of the table: the sorted column and its direction. Use `[(sort)]` to read and change it.
   * @remarks A click on a sort trigger changes it and emits `sortChange`. A change from the parent emits nothing. `null` means that no column is sorted.
   * @defaultValue null
   * @cckSemantic table.sort
   */
  readonly sort = model<TableSort | null>(null);

  /**
   * The direction a column starts with when you sort it. The next click sorts the other way.
   * @defaultValue 'ascending'
   * @cckSemantic table.sortStart
   */
  readonly sortStart = input<TableSortDirection | undefined>(undefined);

  /**
   * Whether the third click on a column keeps it sorted, in its start direction, instead of clearing the sort.
   * @defaultValue false
   * @cckSemantic table.sortDisableClear
   */
  readonly sortDisableClear = input<boolean | undefined, boolean | string | undefined>(undefined, {
    transform: optionalBoolean,
  });

  /**
   * The `value` of every expanded row. Use `[(expandedKeys)]` to read and change it.
   * @remarks A click on an expand trigger changes it and emits `expandedKeysChange`. A change from the parent emits nothing.
   * @defaultValue []
   * @cckSemantic table.expandedKeys
   */
  readonly expandedKeys = model<readonly string[]>([]);

  /**
   * Whether opening a row closes the others. With `'single'` one row is open at a time.
   * @remarks A list you set with `expandedKeys` is shown as given.
   * @defaultValue 'multiple'
   * @cckSemantic table.expandMode
   */
  readonly expandMode = input<TableExpandMode>('multiple');

  /**
   * A function that gives each row a tone, a disabled state and a description. It receives the `value`, `selected` and `expanded` facts of the row. When not set, the config decides, else no row gets a tone, a disabled state or a description.
   * @remarks The tone is the value of the `color` option of your theme. The description becomes `aria-description` of the row. A `disabled` on the row wins over it.
   * @cckSemantic table.rowConfig
   */
  readonly rowConfig = input<((row: TableRowState) => TableRowConfig) | undefined>(undefined);

  /**
   * The texts the table writes itself. A text you leave out keeps its default from the config. When not set, the table uses the config or the English default.
   * @cckSemantic table.labels
   */
  readonly labels = input<Partial<TableLabels> | undefined>(undefined);

  /** The theme attributes of every part; the root's are applied to the host. @internal */
  readonly _theme: ThemeAttrsSignal<typeof tableAnatomy> = themeAttrs(tableAnatomy);

  /** The generated id of the table; the ids of the detail rows derive from it. @internal */
  readonly _id = inject(IdGenerator).getId(tableAnatomy.classes.root);

  /** The config of this table: the inputs, the provider, the app-wide `table` key, the built-in defaults. */
  private readonly config = injectComponentConfig('table', CCK_TABLE_CONFIG, TABLE_DEFAULTS, () => ({
    sortStart: this.sortStart(),
    sortDisableClear: this.sortDisableClear(),
    labels: this.labels(),
    rowConfig: this.rowConfig(),
  }));

  /** The machine state of the table. @internal */
  readonly _state = computed<TableState>(() => {
    const config = this.config();
    return {
      id: this._id,
      sort: this.sort(),
      expandedKeys: this.expandedKeys(),
      expandMode: this.expandMode(),
      sortStart: config.sortStart,
      sortDisableClear: config.sortDisableClear,
      labels: config.labels,
      rowConfig: config.rowConfig,
    };
  });

  /** The class of the root. */
  protected readonly rootProps = getTablePartProps('root');

  constructor() {
    const element = inject<ElementRef<HTMLTableElement>>(ElementRef).nativeElement;
    checkNameWhenAttached(
      () => element,
      (table) => {
        const named =
          Array.from(table.children).some((child) => child.localName === 'caption') ||
          table.hasAttribute('aria-label') ||
          table.hasAttribute('aria-labelledby');
        if (!named) console.warn(tableMessages.tableWithoutName);
      },
    );
  }

  /**
   * Runs an event through the machine and writes the result: the new sort or the new expanded values.
   *
   * @param event - The event a trigger sent.
   * @internal
   */
  _send(event: TableEvent): void {
    const result = transitionTable(this._state(), event);
    if (result.sort !== undefined) this.sort.set(result.sort);
    if (result.expandedKeys !== undefined) this.expandedKeys.set([...result.expandedKeys]);
  }
}

/**
 * Finds the table a part sits in.
 *
 * @param part - The calling part, for the error message.
 * @returns The table.
 * @internal
 */
export function injectCckTable(part: string): CckTable {
  const root = inject(CckTable, { optional: true });
  if (!root) throw new Error(`CocoKits: ${part} must be placed inside a <table cckTable>.`);
  return root;
}
