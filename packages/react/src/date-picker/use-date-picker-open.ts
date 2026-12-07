'use client';

import { useRef } from 'react';
import type { PlainDetails } from '../internal/cancelable-change-details';
import { useControllableState } from '../internal/use-controllable-state';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';
import type { DatePickerOpenDetails } from './date-picker-root.types';
import type { DatePickerRootInput } from './date-picker-values';

/** Sets the open state; `false` when `onOpenChange` canceled the change. */
export type SetDatePickerOpen = (open: boolean, details: PlainDetails<DatePickerOpenDetails>) => boolean;

/**
 * The open state of the popup, controlled or not. The popup closes, without a report, when the picker can no longer
 * open it.
 *
 * @param input - The open props.
 * @param name - The name of the component, for the development warning.
 * @param cannotOpen - The picker is disabled or read-only.
 * @returns The open state, its setter (which says whether the change was accepted) and what is open now.
 */
export function useDatePickerOpen(
  input: Pick<DatePickerRootInput, 'open' | 'defaultOpen' | 'onOpenChange'>,
  name: string,
  cannotOpen: boolean,
): readonly [boolean, SetDatePickerOpen] {
  const [open, setOpen, setOpenQuiet] = useControllableState<boolean, DatePickerOpenDetails>({
    value: input.open,
    defaultValue: input.defaultOpen ?? false,
    onChange: input.onOpenChange,
    name: `${name} open`,
    cancelable: true,
  });
  const openNow = useRef(open);
  useIsomorphicLayoutEffect(() => {
    openNow.current = open;
  });
  useIsomorphicLayoutEffect(() => {
    if (cannotOpen && openNow.current) setOpenQuiet(false);
  }, [cannotOpen, setOpenQuiet]);
  return [open, setOpen];
}
