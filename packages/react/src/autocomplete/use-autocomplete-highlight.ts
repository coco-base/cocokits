'use client';

import { useCallback, useRef, useState } from 'react';
import {
  transitionAutocomplete,
  type AutocompleteEvent,
  type AutocompleteState,
} from '@cocokits/machines/autocomplete';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';
import type { AutocompleteItemRegistration } from './autocomplete-registry.types';

/** What {@link useAutocompleteHighlight} returns. */
export interface AutocompleteHighlight {
  /** The key of the highlighted option while the list is open. */
  readonly highlighted: string | undefined;
  /** Sets the highlight (`undefined` clears it). */
  readonly set: (key: string | undefined) => void;
  /** Scrolls the highlighted option into view after the next commit. */
  readonly reveal: () => void;
  /** The event that opened the list: the highlight it asks for starts when the options have mounted. */
  readonly begin: (event: AutocompleteEvent) => void;
}

/** What the hook reads. */
export interface AutocompleteHighlightOptions<T> {
  /** Whether the Autocomplete is open. */
  readonly isOpen: boolean;
  /** The registered options. */
  readonly registry: readonly AutocompleteItemRegistration<T>[];
  /** The machine state, without the highlight. */
  readonly state: AutocompleteState<T>;
}

/**
 * The highlighted option. The options mount with the list, so an opening event waits for them: the machine decides
 * the highlight again, on the mounted options, as it would have for an open list. With auto highlight, a list whose
 * options change (a search on a server) highlights the first enabled option again, and a highlighted option that is
 * gone loses the highlight. The highlighted option scrolls into view at the nearest edge after a keyboard move or
 * an open.
 *
 * @param options - Whether it is open, the registry and the state.
 * @returns The highlight and how to move, reveal and start it.
 */
export function useAutocompleteHighlight<T>({
  isOpen,
  registry,
  state,
}: AutocompleteHighlightOptions<T>): AutocompleteHighlight {
  const pending = useRef<AutocompleteEvent | null>(null);
  const [highlighted, setHighlighted] = useState<string | undefined>(undefined);
  const [revealTick, setRevealTick] = useState(0);
  const latest = useRef({ highlighted, registry });
  useIsomorphicLayoutEffect(() => {
    latest.current = { highlighted, registry };
  });
  const { items } = state;

  useIsomorphicLayoutEffect(() => {
    if (!isOpen) {
      pending.current = null;
      setHighlighted(undefined);
      return;
    }
    if (items.length === 0) return;
    const closed = { ...state, open: false, highlighted: undefined };
    const request = pending.current;
    pending.current = null;
    if (request) {
      const next = transitionAutocomplete(closed, request);
      setHighlighted(next?.highlight ?? undefined);
      if (next?.reveal) setRevealTick((tick) => tick + 1);
      return;
    }
    if (highlighted !== undefined && items.some((item) => item.key === highlighted)) return;
    // The highlighted option is gone, or none is highlighted: auto highlight starts again, else the highlight clears.
    const again =
      state.autoHighlight === true
        ? transitionAutocomplete(closed, { type: 'INPUT.CHANGE', value: state.query ?? '', event: new Event('input') })
        : null;
    setHighlighted(again?.highlight ?? undefined);
    // The effect follows the open state and the options; the rest is read from the render that scheduled it.
  }, [isOpen, items]);

  useIsomorphicLayoutEffect(() => {
    if (revealTick === 0) return;
    const { highlighted: key, registry: options } = latest.current;
    options.find((option) => option.key === key)?.element.scrollIntoView({ block: 'nearest' });
  }, [revealTick]);

  const reveal = useCallback(() => {
    setRevealTick((tick) => tick + 1);
  }, []);
  const begin = useCallback((event: AutocompleteEvent) => {
    pending.current = event;
  }, []);
  return { highlighted, set: setHighlighted, reveal, begin };
}
