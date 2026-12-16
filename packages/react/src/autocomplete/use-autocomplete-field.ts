'use client';

import { useState } from 'react';
import { useFormFieldContext, type FormFieldContextValue } from '../internal/form-field-context';

/**
 * The FormField of an Autocomplete: the one nearest to its input. The Input reports its own; without a report the
 * field around the Root is used.
 *
 * @returns The field (`null` outside any FormField) and the function the Input reports its field with.
 */
export function useAutocompleteField(): {
  readonly field: FormFieldContextValue | null;
  readonly reportInputField: (field: FormFieldContextValue | null) => void;
} {
  const enclosing = useFormFieldContext();
  const [inputField, reportInputField] = useState<FormFieldContextValue | null>(null);
  return { field: inputField ?? enclosing, reportInputField };
}
