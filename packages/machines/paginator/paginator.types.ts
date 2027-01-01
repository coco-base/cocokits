import type { ReasonChangeEvent } from '@cocokits/shared';

/** Why a Paginator model changed: the user pressed a control or item, or picked a page size. */
export type PaginatorChangeReason = 'user';

/** What a model change callback receives besides the value. */
export type PaginatorChangeDetails = ReasonChangeEvent<PaginatorChangeReason>;

/** One entry of the page list: a page or a place where pages are skipped. */
export type PaginatorPageItem = { readonly type: 'page'; readonly pageIndex: number } | { readonly type: 'ellipsis' };

/** The four controls that move by more than one item. */
export type PaginatorControl = 'first' | 'previous' | 'next' | 'last';

/** What the range text is made from. Numbers are raw; `format` writes one in the app's locale. */
export interface PaginatorRangeDetails {
  /** The 1-based number of the first shown item. */
  readonly start: number;
  /** The 1-based number of the last shown item. */
  readonly end: number;
  /** The count of all items. */
  readonly length: number;
  /** The current page, 0-based. */
  readonly pageIndex: number;
  /** Items per page. */
  readonly pageSize: number;
  /** The count of pages. */
  readonly pageCount: number;
  /** Formats a number for the locale of the app (`formatNumber` of the cdk). */
  readonly format: (value: number) => string;
}

/** What the text of one page item is made from. */
export interface PaginatorPageDetails {
  /** The page, 0-based. */
  readonly pageIndex: number;
  /** The page number, 1-based (`pageIndex + 1`). */
  readonly page: number;
  /** The page is the current one. */
  readonly current: boolean;
  /** Formats a number for the locale of the app. */
  readonly format: (value: number) => string;
}

/** The built-in texts of the Paginator. */
export interface PaginatorLabels {
  /** The name of the `controls` navigation. @defaultValue 'Pagination' */
  readonly controls: string;
  /** The text and the name of the page-size control. @defaultValue 'Items per page' */
  readonly pageSize: string;
  /** The name of the first-page control. @defaultValue 'First page' */
  readonly firstPage: string;
  /** The name of the previous-page control. @defaultValue 'Previous page' */
  readonly previousPage: string;
  /** The name of the next-page control. @defaultValue 'Next page' */
  readonly nextPage: string;
  /** The name of the last-page control. @defaultValue 'Last page' */
  readonly lastPage: string;
  /** The name of a page item. It gets the details of the page and returns the text. @defaultValue 'Page 3' */
  readonly page: (details: PaginatorPageDetails) => string;
  /** The range text. It gets the details of the range and returns the text. @defaultValue '1–10 of 237' */
  readonly range: (details: PaginatorRangeDetails) => string;
}

/** Inputs of `getPaginatorProps`. */
export interface PaginatorState {
  /** The current page, 0-based. */
  readonly pageIndex: number;
  /** The count of pages; see `getPageCount`. */
  readonly pageCount: number;
  /** The paginator is disabled. @defaultValue false */
  readonly disabled?: boolean | undefined;
  /** The merged texts. */
  readonly labels: PaginatorLabels;
  /** Formats a number for the locale of the app. */
  readonly format: (value: number) => string;
}

/** Props shared by every part. */
export interface PaginatorPartProps {
  /** The part's class from the anatomy. */
  readonly class: string;
}

/** Props of the root. */
export interface PaginatorRootProps extends PaginatorPartProps {
  /** Present while the paginator is disabled. */
  readonly 'data-disabled'?: '' | undefined;
}

/** Props of a decorative part. */
export interface PaginatorHiddenProps extends PaginatorPartProps {
  /** Always `'true'`. */
  readonly 'aria-hidden': 'true';
}

/** Props of the range label. */
export interface PaginatorRangeLabelProps extends PaginatorPartProps {
  /** Always `'status'`. */
  readonly role: 'status';
  /** Always `'polite'`. */
  readonly 'aria-live': 'polite';
  /** Always `'true'`: the whole text is read on a change. */
  readonly 'aria-atomic': 'true';
}

/** The names an author may give the `controls` navigation. */
export interface PaginatorControlsNames {
  /** The author's `aria-label`; it replaces `labels.controls`. */
  readonly 'aria-label'?: string | undefined;
  /** The author's `aria-labelledby`; with it no `aria-label` is written. */
  readonly 'aria-labelledby'?: string | undefined;
}

/** Props of the `controls` navigation. */
export interface PaginatorControlsProps extends PaginatorPartProps {
  /** The author's, else `labels.controls`; absent when `aria-labelledby` is given. */
  readonly 'aria-label'?: string | undefined;
  /** The author's. */
  readonly 'aria-labelledby'?: string | undefined;
}

/** Props of a focusable button that may be disabled: the disabled button keeps focus (no native `disabled`). */
export interface PaginatorButtonProps extends PaginatorPartProps {
  /** Always `'button'`. */
  readonly type: 'button';
  /** The name of the button. */
  readonly 'aria-label': string;
  /** `'true'` while disabled. */
  readonly 'aria-disabled'?: 'true' | undefined;
  /** `-1` while disabled. */
  readonly tabIndex?: -1 | undefined;
  /** Present while disabled. */
  readonly 'data-disabled'?: '' | undefined;
}

/** Props of a page item. */
export interface PaginatorItemProps extends PaginatorButtonProps {
  /** `'page'` on the current item. */
  readonly 'aria-current'?: 'page' | undefined;
  /** Present on the current item. */
  readonly 'data-current'?: '' | undefined;
}

/** What `getPaginatorProps` returns. */
export interface PaginatorParts {
  /** The root props. */
  readonly root: PaginatorRootProps;
  /** The props of the page-size label. */
  readonly pageSizeLabel: PaginatorHiddenProps;
  /** The props of the page-size part. */
  readonly pageSize: PaginatorPartProps;
  /** The props of the range label. */
  readonly rangeLabel: PaginatorRangeLabelProps;
  /** The props of the `nav`; give the author's names when there are any. */
  readonly controls: (names?: PaginatorControlsNames) => PaginatorControlsProps;
  /** The props of first, previous, next or last. */
  readonly control: (control: PaginatorControl) => PaginatorButtonProps;
  /** The props of the list. */
  readonly list: PaginatorPartProps;
  /** The props of the item of one page. */
  readonly item: (pageIndex: number) => PaginatorItemProps;
  /** The props of an ellipsis. */
  readonly ellipsis: PaginatorHiddenProps;
}
