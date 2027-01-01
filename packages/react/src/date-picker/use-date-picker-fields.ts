'use client';

import type { KeyboardEvent } from 'react';
import type { SegmentedFieldEdge } from '@cocokits/machines/date-field';
import {
  getEdgeFocus,
  getFieldContext,
  getPeriodStart,
  joinRangeDraft,
  type DatePickerContext as DatePickerMachineContext,
  type DatePickerPosition,
} from '@cocokits/machines/date-picker';
import { toCalendarDate, toLocaleCalendar } from '@cocokits/cdk/date';
import { useSegmentedField, type SegmentedFieldHandle } from '../internal/segmented-field';
import type { SetLockableOpen } from '../internal/use-lockable-open';
import type { DatePickerOpenDetails } from './date-picker-root.types';
import type { DatePickerValueState } from './use-date-picker-value';

/** What {@link useDatePickerFields} needs from the root. */
export interface DatePickerFieldsInput {
  readonly componentName: string;
  readonly range: boolean;
  readonly machine: DatePickerMachineContext;
  /** The ids that describe the picker; they reach the first segment of each field. */
  readonly describedBy: string | undefined;
  readonly state: DatePickerValueState;
  /** The picker is disabled or read-only: the popup does not open. */
  readonly cannotOpen: boolean;
  readonly open: boolean;
  readonly setOpen: SetLockableOpen<DatePickerOpenDetails>;
  /** Moves focus to the first or the last editable segment of a field. */
  readonly focusSegment: (position: DatePickerPosition, which: 'first' | 'last') => void;
  readonly setSegmentFocused: (focused: boolean) => void;
}

/**
 * The two segment engines of a picker: one for each field. A Date picker uses the first only. A range picker joins
 * what each reports with the draft, and reports the range once both are complete.
 *
 * @param input - The root's state and callbacks.
 * @returns The handle of each field.
 */
export function useDatePickerFields(
  input: DatePickerFieldsInput,
): Readonly<Record<DatePickerPosition, SegmentedFieldHandle>> {
  const { componentName, range, machine, describedBy, state, cannotOpen, open, setOpen } = input;
  const { focusSegment, setSegmentFocused } = input;
  const { live, setDraft, commit } = state;
  const side = (position: DatePickerPosition): Date | null => {
    if (range) return state.draft[position];
    return position === 'start' && state.value instanceof Date ? state.value : null;
  };
  const hooks = {
    // Alt and Arrow Down open the popup.
    onKeyDown: (event: KeyboardEvent<HTMLElement>): boolean => {
      if (event.key !== 'ArrowDown' || !event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return false;
      event.preventDefault();
      if (!cannotOpen && !open) {
        setOpen(true, { reason: 'field', event: event.nativeEvent });
      }
      return true;
    },
    onFocus: () => {
      setSegmentFocused(true);
    },
    onBlur: () => {
      setSegmentFocused(false);
    },
  };
  const onValueChange =
    (position: DatePickerPosition) => (date: Date | null, details: Parameters<typeof commit>[1]) => {
      if (!range) {
        commit(date === null ? null : getPeriodStart(machine, date), details);
        return;
      }
      const join = joinRangeDraft(live.current.draft, position, date, live.current.value);
      live.current = { ...live.current, draft: join.draft };
      setDraft(join.draft);
      if (join.emit) commit(join.emit.value, details);
    };
  const onEdge = (position: DatePickerPosition) => (edge: SegmentedFieldEdge) => {
    const target = getEdgeFocus(range ? position : undefined, edge);
    if (target !== undefined) focusSegment(target.position, target.segment);
  };
  // With a month or year field the picker reports the first day of the period, so the same period is the same value.
  const isSameValue = (shown: Date | null, next: Date | null): boolean => {
    if (shown === null || next === null) return shown === next;
    const { units } = getFieldContext(machine, 'start');
    if (units.includes('day')) return shown.getTime() === next.getTime();
    const [a, b] = [shown, next].map((date) => toLocaleCalendar(toCalendarDate(date), machine.locale));
    return a.year === b.year && (!units.includes('month') || a.month === b.month);
  };
  const args = (position: DatePickerPosition) => ({
    componentName,
    ...getFieldContext(machine, position),
    ariaDescribedBy: describedBy,
    groupIds: machine.field?.ids,
    checkName: false,
    isSameValue,
    value: side(position),
    owned: true,
    onValueChange: onValueChange(position),
    onEdge: onEdge(position),
    ...hooks,
  });
  const start = useSegmentedField(args('start'));
  const end = useSegmentedField(args('end'));
  return { start, end };
}
