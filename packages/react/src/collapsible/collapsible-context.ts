'use client';

import { createContext, useContext, type Context, type RefObject } from 'react';
import type { CollapsibleEvent, CollapsibleState } from '@cocokits/machines/collapsible';

/** What the Root gives its parts. */
export interface CollapsibleContextValue {
  /** The machine state; each part computes its own props from it. */
  readonly state: CollapsibleState;
  /** Sends a machine event of a trigger. */
  readonly dispatch: (event: CollapsibleEvent) => void;
  /** Whether the content is open. */
  readonly open: boolean;
  /** Whether the collapsible is disabled. */
  readonly disabled: boolean;
  /** Whether the content shows its children: open, or still closing. */
  readonly present: boolean;
  /** The content element, for the exit animation, the size and the focus check. */
  readonly contentRef: RefObject<HTMLElement | null>;
  /** Registers a trigger; returns the function that unregisters it. */
  readonly registerTrigger: (read: () => HTMLElement | null) => () => void;
}

/** The context of the Root. */
export const CollapsibleContext: Context<CollapsibleContextValue | null> =
  createContext<CollapsibleContextValue | null>(null);

/**
 * Reads the Root's context.
 *
 * @param part - The part that asks, for the error message, such as `Collapsible.Trigger`.
 * @returns The context.
 * @throws When the part is not inside a `Collapsible.Root`.
 */
export function useCollapsibleContext(part: string): CollapsibleContextValue {
  const context = useContext(CollapsibleContext);
  if (context === null) throw new Error(`CocoKits: <${part}> must be placed within <Collapsible.Root>.`);
  return context;
}
