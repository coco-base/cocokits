import { inject, type ComputedRef, type InjectionKey } from 'vue';
import type {
  PaginatorControl,
  PaginatorLabels,
  PaginatorPageItem,
  PaginatorParts,
} from '@cocokits/machines/paginator';

/** What the Root works out from its props and models; the parts read it. */
export interface PaginatorView {
  /** The current page, 0-based. */
  readonly pageIndex: number;
  /** Items per page. */
  readonly pageSize: number;
  /** The count of pages. */
  readonly pageCount: number;
  /** The count of all items. */
  readonly length: number;
  /** The sizes the Select offers; fewer than two means plain text. */
  readonly pageSizeOptions: readonly number[];
  /** The items of the list for the current page. */
  readonly items: readonly PaginatorPageItem[];
  /** Whether the paginator is disabled. */
  readonly disabled: boolean;
  /** The merged texts. */
  readonly labels: PaginatorLabels;
  /** Writes a number in the locale of the app. */
  readonly format: (value: number) => string;
  /** The props of every part from the machine. */
  readonly parts: PaginatorParts;
}

/** What the Root gives its parts. */
export interface PaginatorContextValue {
  /** The state of the paginator. */
  readonly view: ComputedRef<PaginatorView>;
  /** Goes to the page of a press; does nothing when the control cannot move or the paginator is disabled. */
  readonly press: (target: PaginatorControl | number) => void;
  /** Sets the page size from the user; the page follows by `getPageIndexAfterPageSizeChange`. */
  readonly pickPageSize: (pageSize: number) => void;
}

/** The context of the nearest PaginatorRoot. @internal */
export const PAGINATOR_KEY: InjectionKey<PaginatorContextValue> = Symbol('cck-paginator');

/**
 * The context of the nearest PaginatorRoot.
 *
 * @internal
 * @param part - The name of the calling part, for the error.
 * @returns The context.
 * @throws When the part is used outside a PaginatorRoot.
 */
export function usePaginatorContext(part: string): PaginatorContextValue {
  const context = inject(PAGINATOR_KEY, undefined);
  if (!context) throw new Error(`CocoKits: <${part}> must be used inside <PaginatorRoot>.`);
  return context;
}
