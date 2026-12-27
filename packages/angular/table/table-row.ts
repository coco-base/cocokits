import {
  Component,
  Directive,
  ElementRef,
  HostAttributeToken,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
} from '@angular/core';
import { bindAttrs, injectPartIconName, itemThemeAttrs } from '@cocokits/angular-core';
import { CckSvgIcon } from '@cocokits/angular/svg-icon';
import {
  getTableDetailRowProps,
  getTableExpandTriggerProps,
  getTableRowProps,
  resolveTableRow,
  tableAnatomy,
  tableMessages,
  type TableRowInput,
} from '@cocokits/machines/table';
import { injectCckTable, optionalBoolean } from './table';

/**
 * A row of a body, on a native `tr`. It shows the facts of the row as `data-*` attributes.
 *
 * Give it a `value` to let an expand trigger in the row show the detail row with the same `value`. The table never changes `selected`; you set it, usually from a checkbox in the row.
 *
 * A static `aria-description` on the row wins over the description of `rowConfig`. A bound one does not: return it from `rowConfig`.
 *
 * @example
 * <tr cckTableRow value="1042" [selected]="isSelected">
 *   <th cckTableRowHeaderCell>Order 1042</th>
 *   <td cckTableCell><button cckTableExpandTrigger></button></td>
 * </tr>
 * @cckPart row
 * @cckSlot default - The cells of the row. When not set, the row is empty.
 */
@Directive({
  selector: 'tr[cckTableRow]',
  exportAs: 'cckTableRow',
  host: {
    '[class]': 'props().class',
    '[attr.data-selected]': 'props()["data-selected"] ?? null',
    '[attr.data-expanded]': 'props()["data-expanded"] ?? null',
    '[attr.data-disabled]': 'props()["data-disabled"] ?? null',
    '[attr.data-parity]': 'props()["data-parity"] ?? null',
    '[attr.aria-description]': 'ownDescription ?? props()["aria-description"] ?? null',
    '[attr.value]': 'null',
    '[attr.selected]': 'null',
    '[attr.disabled]': 'null',
    '[attr.index]': 'null',
  },
})
export class CckTableRow {
  /**
   * The key of the row. The expanded values of the table list it, and `rowConfig` receives it. When not set, the row cannot expand.
   * @remarks Write it for a row that can expand.
   * @cckSemantic table.row.value
   */
  readonly value = input<string | undefined>(undefined);

  /**
   * Whether the row is selected. The row gets `data-selected`. The table never changes it.
   * @defaultValue false
   * @cckSemantic table.row.selected
   */
  readonly selected = input(false, { transform: booleanAttribute });

  /**
   * Whether the row is disabled. A disabled row has `data-disabled`, and its expand trigger is disabled. When not set, `rowConfig` decides.
   * @remarks Controls you put in the cells stay yours to disable.
   * @cckSemantic table.row.disabled
   */
  readonly disabled = input<boolean | undefined, boolean | string | undefined>(undefined, {
    transform: optionalBoolean,
  });

  /**
   * The position of the row in the rendered page, from your loop. The row gets `data-parity` (`even` or `odd`), which a striped theme paints.
   * @remarks It is never an attribute. When not set, the row has no `data-parity`.
   * @cckSemantic table.row.index
   */
  readonly index = input<number | undefined>(undefined);

  /** The table the row sits in. @internal */
  readonly _table = injectCckTable('tr[cckTableRow]');

  /** What the author set on the row. @internal */
  readonly _input = computed<TableRowInput>(() => ({
    value: this.value(),
    selected: this.selected(),
    disabled: this.disabled(),
    index: this.index(),
  }));

  /** The `aria-description` written on the row. It wins over the one of `rowConfig`. */
  protected readonly ownDescription = inject(new HostAttributeToken('aria-description'), { optional: true });

  /** The props of the row. */
  protected readonly props = computed(() => getTableRowProps(this._table._state(), this._input()));

  /** The facts of the row, combined with `rowConfig`. @internal */
  readonly _resolved = computed(() => resolveTableRow(this._table._state(), this._input()));

  constructor() {
    const item = itemThemeAttrs(tableAnatomy);
    bindAttrs(inject<ElementRef<Element>>(ElementRef).nativeElement, () =>
      item('row', { color: this._resolved().tone }),
    );
  }
}

