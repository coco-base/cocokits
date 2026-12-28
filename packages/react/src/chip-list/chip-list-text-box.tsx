'use client';

import type { ReactElement, RefObject } from 'react';
import { AutocompleteInput } from '../autocomplete';
import { AutocompleteHostedInputContext, type AutocompleteHostInput } from '../internal/autocomplete-host';
import type { FormFieldContextValue } from '../internal/form-field-context';
import { withoutEmptyName } from '../internal/merge-props';

/** Props of {@link ChipListTextBox}. */
export interface ChipListTextBoxProps {
  /** The facts of the text box and its text when an Autocomplete Root hosts the list; `null` for a plain text box. */
  readonly hosted: AutocompleteHostInput | null;
  /** The field the list is in, whose Label names a hosted text box and its list. */
  readonly field: FormFieldContextValue | null;
  /** The props of the text box: the list's own and its handlers. */
  readonly props: Readonly<Record<string, unknown>>;
  /** The ref of the text box. */
  readonly inputRef: RefObject<HTMLInputElement | null>;
}

/**
 * The text box of a Chip list: a native input, or the Autocomplete input when a Root stands around the list. The
 * Autocomplete input keeps the id, the description and the native state of the list, which the context gives it at the
 * first render. Internal.
 *
 * @param options - The props of the text box.
 * @returns The text box.
 */
export function ChipListTextBox({ hosted, field, props, inputRef }: ChipListTextBoxProps): ReactElement {
  if (!hosted) return <input {...props} ref={inputRef} />;
  const name = props['aria-label'];
  // The list takes the name of the text box: the Label of the field names both.
  const labelledby =
    withoutEmptyName(props)['aria-labelledby'] ?? (field?.hasLabel && !name ? field.ids.label : undefined);
  return (
    <AutocompleteHostedInputContext value={hosted}>
      <AutocompleteInput {...props} aria-labelledby={labelledby as string} ref={inputRef} />
    </AutocompleteHostedInputContext>
  );
}
