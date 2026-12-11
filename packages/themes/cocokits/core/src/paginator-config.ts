import { rootSize } from './option-helpers';
import type { RootOption } from './option-types';
import { paginatorSizeDefaultMode, paginatorSizeModes } from './generated/token-modes';
import type { ThemeIconName } from './theme-icons';

/** The options of the Paginator. Not an interface: an interface has no index signature, which `ThemeConfig` needs. */
export type PaginatorOptions = Readonly<{
  size: RootOption<typeof paginatorSizeModes>;
  icons: {
    readonly first: ThemeIconName;
    readonly previous: ThemeIconName;
    readonly next: ThemeIconName;
    readonly last: ThemeIconName;
  };
}>;

/** The options of the Paginator. The Select inside takes the same `size` (the theme layers pass it on). */
export const paginatorOptions: PaginatorOptions = {
  size: rootSize(
    paginatorSizeModes,
    paginatorSizeDefaultMode,
    'Size of the controls and the items, and of the page-size Select.',
  ),
  icons: { first: 'chevrons-left', previous: 'chevron-left', next: 'chevron-right', last: 'chevrons-right' },
};
