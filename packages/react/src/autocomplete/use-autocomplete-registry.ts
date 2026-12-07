'use client';

import { useCallback, useMemo, useState } from 'react';
import type { SelectItem } from '@cocokits/machines/select';
import { sortByDomOrder } from '@cocokits/utils';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';
import type { AutocompleteItemRegistration } from './autocomplete-registry.types';

/** What {@link useAutocompleteRegistry} returns. */
export interface AutocompleteRegistry<T> {
  /** The registered options, in document order once the list is open. */
  readonly registry: readonly AutocompleteItemRegistration<T>[];
  /** The options as machine items. */
  readonly items: readonly SelectItem<T>[];
  /** The keys of the registered options of one group, in document order. */
  readonly groupItemKeys: (groupKey: string) => readonly string[];
  /** Registers (or updates) an option; returns the function that removes it. */
  readonly registerItem: (option: AutocompleteItemRegistration<T>) => () => void;
}

/** Whether the registry already holds this option: the value and the text are read live, so they are not compared. */
const isSame = <T>(a: AutocompleteItemRegistration<T> | undefined, b: AutocompleteItemRegistration<T>): boolean =>
  a?.element === b.element &&
  a.disabled === b.disabled &&
  a.id === b.id &&
  a.hasDescription === b.hasDescription &&
  a.groupKey === b.groupKey;

/**
 * The options that have mounted. They mount with the list, so the registry is empty while the list is closed. While
 * it is open the registry is put in document order after every commit, because a late or moved option registers out
 * of order.
 *
 * @param isOpen - Whether the Autocomplete is open.
 * @returns The registry, the machine items and the registering function.
 */
export function useAutocompleteRegistry<T>(isOpen: boolean): AutocompleteRegistry<T> {
  const [registry, setRegistry] = useState<readonly AutocompleteItemRegistration<T>[]>([]);

  const registerItem = useCallback((option: AutocompleteItemRegistration<T>): (() => void) => {
    setRegistry((current) => {
      const index = current.findIndex((candidate) => candidate.key === option.key);
      if (index === -1) return [...current, option];
      if (isSame(current[index], option)) return current;
      return current.map((candidate, at) => (at === index ? option : candidate));
    });
    return () => {
      setRegistry((current) => current.filter((candidate) => candidate.key !== option.key));
    };
  }, []);

  const items = useMemo<readonly SelectItem<T>[]>(
    () =>
      registry.map((option) => ({
        key: option.key,
        // The option's latest value: it is read through a ref, so an inline object needs no registry update.
        get value() {
          return option.value;
        },
        disabled: option.disabled,
        id: option.id,
        hasDescription: option.hasDescription,
        // Read when the filter runs: the text of an option can change without a render.
        get text() {
          return option.text;
        },
      })),
    [registry],
  );

  useIsomorphicLayoutEffect(() => {
    if (!isOpen) return;
    const byElement = new Map(registry.map((option) => [option.element, option]));
    const sorted = sortByDomOrder(registry.map((option) => option.element)).flatMap((element) => {
      const option = byElement.get(element);
      return option ? [option] : [];
    });
    if (sorted.some((option, index) => option !== registry[index])) setRegistry(sorted);
  });

  const groupItemKeys = useCallback(
    (groupKey: string): readonly string[] =>
      registry.filter((option) => option.groupKey === groupKey).map((option) => option.key),
    [registry],
  );

  return { registry, items, groupItemKeys, registerItem };
}
