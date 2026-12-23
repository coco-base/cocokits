'use client';

import { useEffect, useRef, type RefObject } from 'react';
import { isDevelopment } from '../internal/dev';
import type { ToggleGroupContextValue, ToggleGroupRegistration } from '../internal/toggle-group-context';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';

/** What {@link useToggleGroupItem} needs from the Toggle. */
export interface ToggleGroupItemOptions {
  /** The Toggle's group, `null` outside a group. */
  readonly group: ToggleGroupContextValue | null;
  /** The Toggle's value, the identity inside a group; `undefined` for none (`''` included). */
  readonly itemValue: string | undefined;
  /** Whether the Toggle is disabled by its prop or a fieldset. */
  readonly disabled: boolean;
  /** Whether a disabling `fieldset` disables the Toggle. */
  readonly fieldsetDisabled: boolean;
  /** The element ref. */
  readonly elementRef: RefObject<HTMLElement | null>;
  /** Whether the owner form was submitted since the last reset. */
  readonly submitted: boolean;
}

/**
 * Registers a Toggle with its group and keeps the group's list of Toggles current. Outside a group it registers
 * nothing. Tells the group about a submit of the owner form, and logs a `CocoKits:` error in development for a Toggle
 * in a group without a value, which can never be pressed.
 *
 * @param options - The Toggle's group, value, disabled state and element.
 */
export function useToggleGroupItem({
  group,
  itemValue,
  disabled,
  fieldsetDisabled,
  elementRef,
  submitted,
}: ToggleGroupItemOptions): void {
  // What the group reads when it lists its Toggles; set before the registration below runs.
  const registration = useRef<ToggleGroupRegistration>({ element: null, fieldsetDisabled: false });
  useIsomorphicLayoutEffect(() => {
    registration.current = { value: itemValue, disabled, fieldsetDisabled, element: elementRef.current };
  });
  const register = group?.register;
  useIsomorphicLayoutEffect(() => register?.(() => registration.current), [register]);
  const refresh = group?.refresh;
  useIsomorphicLayoutEffect(() => {
    refresh?.();
  });
  // A `novalidate` form blocks nothing, so the group learns of a submit here and not from `invalid`.
  const submit = group?.submit;
  useEffect(() => {
    if (submitted) submit?.();
  }, [submitted, submit]);

  const inGroup = group !== null;
  useEffect(() => {
    if (!isDevelopment() || !inGroup || itemValue !== undefined) return;
    console.error('CocoKits: a Toggle in a Toggle group has no value, so it can never be pressed.');
  }, [inGroup, itemValue]);
}
