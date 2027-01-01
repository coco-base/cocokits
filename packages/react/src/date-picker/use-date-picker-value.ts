'use client';

import { useRef, useState, type RefObject } from 'react';
import { isSameDateValue } from '@cocokits/cdk/date';
import { createRangeDraft, type DatePickerValue, type RangeDraft } from '@cocokits/machines/date-picker';
import { useControllableState } from '../internal/use-controllable-state';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';
import type { DatePickerChangeDetails } from './date-picker-root.types';
import { coerceValue, keyOf, type DatePickerRootInput } from './date-picker-values';

/** What {@link useDatePickerValue} returns. */
export interface DatePickerValueState {
  /** The value now. */
  readonly value: DatePickerValue;
  /** The value at mount: a form reset restores it. */
  readonly mountValue: DatePickerValue;
  /** What each field of a range picker reported last. */
  readonly draft: RangeDraft;
  /** Writes the draft. */
  readonly setDraft: (next: RangeDraft) => void;
  /** Makes the draft the two sides of the value again, and the segments show them. */
  readonly syncDraft: (value: DatePickerValue) => void;
  /** The value and the draft of the last commit and of the handlers after it. */
  readonly live: RefObject<{ draft: RangeDraft; value: DatePickerValue }>;
  /** Sets the value and reports it. */
  readonly commit: (next: DatePickerValue, details: DatePickerChangeDetails) => void;
}

/**
 * The value of a picker, controlled or not, and the draft of the two fields of a range picker. A value written from
 * outside, or picked in the calendar, makes the draft the two sides of the value.
 *
 * @param range - `true` for a range picker.
 * @param input - The value props.
 * @param name - The name of the component, for the development warning.
 * @param onUserChange - Called for each change that is not a form reset.
 * @param onNewValue - Called during the render that first shows another value, whoever changed it.
 * @returns The value, the draft and their setters.
 */
export function useDatePickerValue(
  range: boolean,
  input: Pick<DatePickerRootInput, 'value' | 'defaultValue' | 'onValueChange'>,
  name: string,
  onUserChange: () => void,
  onNewValue: () => void,
): DatePickerValueState {
  const controlled = coerceValue(range, input.value);
  const [mountValue] = useState<DatePickerValue>(() => controlled ?? coerceValue(range, input.defaultValue) ?? null);
  const [value, setValue] = useControllableState<DatePickerValue, DatePickerChangeDetails>({
    value: controlled,
    defaultValue: mountValue,
    onChange: input.onValueChange,
    name: `${name} value`,
    isSameValue: isSameDateValue,
  });
  const [draft, setDraft] = useState<RangeDraft>(() => createRangeDraft(value));
  const valueKey = keyOf(value);
  const [seenKey, setSeenKey] = useState(valueKey);
  if (seenKey !== valueKey) {
    setSeenKey(valueKey);
    setDraft(createRangeDraft(value));
    onNewValue();
  }
  // The parent can answer a change with the value shown before. The value is then no new one, but the draft has the
  // change, so the fields get the sides of the value again.
  const [committedKey, setCommittedKey] = useState<string | null>(null);
  if (committedKey !== null) {
    setCommittedKey(null);
    if (committedKey !== valueKey) setDraft(createRangeDraft(value));
  }
  const live = useRef({ draft, value });
  useIsomorphicLayoutEffect(() => {
    live.current = { draft, value };
  });
  const commit = (next: DatePickerValue, details: DatePickerChangeDetails): void => {
    if (details.reason !== 'form-reset') onUserChange();
    live.current = { ...live.current, value: next };
    setValue(next, details);
    setCommittedKey(keyOf(next));
  };
  const syncDraft = (to: DatePickerValue): void => {
    setSeenKey(keyOf(to));
    setDraft(createRangeDraft(to));
  };
  return { value, mountValue, draft, setDraft, syncDraft, live, commit };
}
