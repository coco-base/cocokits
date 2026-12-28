import { h, inject, onBeforeUnmount, type ComponentPublicInstance, type Ref, type ShallowRef, type VNode } from 'vue';
import {
  toggleChipListChoice,
  type ChipListEntry,
  type ChipListInputProps,
  type ChipListValue,
} from '@cocokits/machines/chip-list';
import { AutocompleteInput } from '../autocomplete';
import { AUTOCOMPLETE_HOST_KEY } from '../internal/autocomplete-host';
import type { FormFieldContextValue } from '../internal/form-field-context';
import { withoutEmptyName } from '../internal/record';
import { rootElementOf } from '../internal/root-element';

/** What the Chip list gives the glue of its hosted Autocomplete. */
export interface ChipListSuggestionsOptions {
  /** The entries of the list. */
  readonly list: () => ChipListValue<ChipListEntry>;
  /** The text of the text box. */
  readonly draft: Ref<string>;
  /** The machine's props of the text box: the facts the hosted input keeps. */
  readonly facts: () => ChipListInputProps;
  /** The root element of the list. */
  readonly root: () => HTMLElement | null;
  /** The field the list is in, if any: the suggestions line up with its input wrapper and its Label names the list. */
  readonly field: FormFieldContextValue | undefined;
  /** The largest number of entries the user may add. */
  readonly max: () => number | undefined;
  /** Writes the entries, which emits `update:modelValue`. */
  readonly write: (next: ChipListValue<ChipListEntry>) => void;
  /** Syncs the form value once the text is in the box. */
  readonly sync: () => void;
  /** The text box element, set while the box is mounted. */
  readonly element: ShallowRef<HTMLInputElement | null>;
}

/** What {@link useChipListSuggestions} returns. */
export interface ChipListSuggestions {
  /**
   * Whether the Autocomplete takes this Enter: its default is prevented already, or an option is highlighted. Only a
   * hosted list takes it; the list then adds no text.
   */
  readonly takesEnter: (event: KeyboardEvent) => boolean;
  /** The text box: a native input, or the Autocomplete input when an AutocompleteRoot stands around the list. */
  readonly textBox: (attrs: Record<string, unknown>) => VNode;
}

const textOf = (entry: ChipListEntry): string => (typeof entry === 'string' ? entry : entry.value);

/**
 * The glue between a Chip list and the AutocompleteRoot around it. The list stays the owner of the value, the text and
 * the field facts; the Root asks it for them, and a choice of an option toggles the entry with that text. Without a
 * Root it does nothing and the text box is a native input. Call it in `setup`.
 *
 * @internal
 * @param options - What the list gives.
 * @returns The Enter rule and the text box.
 */
export function useChipListSuggestions(options: ChipListSuggestionsOptions): ChipListSuggestions {
  const slot = inject(AUTOCOMPLETE_HOST_KEY, null);
  const { element, field } = options;
  // The Autocomplete input is a component: its ref is an instance, the list wants the element.
  const follow = (instance: unknown): void => {
    element.value = rootElementOf(instance as ComponentPublicInstance | null) as HTMLInputElement | null;
  };

  slot?.set(() => {
    const facts = options.facts();
    return {
      texts: options.list().map(textOf),
      text: options.draft.value,
      input: {
        id: facts.id,
        'aria-required': facts['aria-required'],
        'aria-invalid': facts['aria-invalid'],
        'aria-describedby': facts['aria-describedby'],
        disabled: facts.disabled,
        readonly: facts.readonly,
      },
      anchor: field?.inputWrapper.value ?? options.root(),
      choose: (choice) => {
        const list = options.list();
        const next = toggleChipListChoice(list, choice, options.max());
        options.draft.value = '';
        if (next.value !== list) options.write(next.value);
        options.sync();
      },
    };
  });
  onBeforeUnmount(() => {
    slot?.set(null);
  });

  return {
    takesEnter: (event) => slot !== null && (event.defaultPrevented || slot.hasHighlight()),
    textBox: (attrs) => {
      if (!slot) return h('input', { ...attrs, ref: element });
      // The list takes the name of the text box: the Label of the field names both.
      const labelledby =
        withoutEmptyName(attrs)['aria-labelledby'] ??
        (field?.hasLabel.value && !attrs['aria-label'] ? field.ids.value.label : undefined);
      return h(AutocompleteInput, { ...attrs, 'aria-labelledby': labelledby, ref: follow });
    },
  };
}
