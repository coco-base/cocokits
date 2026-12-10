'use client';

import { createContext, useContext, type Context } from 'react';
import type { SegmentedFieldHandle } from '../internal/segmented-field';

/** What the Root gives its Segments: the handle of the field. */
export const TimeFieldContext: Context<SegmentedFieldHandle | null> = createContext<SegmentedFieldHandle | null>(null);

/**
 * Reads the Root's context.
 *
 * @param part - The part that asks, for the error message, such as `TimeField.Segment`.
 * @returns The handle of the field.
 * @throws When the part is not inside a `TimeField.Root`.
 */
export function useTimeFieldContext(part: string): SegmentedFieldHandle {
  const context = useContext(TimeFieldContext);
  if (context === null) throw new Error(`CocoKits: <${part}> must be placed within <TimeField.Root>.`);
  return context;
}
