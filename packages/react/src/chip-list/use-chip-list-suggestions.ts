'use client';

import { useContext, useRef, type KeyboardEvent } from 'react';
import {
  toggleChipListChoice,
  type ChipListChangeReason,
  type ChipListEntry,
  type ChipListValue,
} from '@cocokits/machines/chip-list';
import { AutocompleteHostContext, type AutocompleteHostInput } from '../internal/autocomplete-host';
import type { FormFieldContextValue } from '../internal/form-field-context';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';

/** What the Chip list gives the glue of its hosted Autocomplete. */
export interface ChipListSuggestionsOptions<T extends ChipListEntry> {
  /** The entries of the list. */
  readonly list: ChipListValue<T>;
  /** The text of the text box. */
  readonly draft: string;
  /** The facts of the text box. */
  readonly input: AutocompleteHostInput;
  /** Whether the list is disabled or read-only by itself or by its FormField. A `fieldset` does not count. */
  readonly isLocked: boolean;
  /** The root of the list. */
  readonly root: { readonly current: HTMLElement | null };
  /** The field the list is in, if any: the suggestions line up with its input wrapper. */
  readonly field: FormFieldContextValue | null;
  readonly max: number | undefined;
  /** Sets the text of the text box. */
  readonly setDraft: (text: string) => void;
  /** Sets and reports a change of the value. */
  readonly commit: (value: ChipListValue<T>, event: Event | null, reason: ChipListChangeReason) => void;
}

/** What {@link useChipListSuggestions} returns. */
export interface ChipListSuggestions {
  /** Whether an Autocomplete Root stands around the list: its text box is the Autocomplete input. */
  readonly hosted: boolean;
  /**
   * Whether the Autocomplete takes this Enter: its default is prevented already, or an option is highlighted. Only a
   * hosted list takes it; the list then adds no text.
   */
  readonly takesEnter: (event: KeyboardEvent) => boolean;
}

const textOf = (entry: ChipListEntry): string => (typeof entry === 'string' ? entry : entry.value);

/**
 * The glue between a Chip list and the Autocomplete Root around it. The list stays the owner of the value, the text
 * and the field facts; the Root asks it for them, and a choice of an option toggles the entry with that text. Without a
 * Root it does nothing.
 *
 * @param options - What the list gives.
 * @returns Whether the list is hosted, and the Enter rule.
 */
export function useChipListSuggestions<T extends ChipListEntry>(
  options: ChipListSuggestionsOptions<T>,
): ChipListSuggestions {
  const slot = useContext(AutocompleteHostContext);
  const { list, draft, input, isLocked, root } = options;
  const wrapper = options.field?.inputWrapper;
  const latest = useRef(options);
  useIsomorphicLayoutEffect(() => {
    latest.current = options;
  });

  const { id, disabled, readOnly } = input;
  const required = input['aria-required'];
  const invalid = input['aria-invalid'];
  const describedby = input['aria-describedby'];
  useIsomorphicLayoutEffect(() => {
    if (!slot) return;
    slot.set({
      texts: list.map(textOf),
      text: draft,
      input: {
        id,
        'aria-required': required,
        'aria-invalid': invalid,
        'aria-describedby': describedby,
        disabled,
        readOnly,
      },
      isLocked,
      anchor: wrapper ?? root.current,
      choose: (choice, event) => {
        const { list: current, max, setDraft, commit } = latest.current;
        const next = toggleChipListChoice(current, choice, max);
        setDraft('');
        if (next.value !== current) commit(next.value, event, next.reason);
      },
    });
  }, [slot, list, draft, id, required, invalid, describedby, disabled, readOnly, isLocked, wrapper, root]);
  useIsomorphicLayoutEffect(
    () => () => {
      slot?.set(null);
    },
    [slot],
  );

  return {
    hosted: slot !== null,
    takesEnter: (event) => slot !== null && (event.defaultPrevented || slot.hasHighlight()),
  };
}
