'use client';

import { useState } from 'react';
import { useControllableState } from '../internal/use-controllable-state';
import type { AutocompleteChangeDetails, AutocompleteRootProps } from './autocomplete.types';

/** The value as the model holds it: a `T`, a list of `T` with `multiple`, or `null` (nothing chosen). */
export type AutocompleteModelValue<T> = T | readonly T[] | null;

/** What {@link useAutocompleteModel} returns. */
export interface AutocompleteModel<T> {
  /** The current value. */
  readonly value: AutocompleteModelValue<T>;
  /** Changes the value and reports it through `onValueChange`. */
  readonly setValue: (next: AutocompleteModelValue<T>, details: AutocompleteChangeDetails) => void;
  /** The value at mount, which a form reset restores. */
  readonly mountValue: AutocompleteModelValue<T>;
  /** The text of the input. */
  readonly text: string;
  /** Changes the text and reports it through `onInputValueChange`. */
  readonly setText: (next: string) => void;
  /** Changes an uncontrolled text without reporting it: the text follows a value that changed from outside. */
  readonly setTextQuietly: (next: string) => void;
  /** The text at mount, which a form reset restores. */
  readonly mountText: string;
  /** Whether the list is open (before the disabled and read-only gate). */
  readonly open: boolean;
  /** Changes the open state and reports it through `onOpenChange`. */
  readonly setOpen: (next: boolean) => void;
  /** Changes the open state the Autocomplete keeps itself, without a report; a controlled `open` stays. */
  readonly setOpenQuietly: (next: boolean) => void;
}

/**
 * The value, the text and the open state of an Autocomplete, each controlled (`value`, `inputValue`, `open`) or
 * uncontrolled (`defaultValue`, `defaultInputValue`, `defaultOpen`). An empty value is `null`, or an empty list with
 * `multiple`. The text starts as `defaultInputValue`, else as the label of the start value (empty with `multiple`).
 *
 * @param props - The Autocomplete props.
 * @param labelOf - The text of a single value.
 * @returns The three models, their setters and the value and text at mount.
 */
export function useAutocompleteModel<T, M extends boolean, R extends boolean>(
  props: AutocompleteRootProps<T, M, R>,
  labelOf: (value: T) => string,
): AutocompleteModel<T> {
  const { value: valueProp, defaultValue, onValueChange, inputValue, defaultInputValue, onInputValueChange } = props;
  const { open: openProp, defaultOpen = false, onOpenChange } = props;
  const empty = (props.multiple ? [] : null) as AutocompleteModelValue<T>;
  // A controlled `null` is a value: it must not give way to `defaultValue`.
  const controlled = valueProp !== undefined;
  const start = (controlled ? valueProp : (defaultValue ?? empty)) as AutocompleteModelValue<T>;
  const [mountValue] = useState(start);
  const [mountText] = useState(
    () => inputValue ?? defaultInputValue ?? (props.multiple || start === null ? '' : labelOf(start as T)),
  );
  const [value, setValue] = useControllableState<AutocompleteModelValue<T>, AutocompleteChangeDetails>({
    value: valueProp as AutocompleteModelValue<T> | undefined,
    defaultValue: (defaultValue as AutocompleteModelValue<T> | undefined) ?? empty,
    onChange: (next, details) => {
      (onValueChange as ((value: AutocompleteModelValue<T>, details: AutocompleteChangeDetails) => void) | undefined)?.(
        next,
        details,
      );
    },
    name: '<Autocomplete.Root value>',
  });
  const [text, setText, setTextQuietly] = useControllableState<string, undefined>({
    value: inputValue,
    defaultValue: mountText,
    onChange: (next) => {
      onInputValueChange?.(next);
    },
    name: '<Autocomplete.Root inputValue>',
  });
  const [open, setOpen, setOpenQuietly] = useControllableState<boolean, undefined>({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: (next) => {
      onOpenChange?.(next);
    },
    name: '<Autocomplete.Root open>',
  });
  return {
    value,
    setValue: (next, details) => void setValue(next, details),
    mountValue,
    text,
    setText: (next) => void setText(next, undefined),
    setTextQuietly,
    mountText,
    open,
    setOpen: (next) => void setOpen(next, undefined),
    setOpenQuietly,
  };
}

/**
 * Whether the value that came back is the one the user set. An app can hold `null` as an empty text, so the two empty
 * values count as the same.
 *
 * @param user - The value the user set, if the user set one.
 * @param value - The value the app gives now.
 * @returns Whether the text has moved with the user already.
 */
export function isUserValue(user: { readonly value: unknown } | null, value: unknown): boolean {
  if (user === null) return false;
  return Object.is(user.value, value) || ((user.value ?? '') === '' && (value ?? '') === '');
}
