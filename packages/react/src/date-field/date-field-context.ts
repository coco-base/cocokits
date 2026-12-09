'use client';

import { createContext, useContext, type Context } from 'react';
import type { SegmentedFieldHandle } from '../internal/segmented-field';

/** What the Root gives its Segments: the handle of the field. */
export const DateFieldContext: Context<SegmentedFieldHandle | null> = createContext<SegmentedFieldHandle | null>(null);

/**
 * Reads the Root's context.
 *
 * @param part - The part that asks, for the error message, such as `DateField.Segment`.
 * @returns The handle of the field.
 * @throws When the part is not inside a `DateField.Root`.
 */
export function useDateFieldContext(part: string): SegmentedFieldHandle {
  const context = useContext(DateFieldContext);
  if (context === null) throw new Error(`CocoKits: <${part}> must be placed within <DateField.Root>.`);
  return context;
}
