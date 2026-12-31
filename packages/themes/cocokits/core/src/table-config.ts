import { BOOLEAN_VALUES, type OptionalOption, type RootOption } from './option-types';
import { rootSize } from './option-helpers';
import { tableSizeDefaultMode, tableSizeModes } from './generated/token-modes';
import type { ThemeIconName } from './theme-icons';

/** Which dividers the Table draws: between rows, between rows and columns, or none. No token collection holds it. */
const TABLE_GRID_LINES = ['rows', 'full', 'none'] as const;
/** The status tints of a row: the `container` color of a family under its `on-container` text. */
const TABLE_ROW_COLORS = ['success', 'warning', 'danger'] as const;

/**
 * The options of the Table. The `color` is on the row and renders nothing until it is given; `rowConfig().tone` is
 * its other source. Not an interface: an interface has no index signature, which `ThemeConfig` needs.
 */
export type TableOptions = Readonly<{
  size: RootOption<typeof tableSizeModes>;
  /**
   * @cckValue rows - Lines between the rows.
   * @cckValue full - Lines between the rows and between the columns.
   * @cckValue none - No lines.
   */
  gridLines: RootOption<typeof TABLE_GRID_LINES>;
  hoverEffect: RootOption<typeof BOOLEAN_VALUES>;
  striped: RootOption<typeof BOOLEAN_VALUES>;
  stickyHeader: RootOption<typeof BOOLEAN_VALUES>;
  stickyFooter: RootOption<typeof BOOLEAN_VALUES>;
  stickyFirstColumn: RootOption<typeof BOOLEAN_VALUES>;
  stickyLastColumn: RootOption<typeof BOOLEAN_VALUES>;
  /**
   * @cckValue success - A light fill in the success color.
   * @cckValue warning - A light fill in the warning color.
   * @cckValue danger - A light fill in the danger color.
   */
  color: OptionalOption<typeof TABLE_ROW_COLORS, readonly ['row']>;
  icons: { readonly sortIndicator: ThemeIconName; readonly expandTrigger: ThemeIconName };
}>;

/** A boolean option on the root that is off until the author sets it. */
const rootFlag = (attrName: string, description: string): RootOption<typeof BOOLEAN_VALUES> => ({
  attrName,
  values: BOOLEAN_VALUES,
  default: false,
  partNames: ['root'],
  description,
});

/** The options of the Table. */
export const tableOptions: TableOptions = {
  size: rootSize(tableSizeModes, tableSizeDefaultMode, 'Minimum row height and cell padding; the text stays the same.'),
  gridLines: {
    attrName: 'grid-lines',
    values: TABLE_GRID_LINES,
    default: 'rows',
    partNames: ['root'],
    description: 'Dividers: between rows, between rows and columns, or none.',
  },
  hoverEffect: rootFlag('hover-effect', 'Highlights the body row under the pointer.'),
  striped: rootFlag(
    'striped',
    'Fills every second body row, counted by the `index` of each row; a row without an `index` is not filled.',
  ),
  stickyHeader: rootFlag(
    'sticky-header',
    'Keeps the header cells at the top of the scroll box. Needs a container with a fixed height that scrolls.',
  ),
  stickyFooter: rootFlag(
    'sticky-footer',
    'Keeps the footer cells at the bottom of the scroll box. Needs a container with a fixed height that scrolls.',
  ),
  stickyFirstColumn: rootFlag(
    'sticky-first-column',
    'Keeps the first cell of every row at the start of the scroll box. Needs a container that scrolls sideways.',
  ),
  stickyLastColumn: rootFlag(
    'sticky-last-column',
    'Keeps the last cell of every row at the end of the scroll box. Needs a container that scrolls sideways.',
  ),
  color: {
    attrName: 'color',
    values: TABLE_ROW_COLORS,
    default: null,
    partNames: ['row'],
    description: 'Status tint of a row. Show the status as text in a cell too: color is never the only sign.',
  },
  icons: { sortIndicator: 'chevron-down', expandTrigger: 'chevron-down' },
};
