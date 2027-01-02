'use client';

import { useCallback, useRef, useState } from 'react';
import { useFormFieldContext, type FormFieldContextValue } from '../internal/form-field-context';

/**
 * The FormField of an Autocomplete: the one nearest to its input. The Input reports its own; without a report the
 * field around the Root is used.
 *
 * @returns The field (`null` outside any FormField), a getter that knows the field of the input before the next render,
 * and the function the Input reports its field with.
 */
export function useAutocompleteField(): {
  readonly field: FormFieldContextValue | null;
  readonly getField: () => FormFieldContextValue | null;
  readonly reportInputField: (field: FormFieldContextValue | null) => void;
} {
  const enclosing = useFormFieldContext();
  const [inputField, setInputField] = useState<FormFieldContextValue | null>(null);
  const inputFieldRef = useRef<FormFieldContextValue | null>(null);
  const reportInputField = useCallback((field: FormFieldContextValue | null): void => {
    inputFieldRef.current = field;
    setInputField(field);
  }, []);
  // The report of the Input comes one render late, so the field around the Root is read from its own context.
  const nearest = (reported: FormFieldContextValue | null): FormFieldContextValue | null =>
    reported === null || reported.claim === enclosing?.claim ? enclosing : reported;
  return { field: nearest(inputField), getField: () => nearest(inputFieldRef.current), reportInputField };
}
