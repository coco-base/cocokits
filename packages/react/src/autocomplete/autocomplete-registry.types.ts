/** What an option tells the Root about itself. */
export interface AutocompleteItemRegistration<T> {
  /** The registration key, never derived from the value. */
  readonly key: string;
  /** The option element. */
  readonly element: HTMLElement;
  /** The option's latest value, read live. */
  readonly value: T;
  /** Whether the option, or its group, is disabled. */
  readonly disabled: boolean;
  /** The option's own `id`. */
  readonly id: string | undefined;
  /** Whether a description part is mounted in the option. */
  readonly hasDescription: boolean;
  /** The key of the group the option is in, `undefined` outside a group. */
  readonly groupKey: string | undefined;
  /** The text the filter matches: the `textValue`, else the text of the `Autocomplete.ItemText`; read live. */
  readonly text: string | undefined;
}
