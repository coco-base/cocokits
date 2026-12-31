'use client';

import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import type { AutocompleteState } from '@cocokits/machines/autocomplete';
import {
  HOSTED_BINDING_WARNING,
  hostedChoice,
  type AutocompleteHost,
  type AutocompleteHostSlot,
} from '../internal/autocomplete-host';
import { isDevelopment } from '../internal/dev';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';
import type { AutocompleteModel } from './use-autocomplete-model';

/** What {@link useAutocompleteHost} returns. */
export interface AutocompleteHostLink {
  /** The Chip list around the input, once its layout effect has run; `null` for a standalone Autocomplete. */
  readonly host: AutocompleteHost | null;
  /** What the Root gives the host. */
  readonly slot: AutocompleteHostSlot;
  /** Whether a host is attached, readable from effects and timers that run later. */
  readonly hostedRef: RefObject<boolean>;
  /** Whether the list is open with a highlighted option; the Root keeps it up to date. */
  readonly highlightRef: RefObject<boolean>;
}

/**
 * The link between a Root and the Chip list that hosts its input. In development it also warns once when a hosted Root
 * is given a value or a text, because the list owns both.
 *
 * @param props - The Root props, of which it reads `value` and `inputValue`.
 * @returns The host, the slot for the host, and two refs.
 */
export function useAutocompleteHost(props: {
  readonly value?: unknown;
  readonly inputValue?: string | undefined;
}): AutocompleteHostLink {
  const bound = props.value !== undefined || props.inputValue !== undefined;
  const [host, setHost] = useState<AutocompleteHost | null>(null);
  const hostedRef = useRef(false);
  const highlightRef = useRef(false);
  useIsomorphicLayoutEffect(() => {
    hostedRef.current = host !== null;
  }, [host]);
  const slot = useMemo<AutocompleteHostSlot>(() => ({ set: setHost, hasHighlight: () => highlightRef.current }), []);
  const warned = useRef(false);
  useEffect(() => {
    if (!host || !bound || warned.current || !isDevelopment()) return;
    warned.current = true;
    console.warn(HOSTED_BINDING_WARNING);
  });
  return { host, slot, hostedRef, highlightRef };
}

/** What a host takes over from the Root: the value, the text, the text on close, the equality, `name`, `required`. */
export function hostedState<T>(host: AutocompleteHost | null): Partial<AutocompleteState<T>> {
  if (!host) return {};
  return {
    value: host.texts as T,
    inputValue: host.text,
    multiple: true,
    keepTextOnClose: true,
    isItemEqual: Object.is,
    name: undefined,
    required: undefined,
  };
}

/** The native facts of the host's text box, which the Root treats as its own. */
export function hostedFacts(host: AutocompleteHost | null): { readonly disabled: boolean; readonly readOnly: boolean } {
  return { disabled: host?.input.disabled === true, readOnly: host?.input.readOnly === true };
}

/**
 * The query the list filters by. A closed list keeps its last one, so its options stay as they are until it is gone. A hosted text is the list's: after a typed delimiter or a choice the filter follows
 * it.
 *
 * @param open - Whether the list is open.
 * @param query - The text typed since the list opened, or the query a close kept.
 * @param host - The host, if there is one.
 * @returns The query.
 */
export function hostedQuery(open: boolean, query: string, host: AutocompleteHost | null): string {
  return open && host && query !== '' ? host.text : query;
}

/**
 * The model the transition is applied to. A hosted Root owns neither value nor text: a choice goes to the host, which
 * changes both.
 *
 * @param model - The Root's model.
 * @param host - The host, if there is one.
 * @param texts - The texts of the entries before the event.
 * @returns The model itself without a host.
 */
export function hostedModel<T>(
  model: AutocompleteModel<T>,
  host: AutocompleteHost | null,
  texts: readonly string[],
): AutocompleteModel<T> {
  if (!host) return model;
  return {
    ...model,
    setValue: (value, details) => {
      const choice = hostedChoice(texts, value as readonly string[]);
      if (choice !== undefined) host.choose(choice, details.event);
    },
    setText: () => undefined,
  };
}

/** The element the list lines up with: the host's, else the field's input wrapper, else the input. */
export function hostedAnchor(
  host: AutocompleteHost | null,
  wrapper: HTMLElement | null | undefined,
  input: HTMLElement | null,
): HTMLElement | null {
  return host?.anchor ?? wrapper ?? input;
}
