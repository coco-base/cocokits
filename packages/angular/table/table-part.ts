import { Directive, ElementRef, inject } from '@angular/core';
import { bindAttrs } from '@cocokits/angular-core';
import { getTablePartProps, getTableRowHeaderCellProps, type TableStaticPart } from '@cocokits/machines/table';
import { CckTable } from './table';

/**
 * The part of a table that has a class and nothing else. It applies the class and the theme attributes of its part.
 * The theme attributes come from the nearest table; the container sits outside the table and has none.
 * @internal
 */
@Directive()
export abstract class CckTablePart {
  /** The class of the part. */
  protected readonly props: { readonly class: string };

  constructor(part: Exclude<TableStaticPart, 'root'> | 'rowHeaderCell') {
    this.props = part === 'rowHeaderCell' ? getTableRowHeaderCellProps() : getTablePartProps(part);
    const root = inject(CckTable, { optional: true });
    bindAttrs(inject<ElementRef<Element>>(ElementRef).nativeElement, () => root?._theme()[part] ?? {});
  }
}

/**
 * The optional box around a table. It holds the scroll area, and your theme draws the border on it.
 * It has no role.
 *
 * @remarks It renders as the tag `cck-table-container`.

 * @example
 * <cck-table-container>
 *   <table cckTable aria-label="Orders">…</table>
 * </cck-table-container>
 * @cckPart container
 * @cckSlot default - The table. When not set, the container is empty.
 */
@Directive({
  selector: 'cck-table-container',
  exportAs: 'cckTableContainer',
  host: { '[class]': 'props.class' },
})
export class CckTableContainer extends CckTablePart {
  constructor() {
    super('container');
  }
}

/**
 * The caption of a table. It names the table. Use it to tell that the column headers with buttons sort the table.
 * @example
 * <caption cckTableCaption>Orders. Column headers with buttons sort the table.</caption>
 * @cckPart caption
 * @cckSlot default - The text of the caption. When not set, the caption is empty.
 */
@Directive({
  selector: 'caption[cckTableCaption]',
  exportAs: 'cckTableCaption',
  host: { '[class]': 'props.class' },
})
export class CckTableCaption extends CckTablePart {
  constructor() {
    super('caption');
  }
}

/**
 * The header of a table, on a native `thead`.
 * @example
 * <thead cckTableHeader>…</thead>
 * @cckPart header
 * @cckSlot default - The header rows. When not set, the header is empty.
 */
@Directive({
  selector: 'thead[cckTableHeader]',
  exportAs: 'cckTableHeader',
  host: { '[class]': 'props.class' },
})
export class CckTableHeader extends CckTablePart {
  constructor() {
    super('header');
  }
}

/**
 * A row of the header, on a native `tr`. A table can have several, for headers that group columns with `colspan`.
 * @example
 * <tr cckTableHeaderRow>…</tr>
 * @cckPart headerRow
 * @cckSlot default - The header cells. When not set, the row is empty.
 */
@Directive({
  selector: 'tr[cckTableHeaderRow]',
  exportAs: 'cckTableHeaderRow',
  host: { '[class]': 'props.class' },
})
export class CckTableHeaderRow extends CckTablePart {
  constructor() {
    super('headerRow');
  }
}

/**
 * A body of a table, on a native `tbody`. A table can have several.
 * @example
 * <tbody cckTableBody>…</tbody>
 * @cckPart body
 * @cckSlot default - The rows. When not set, the body is empty.
 */
@Directive({
  selector: 'tbody[cckTableBody]',
  exportAs: 'cckTableBody',
  host: { '[class]': 'props.class' },
})
export class CckTableBody extends CckTablePart {
  constructor() {
    super('body');
  }
}

/**
 * The cell that names its row, on a native `th`. It has `scope="row"`.
 * @example
 * <th cckTableRowHeaderCell>Order 1042</th>
 * @cckPart rowHeaderCell
 * @cckSlot default - The text that names the row. When not set, the cell is empty.
 */
