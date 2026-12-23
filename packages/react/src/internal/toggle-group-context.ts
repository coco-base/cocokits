'use client';

import { createContext, useContext, type Context } from 'react';
import type { ToggleGroupItem, ToggleGroupToggleFacts } from '@cocokits/machines/toggle-group';

/** What a Toggle tells its group about itself. */
export interface ToggleGroupRegistration extends ToggleGroupItem {
  /** The Toggle's element. */
  readonly element: HTMLElement | null;
  /** Whether a disabling `fieldset` disables the Toggle. */
  readonly fieldsetDisabled: boolean;
}

/** What a ToggleGroup gives the Toggles inside it. Internal: not public API. */
export interface ToggleGroupContextValue {
  /** The facts of one Toggle: pressed, disabled, role and the tab stop. */
  readonly facts: (item: ToggleGroupItem) => ToggleGroupToggleFacts;
  /** The user pressed the Toggle with this value; the group changes its value and reports it. */
  readonly press: (value: string, event: Event) => void;
  /** Restores the value the group had at mount after a reset of the owner form; once per reset event. */
  readonly reset: (event: Event | null) => void;
  /** A Toggle tells the group that its owner form was submitted, also when the form has `novalidate`. */
  readonly submit: () => void;
  /** Registers a Toggle; returns the function that unregisters it. */
  readonly register: (read: () => ToggleGroupRegistration) => () => void;
  /** Lists the Toggles again, for a Toggle whose `value` or `disabled` changed. */
  readonly refresh: () => void;
}

/** The context of the ToggleGroup; `null` outside a group. */
export const ToggleGroupContext: Context<ToggleGroupContextValue | null> =
  createContext<ToggleGroupContextValue | null>(null);

/**
 * Reads the group of a Toggle.
 *
 * @returns The group context, or `null` for a Toggle outside a group.
 */
export function useToggleGroupContext(): ToggleGroupContextValue | null {
  return useContext(ToggleGroupContext);
}
