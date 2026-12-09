import { inject, type ComputedRef, type InjectionKey, type ShallowRef } from 'vue';
import type { Presence } from '@cocokits/cdk/presence';
import type { CollapsibleEvent, CollapsibleParts, CollapsibleState } from '@cocokits/machines/collapsible';

/** What a CollapsibleRoot gives its parts. */
export interface CollapsibleContextValue {
  /** Whether the content is open. */
  readonly open: ComputedRef<boolean>;
  /** Whether the content is still shown: open, or closing while its exit animation runs. */
  readonly shown: ComputedRef<boolean>;
  /** The machine state; a part computes its own props from it. */
  readonly state: ComputedRef<CollapsibleState>;
  /** The props of the four parts, computed from the state. */
  readonly parts: ComputedRef<CollapsibleParts>;
  /** Sends a machine event of a trigger. */
  readonly dispatch: (event: CollapsibleEvent) => void;
  /** The content element, set by the content. */
  readonly content: ShallowRef<HTMLElement | null>;
  /** The presence of the content: the content drives it, the root reads `shown` from it. */
  readonly presence: Presence;
  /** Registers a trigger; returns the function that unregisters it. */
  readonly registerTrigger: (element: () => HTMLElement | null) => () => void;
}

/** Injection key of the collapsible context. Not exported from any entry point. */
export const COLLAPSIBLE_KEY: InjectionKey<CollapsibleContextValue> = Symbol('cck-collapsible');

/**
 * The context of the nearest CollapsibleRoot.
 *
 * @param part - The name of the calling part, for the error.
 * @returns The context.
 * @throws When the part is used outside a CollapsibleRoot.
 */
export function useCollapsibleContext(part: string): CollapsibleContextValue {
  const context = inject(COLLAPSIBLE_KEY, undefined);
  if (!context) throw new Error(`CocoKits: <${part}> must be used inside <CollapsibleRoot>.`);
  return context;
}
