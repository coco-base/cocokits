'use client';

import { createContext, useContext, type Context } from 'react';
import type { PaginatorControl, PaginatorLabels, PaginatorParts, paginatorAnatomy } from '@cocokits/machines/paginator';
import type { ThemeAttrsByPart } from '@cocokits/shared';
import type { PaginatorPageItem } from './paginator.types';

/** What the Root gives its parts. */
export interface PaginatorContextValue {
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
  /** The theme `data-*` attributes of every part. */
  readonly theme: ThemeAttrsByPart<typeof paginatorAnatomy>;
  /** Goes to the page of a press; does nothing when the control cannot move or the paginator is disabled. */
  readonly press: (target: PaginatorControl | number, event: Event) => void;
  /** Sets the page size from the user; the page follows by `getPageIndexAfterPageSizeChange`. */
  readonly pickPageSize: (pageSize: number, event: Event | null) => void;
}

/** The context of the Root. */
export const PaginatorContext: Context<PaginatorContextValue | null> = createContext<PaginatorContextValue | null>(
  null,
);

/**
 * Reads the Root's context.
 *
 * @param part - The part that asks, for the error message, such as `Paginator.Next`.
 * @returns The context.
 * @throws When the part is not inside a `Paginator.Root`.
 */
export function usePaginatorContext(part: string): PaginatorContextValue {
  const context = useContext(PaginatorContext);
  if (context === null) throw new Error(`CocoKits: <${part}> must be placed within <Paginator.Root>.`);
  return context;
}