/**
 * The button in a row that shows or hides the detail row with the same `value`. It sets `aria-expanded` and `aria-controls`.
 *
 * Without content it shows an icon that your theme names. Its name is `labels.expandTrigger` unless you set `aria-label` or `aria-labelledby`.
 * A disabled row disables it, and `disabled` turns off this button only. It needs a row with a `value`; in development it logs an error without one.
 *
 * @example
 * <button cckTableExpandTrigger aria-label="Show order 1042"></button>
 * @cckPart expandTrigger
 * @cckSlot default - The content of the button. When not set, the button shows the icon.
 */
@Component({
  selector: 'button[cckTableExpandTrigger]',
  exportAs: 'cckTableExpandTrigger',
  encapsulation: ViewEncapsulation.None,
  imports: [CckSvgIcon],
  host: {
    '[class]': 'props().class',
    '[attr.type]': 'props().type',
    '[attr.aria-expanded]': 'props()["aria-expanded"]',
    '[attr.aria-controls]': 'props()["aria-controls"] ?? null',
    '[attr.aria-label]': 'props()["aria-label"] ?? null',
    '[attr.aria-labelledby]': 'ariaLabelledBy() ?? null',
    '[attr.disabled]': 'props().disabled ? "" : null',
    '[attr.data-expanded]': 'props()["data-expanded"] ?? null',
    '[attr.data-disabled]': 'props()["data-disabled"] ?? null',
    '(click)': 'props().onClick($event)',
  },
  template: `
    <ng-content>
      <cck-svg-icon [iconName]="iconName()" />
    </ng-content>
  `,
})
export class CckTableExpandTrigger {
  /**
   * The accessible name of the button, as `aria-label`. When not set, the `labels.expandTrigger` of the table names it.
   * @example
   * <button cckTableExpandTrigger [aria-label]="'Show order ' + order.id"></button>
   * @cckSemantic none
   * @cckParity The native attribute.
   */
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });

  /**
   * The ids of the elements that name the button, as `aria-labelledby`. It replaces the default name. When not set,
   * `aria-label` or the `labels.expandTrigger` of the table names it.
   * @cckSemantic none
   * @cckParity The native attribute.
   */
  readonly ariaLabelledBy = input<string | undefined>(undefined, { alias: 'aria-labelledby' });

  /**
   * Whether this button is disabled. Its row stays enabled. The button of a disabled row is always disabled.
   * @defaultValue false
   * @cckSemantic none
   * @cckParity The native attribute.
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  private readonly table = injectCckTable('button[cckTableExpandTrigger]');
  private readonly row = inject(CckTableRow, { optional: true });

  /** The theme's icon when registered, else the default. */
  protected readonly iconName = injectPartIconName(tableAnatomy.block, 'expandTrigger');

  /** The props of the trigger. */
  protected readonly props = computed(() =>
    getTableExpandTriggerProps(
      this.table._state(),
      this.row?._input() ?? {},
      { label: this.ariaLabel(), labelledby: this.ariaLabelledBy(), disabled: this.disabled() },
      (event) => {
        this.table._send(event);
      },
    ),
  );

  constructor() {
    bindAttrs(inject<ElementRef<Element>>(ElementRef).nativeElement, () => this.table._theme().expandTrigger);
    afterNextRender(() => {
      if (typeof ngDevMode !== 'undefined' && !ngDevMode) return;
      if (this.row?.value() === undefined) console.error(tableMessages.expandTriggerWithoutValue);
    });
  }
}

/**
 * The detail row of a row, on a native `tr`. It stays in the page while hidden, with its content.
 *
 * It has the `hidden` attribute until the row with the same `value` is expanded. Its `id` is the `aria-controls` of the expand trigger.
 *
 * @example
 * <tr cckTableDetailRow value="1042"><td cckTableDetailCell colspan="3">Shipped on Monday.</td></tr>
 * @cckPart detailRow
 * @cckSlot default - The detail cell. When not set, the row is empty.
 */
@Directive({
  selector: 'tr[cckTableDetailRow]',
  exportAs: 'cckTableDetailRow',
  host: {
    '[class]': 'props().class',
    '[attr.id]': 'props().id',
    '[hidden]': 'props().hidden === true',
    '[attr.value]': 'null',
  },
})
export class CckTableDetailRow {
  /**
   * The `value` of the row this detail row belongs to.
   * @cckSemantic table.detailRow.value
   */
  readonly value = input.required<string>();

  private readonly table = injectCckTable('tr[cckTableDetailRow]');

  /** The props of the detail row. */
  protected readonly props = computed(() => getTableDetailRowProps(this.table._state(), this.value()));

  constructor() {
    bindAttrs(inject<ElementRef<Element>>(ElementRef).nativeElement, () => this.table._theme().detailRow);
  }
}
