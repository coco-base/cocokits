import { inject, type ComputedRef, type InjectionKey } from 'vue';
import type { ProgressParts } from '@cocokits/machines/progress';

/** What a ProgressRoot gives its parts: the machine's props of every part, computed from the root's props. */
export type ProgressContextValue = ComputedRef<ProgressParts>;

/** Injection key of the progress context. Not exported from any entry point. */
export const PROGRESS_KEY: InjectionKey<ProgressContextValue> = Symbol('cck-progress');

/**
 * The context of the nearest ProgressRoot.
 *
 * @param part - The name of the calling part, for the error.
 * @returns The computed parts.
 * @throws When the part is used outside a ProgressRoot.
 */
export function useProgressContext(part: string): ProgressContextValue {
  const context = inject(PROGRESS_KEY, undefined);
  if (!context) throw new Error(`CocoKits: <${part}> must be used inside <ProgressRoot>.`);
  return context;
}
