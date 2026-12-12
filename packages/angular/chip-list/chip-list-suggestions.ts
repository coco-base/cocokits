import { computed, type Signal } from '@angular/core';
import type {
  CckAutocompleteHost,
  CckAutocompleteHostedInput,
  CckAutocompleteHostInput,
} from '@cocokits/angular/autocomplete';
import {
  toggleChipListChoice,
  type ChipListChangeReason,
  type ChipListEntry,
  type ChipListValue,
} from '@cocokits/machines/chip-list';

/** What the Chip list gives the glue of its hosted Autocomplete. */
export interface ChipListSuggestionsOptions<T extends ChipListEntry> {
  /** The entries of the list. */
  readonly items: Signal<ChipListValue<T>>;
  /** The text of the text box. */
  readonly draft: Signal<string>;
  /** The props of the text box. */
  readonly input: Signal<CckAutocompleteHostInput>;
  /** The element the suggestions line up with. */
  readonly anchor: Signal<HTMLElement>;
  readonly max: Signal<number | undefined>;
  /** Sets the text of the text box. */
  readonly setDraft: (text: string) => void;
  /** Sets and reports a change of the value. */
  readonly commit: (value: ChipListValue<T>, reason: ChipListChangeReason, event: Event | null) => void;
}

/** The glue between a Chip list and the Autocomplete input that is its text box. */
export interface ChipListSuggestions {
  /** What the Autocomplete input asks the list for. */
  readonly host: CckAutocompleteHost;
  /**
   * Whether the Autocomplete takes this Enter: its default is prevented already, or an option is highlighted. Only a
   * hosted list takes it; the list then adds no text.
   */
  readonly takesEnter: (event: KeyboardEvent) => boolean;
}

/**
 * The glue of a Chip list that hosts an Autocomplete input. The list stays the owner of the value, the text and the
 * field facts; a choice of an option toggles the entry with that text.
 *
 * @param o - What the list gives.
 * @returns The host for the input and the Enter rule.
 */
export function createChipListSuggestions<T extends ChipListEntry>(
  o: ChipListSuggestionsOptions<T>,
): ChipListSuggestions {
  let hosted: CckAutocompleteHostedInput | null = null;
  const host: CckAutocompleteHost = {
    texts: computed(() => o.items().map((entry) => (typeof entry === 'string' ? entry : entry.value))),
    text: o.draft,
    input: o.input,
    anchor: o.anchor,
    choose: (choice, event) => {
      const items = o.items();
      const next = toggleChipListChoice(items, choice, o.max());
      o.setDraft('');
      if (next.value !== items) o.commit(next.value, next.reason, event);
    },
    attach: (input) => {
      hosted = input;
    },
  };
  return {
    host,
    takesEnter: (event) => hosted !== null && (event.defaultPrevented || hosted.hasHighlight()),
  };
}
