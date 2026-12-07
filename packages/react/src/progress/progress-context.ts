'use client';

import { createContext, useContext, type Context } from 'react';
import type { ProgressParts } from '@cocokits/machines/progress';

/** The parts props the Root computes for its parts. */
export type ProgressContextValue = Omit<ProgressParts, 'root' | 'warnings'>;

/** The context of the Root. */
export const ProgressContext: Context<ProgressContextValue | null> = createContext<ProgressContextValue | null>(null);

/**
 * Reads the Root's context.
 *
 * @param part - The part that asks, for the error message, such as `Progress.Track`.
 * @returns The context.
 * @throws When the part is not inside a `Progress.Root`.
 */
export function useProgressContext(part: string): ProgressContextValue {
  const context = useContext(ProgressContext);
  if (context === null) throw new Error(`CocoKits: <${part}> must be placed within <Progress.Root>.`);
  return context;
}
