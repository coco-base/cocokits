import type { InjectionKey } from 'vue';

/**
 * What a text box that hosts an Autocomplete input (the Chip list) keeps for itself: its id, its description and the
 * native state of its element. The Autocomplete input takes these over, so the host stays the only owner of the field
 * facts. Not exported from any entry point.
 */
export interface AutocompleteHostInput {
  readonly id: string | undefined;
  readonly 'aria-required': 'true' | undefined;
  readonly 'aria-invalid': 'true' | undefined;
  readonly 'aria-describedby': string | undefined;
  readonly disabled: boolean | undefined;
  readonly readonly: boolean | undefined;
}

/**
 * What the host gives the Root: the entries, the text, the field facts, the anchor and the choice. The Root always
 * behaves as `multiple` then, keeps the text on a close and owns neither value nor text. Not exported from any entry
 * point.
 */
export interface AutocompleteHost {
  /** The texts of the entries of the host: the value of the hosted Autocomplete. */
  readonly texts: readonly string[];
  /** The text of the text box. */
  readonly text: string;
  /** The facts of the text box. */
  readonly input: AutocompleteHostInput;
  /** The element the list lines up with; `null` before mount. */
  readonly anchor: HTMLElement | null;
  /** The user chose an option: the host toggles it by its text and empties the text. */
  readonly choose: (choice: string) => void;
}

/** What a Root gives the host that stands inside it. Not exported from any entry point. */
export interface AutocompleteHostSlot {
  /**
   * Gives the Root the host as a function the Root reads reactively, or `null` when the host goes away. Call it in
   * `setup`, so the server render has the host as well.
   */
  readonly set: (source: (() => AutocompleteHost) | null) => void;
  /** Whether the list is open and an option is highlighted: the Enter key then belongs to the Autocomplete. */
  readonly hasHighlight: () => boolean;
}

/** Tells a Chip list that an Autocomplete Root stands around it. Not exported from any entry point. */
export const AUTOCOMPLETE_HOST_KEY: InjectionKey<AutocompleteHostSlot> = Symbol('cck-autocomplete-host');

/** The warning of a hosted Root that is given a value or a text. */
export const HOSTED_BINDING_WARNING =
  'CocoKits: an Autocomplete inside a Chip list takes its value and text from the list. Bind them on the Chip list.';

/**
 * The choice a change of the hosted value stands for: the text that was added or removed.
 *
 * @param before - The texts before the machine toggled.
 * @param after - The texts after.
 * @returns The text, or `undefined` when nothing differs.
 */
export function hostedChoice(before: readonly string[], after: readonly string[]): string | undefined {
  return after.find((text) => !before.includes(text)) ?? before.find((text) => !after.includes(text));
}
