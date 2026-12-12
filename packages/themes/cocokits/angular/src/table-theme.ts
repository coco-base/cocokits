import { Directive, booleanAttribute, forwardRef, input } from '@angular/core';
import { provideThemeOptions } from '@cocokits/angular-core';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type TableOptions = CocokitsThemeConfig['components']['table'];

/** The `size` values of the cocokits theme. */
export type CckTableSize = TableOptions['size']['values'][number];
/** The `gridLines` values of the cocokits theme. */
export type CckTableGridLines = TableOptions['gridLines']['values'][number];
/** The `color` values of the cocokits theme. */
export type CckTableRowColor = TableOptions['color']['values'][number];

/** Reads the attribute form: `hoverEffect` alone and `hoverEffect=""` mean true; `null` and `undefined` pass through. */
const toFlag = (value: boolean | string | null | undefined): boolean | null | undefined =>
  value == null ? value : booleanAttribute(value);

/**
 * The cocokits theme options of the Table. It sits on the same element as the base table (`table[cckTable]`) and
 * provides the values to it; the base renders the `data-*` attributes on the root, and the theme styles the whole
 * table from them. Each option resolves in order: the input, then the `provideCckTheme` override, then the config
 * default; `null` removes the attribute. The theme needs `provideCckTheme`; without it no theme attribute renders.
 *
 * @example
 * <table cckTable size="sm" gridLines="full" hoverEffect striped stickyHeader aria-label="Orders"></table>
 * @cckPart root
 */
@Directive({
  selector: 'table[cckTable]',
  host: {
    '[attr.size]': 'null',
    '[attr.gridlines]': 'null',
    '[attr.hovereffect]': 'null',
    '[attr.striped]': 'null',
    '[attr.stickyheader]': 'null',
    '[attr.stickyfooter]': 'null',
    '[attr.stickyfirstcolumn]': 'null',
    '[attr.stickylastcolumn]': 'null',
  },
  providers: [
    provideThemeOptions(
      'table',
      forwardRef(() => CckTableTheme),
      (theme: CckTableTheme) => ({
        size: theme.size,
        gridLines: theme.gridLines,
        hoverEffect: theme.hoverEffect,
        striped: theme.striped,
        stickyHeader: theme.stickyHeader,
        stickyFooter: theme.stickyFooter,
        stickyFirstColumn: theme.stickyFirstColumn,
        stickyLastColumn: theme.stickyLastColumn,
      }),
    ),
  ],
})
export class CckTableTheme {
  /**
   * Minimum row height and cell padding; the text stays the same.
   */
  readonly size = input<CckTableSize | null>();
  /**
   * Dividers: between rows, between rows and columns, or none.
   */
  readonly gridLines = input<CckTableGridLines | null>();
  /**
   * Highlights the body row under the pointer.
   */
  readonly hoverEffect = input<boolean | null | undefined, boolean | string | null | undefined>(undefined, {
    transform: toFlag,
  });
  /**
   * Gives every second body row a tint. The rows need an `index` for it.
   */
  readonly striped = input<boolean | null | undefined, boolean | string | null | undefined>(undefined, {
    transform: toFlag,
  });
  /**
   * Keeps the header cells at the top of the scroll box. Needs a container with a fixed height that scrolls.
   */
  readonly stickyHeader = input<boolean | null | undefined, boolean | string | null | undefined>(undefined, {
    transform: toFlag,
  });
  /**
   * Keeps the footer cells at the bottom of the scroll box. Needs a container with a fixed height that scrolls.
   */
  readonly stickyFooter = input<boolean | null | undefined, boolean | string | null | undefined>(undefined, {
    transform: toFlag,
  });
  /**
   * Keeps the first cell of every row at the start of the scroll box. Needs a container that scrolls sideways.
   */
  readonly stickyFirstColumn = input<boolean | null | undefined, boolean | string | null | undefined>(undefined, {
    transform: toFlag,
  });
  /**
   * Keeps the last cell of every row at the end of the scroll box. Needs a container that scrolls sideways.
   */
  readonly stickyLastColumn = input<boolean | null | undefined, boolean | string | null | undefined>(undefined, {
    transform: toFlag,
  });
}

/**
 * The cocokits theme option of the Table row. It sits on the same element as the base row (`tr[cckTableRow]`) and
 * provides the value to it; the base renders the `data-color` attribute. The tone of `rowConfig` wins over this
 * input, then come the `provideCckTheme` override and the config default (no color); `null` removes the attribute.
 * The theme needs `provideCckTheme`; without it no theme attribute renders.
 *
 * @example
 * <tr cckTableRow value="a" color="danger"><td cckTableCell>Offline</td></tr>
 * @cckPart row
 */
@Directive({
  selector: 'tr[cckTableRow]',
  host: {
    '[attr.color]': 'null',
  },
  providers: [
    provideThemeOptions(
      'table',
      forwardRef(() => CckTableRowTheme),
      (theme: CckTableRowTheme) => ({ color: theme.color }),
    ),
  ],
})
export class CckTableRowTheme {
  /**
   * Status tint of a row. Show the status as text in a cell too: color is never the only sign.
   */
  readonly color = input<CckTableRowColor | null>();
}