@Directive({
  selector: 'th[cckTableRowHeaderCell]',
  exportAs: 'cckTableRowHeaderCell',
  host: { '[class]': 'props.class', '[attr.scope]': 'scope' },
})
export class CckTableRowHeaderCell extends CckTablePart {
  protected readonly scope = getTableRowHeaderCellProps().scope;

  constructor() {
    super('rowHeaderCell');
  }
}

/**
 * A cell of a row, on a native `td`.
 * @example
 * <td cckTableCell>Paid</td>
 * @cckPart cell
 * @cckSlot default - The content of the cell. When not set, the cell is empty.
 */
@Directive({
  selector: 'td[cckTableCell]',
  exportAs: 'cckTableCell',
  host: { '[class]': 'props.class' },
})
export class CckTableCell extends CckTablePart {
  constructor() {
    super('cell');
  }
}

/**
 * The cell of a detail row, on a native `td`. Set `colspan` to the number of columns.
 * @example
 * <td cckTableDetailCell colspan="3">Shipped on Monday.</td>
 * @cckPart detailCell
 * @cckSlot default - The details. When not set, the cell is empty.
 */
@Directive({
  selector: 'td[cckTableDetailCell]',
  exportAs: 'cckTableDetailCell',
  host: { '[class]': 'props.class' },
})
export class CckTableDetailCell extends CckTablePart {
  constructor() {
    super('detailCell');
  }
}

/**
 * The row you show when there are no rows, on a native `tr`.
 * @example
 * <tr cckTableEmptyRow><td cckTableEmptyCell colspan="3">No orders</td></tr>
 * @cckPart emptyRow
 * @cckSlot default - The empty cell. When not set, the row is empty.
 */
@Directive({
  selector: 'tr[cckTableEmptyRow]',
  exportAs: 'cckTableEmptyRow',
  host: { '[class]': 'props.class' },
})
export class CckTableEmptyRow extends CckTablePart {
  constructor() {
    super('emptyRow');
  }
}

/**
 * The cell of the empty row, on a native `td`. Set `colspan` to the number of columns.
 * @example
 * <td cckTableEmptyCell colspan="3">No orders</td>
 * @cckPart emptyCell
 * @cckSlot default - The message. When not set, the cell is empty.
 */
@Directive({
  selector: 'td[cckTableEmptyCell]',
  exportAs: 'cckTableEmptyCell',
  host: { '[class]': 'props.class' },
})
export class CckTableEmptyCell extends CckTablePart {
  constructor() {
    super('emptyCell');
  }
}

/**
 * The footer of a table, on a native `tfoot`.
 * @example
 * <tfoot cckTableFooter>…</tfoot>
 * @cckPart footer
 * @cckSlot default - The footer rows. When not set, the footer is empty.
 */
@Directive({
  selector: 'tfoot[cckTableFooter]',
  exportAs: 'cckTableFooter',
  host: { '[class]': 'props.class' },
})
export class CckTableFooter extends CckTablePart {
  constructor() {
    super('footer');
  }
}

/**
 * A row of the footer, on a native `tr`.
 * @example
 * <tr cckTableFooterRow>…</tr>
 * @cckPart footerRow
 * @cckSlot default - The footer cells. When not set, the row is empty.
 */
@Directive({
  selector: 'tr[cckTableFooterRow]',
  exportAs: 'cckTableFooterRow',
  host: { '[class]': 'props.class' },
})
export class CckTableFooterRow extends CckTablePart {
  constructor() {
    super('footerRow');
  }
}

/**
 * A cell of the footer, on a native `td`.
 * @example
 * <td cckTableFooterCell>Total</td>
 * @cckPart footerCell
 * @cckSlot default - The content of the cell. When not set, the cell is empty.
 */
@Directive({
  selector: 'td[cckTableFooterCell]',
  exportAs: 'cckTableFooterCell',
  host: { '[class]': 'props.class' },
})
export class CckTableFooterCell extends CckTablePart {
  constructor() {
    super('footerCell');
  }
}
