'use client';

import { useCallback, useEffect, useRef, useState, type MouseEvent, type RefObject } from 'react';
import { toReactProps, useFormParticipation, type FormParticipationBinding } from '@cocokits/react-core';
import type { ReasonValueChangeEvent } from '@cocokits/shared';
import type { ChoiceControlChangeReason } from './choice-control.types';
import { withoutReserved } from './merge-props';
import { useIsomorphicLayoutEffect } from './use-isomorphic-layout-effect';
import { useValueBeforeReset } from './use-value-before-reset';

/** Reads the DOM state of every mounted radio that is not in a RadioGroup. Filled by effects only. */
const radioReaders = new Set<() => void>();

/**
 * Gives every mounted radio of the same group as the given one its own value again. Filled by effects only. Known limit:
 * a choice written through the ref is not restored when no render came between the write and the new input.
 */
const radioRestorers = new Set<(thief: HTMLInputElement) => void>();

/** What {@link useCheckedState} needs from the control. */
export interface CheckedStateOptions {
  /** The `checked` prop: `undefined` when the parent passes none, and `null` is the unchecked value. */
  readonly checked: boolean | null | undefined;
  /** The `defaultChecked` prop. */
  readonly defaultChecked: boolean | undefined;
  /** The `onCheckedChange` prop. */
  readonly onCheckedChange:
    ((checked: boolean, event: ReasonValueChangeEvent<boolean, ChoiceControlChangeReason>) => void) | undefined;
  /** The ref of the native input; the component merges it with the author's `ref`. */
  readonly elementRef: RefObject<HTMLInputElement | null>;
  /** Radio: follow the uncheck that another radio of the group causes. */
  readonly followGroup: boolean;
  /** Checkbox and Switch: a user change is blocked while the control is read-only. */
  readonly readOnly: boolean;
  /** Called after a user change, for the facts the control tracks. */
  readonly onUserChange?: (() => void) | undefined;
  /** Called after an uncanceled reset of the owner form, for the facts the control tracks. */
  readonly onReset?: (() => void) | undefined;
  /** Inside a group: called for the reset in place of `onCheckedChange`, because the group owns the value. */
  readonly onGroupReset?: ((event: Event) => void) | undefined;
  /** Called with the input after the user's change was reported, for what the browser clears (the mixed state). */
  readonly onChangeReported?: ((element: HTMLInputElement) => void) | undefined;
}

/** What {@link useCheckedState} returns. */
export interface CheckedState {
  /** The checked value the machine renders: the value of the DOM, or inside a group the value of the group. */
  readonly checked: boolean;
  /** The fieldset and submit facts of the cdk. */
  readonly participation: FormParticipationBinding;
  /** The props for the native input besides the machine's: the start state and the click handler. */
  readonly inputProps: Record<string, unknown>;
  /** Reads `checked` from the element into the state, outside a group; call it on focus and blur. */
  readonly readFromDom: () => void;
}

/**
 * The checked value of a native checkbox or radio. The input is always an uncontrolled DOM input that starts
 * from the checked state at mount (so a form reset restores it and the server HTML carries the `checked`
 * attribute). The DOM is the source and is read after every commit, so a state written through the ref
 * (react-hook-form `register()`) survives re-renders. A `checked` of the parent is written into the DOM only when it
 * changed since the last one the parent passed, so a change of the user stays until then. When React replaces the input,
 * the new one takes over what the old one held.
 *
 * Inside a group the group is the source: the DOM is written from `checked` also after every reported change, so a
 * value the group did not take is restored.
 *
 * A user change is reported from the native `change` event of the input, so `event.event` is that event and
 * in a radio group the radio that lost the check reports before the one that gained it.
 *
 * @param options - The props and the element ref.
 * @returns The checked value to render, the form binding and the props for the input.
 */
export function useCheckedState(options: CheckedStateOptions): CheckedState {
  const { defaultChecked, elementRef, followGroup, readOnly } = options;
  const ownedByGroup = options.onGroupReset !== undefined;
  const given = options.checked === undefined ? undefined : options.checked === true;
  const [mountChecked] = useState(() => given ?? defaultChecked === true);
  const [domChecked, setDomChecked] = useState(mountChecked);
  const [seen, setSeen] = useState(given);
  let current = ownedByGroup ? given === true : domChecked;
  if (seen !== given) {
    setSeen(given);
    if (given !== undefined) {
      setDomChecked(given);
      current = given;
    }
  }

  // Read by the native listeners, which are created once.
  const latest = useRef({ ...options, current, ownedByGroup });
  useIsomorphicLayoutEffect(() => {
    latest.current = { ...options, current, ownedByGroup };
  });

  // The model as the last commit rendered it, and whether it just became unchecked: a radio that a parent
  // handler already re-rendered unchecked when the group's `change` arrives still counts as checked.
  const model = useRef(current);
  const justUnchecked = useRef(false);
  useIsomorphicLayoutEffect(() => {
    if (!current && model.current) {
      justUnchecked.current = true;
      const timer = setTimeout(() => {
        justUnchecked.current = false;
      }, 0);
      model.current = current;
      return () => {
        clearTimeout(timer);
      };
    }
    model.current = current;
    return undefined;
  }, [current]);

  const readFromDom = useCallback((): void => {
    const element = elementRef.current;
    if (!ownedByGroup && element) setDomChecked(element.checked);
  }, [elementRef, ownedByGroup]);
  useIsomorphicLayoutEffect(() => {
    if (!followGroup || ownedByGroup) return undefined;
    radioReaders.add(readFromDom);
    return () => {
      radioReaders.delete(readFromDom);
    };
  }, [followGroup, ownedByGroup, readFromDom]);

  // The prop, written when it changed. The ref survives a second run of the effects of the same commit.
  const written = useRef<boolean | undefined>(undefined);
  // A changed `render` element makes React replace the input, and the new one starts from the state at mount.
  const lastElement = useRef<HTMLInputElement | null>(null);
  useIsomorphicLayoutEffect(() => {
    const element = elementRef.current;
    const previous = lastElement.current;
    if (element === null || element === previous) return;
    lastElement.current = element;
    if (previous === null) return;
    const isGiven = ownedByGroup || (given !== undefined && given !== written.current);
    const wanted = isGiven ? current : previous.checked;
    if (element.checked === wanted) return;
    element.checked = wanted;
    // A radio that started checked took the check from another one of its group when it came into the page.
    if (followGroup && !wanted) for (const restoreRadio of radioRestorers) restoreRadio(element);
  });

  useIsomorphicLayoutEffect(() => {
    if (written.current === given) return;
    written.current = given;
    const element = elementRef.current;
    if (given !== undefined && element && element.checked !== given) element.checked = given;
    // The browser unchecked another radio of the group without an event, and that radio may not render in this commit.
    if (followGroup && given === true) for (const read of radioReaders) read();
  }, [given, elementRef, followGroup]);

  // The DOM can change without an event (a ref write, the browser restoring a state), so read it after every commit.
  useIsomorphicLayoutEffect(readFromDom);

  useIsomorphicLayoutEffect(() => {
    if (!followGroup) return undefined;
    const restoreRadio = (thief: HTMLInputElement): void => {
      // Without an element this radio is replaced in the same commit: its new input then reads the old one.
      const element = elementRef.current ?? lastElement.current;
      if (element === null || element === thief || !latest.current.current) return;
      // Radios without a name are no group.
      if (thief.name === '') return;
      if (element.name !== thief.name || (element.isConnected && element.form !== thief.form)) return;
      element.checked = true;
      // It can have read the lost check in this commit already.
      setDomChecked(true);
    };
    radioRestorers.add(restoreRadio);
    return () => {
      radioRestorers.delete(restoreRadio);
    };
  }, [followGroup, elementRef]);

  /** Takes a change that the browser reported. The next commit can replace a radio, so the others must know it before. */
  const follow = (next: boolean): void => {
    setDomChecked(next);
    if (!latest.current.ownedByGroup) latest.current.current = next;
  };

  // Inside a group: gives the input the value of the group again after a reported change.
  const restore = useCallback((): void => {
    const element = elementRef.current;
    const wanted = latest.current.current;
    if (latest.current.ownedByGroup && element && element.checked !== wanted) element.checked = wanted;
  }, [elementRef]);

  const checkedBefore = useValueBeforeReset(elementRef, (element) => element.checked);
  const participation = useFormParticipation({
    elementRef,
    getChecked: () => (ownedByGroup ? current : (elementRef.current?.checked ?? current)),
    onReset: (event) => {
      const next = elementRef.current?.checked ?? false;
      setDomChecked(next);
      options.onReset?.();
      if (options.onGroupReset) {
        options.onGroupReset(event);
        return;
      }
      if (next !== checkedBefore(event)) options.onCheckedChange?.(next, { value: next, reason: 'form-reset', event });
    },
    onUncheckedByGroup: followGroup
      ? (event) => {
          if (!model.current && !justUnchecked.current) return;
          follow(false);
          options.onUserChange?.();
          options.onCheckedChange?.(false, { value: false, reason: 'user', event });
          // Not a microtask: the browser runs microtasks between the listeners of one `change` event, so this radio
          // would be checked again before the radio the user checked has reported, and its change would be lost.
          setTimeout(restore, 0);
        }
      : undefined,
  });

  // The user's change, from the native `change` event. A canceled click (read-only) fires none. The listener is
  // set again after every commit, so an input that a changed `render` element remounted gets one too.
  useEffect(() => {
    const element = elementRef.current;
    if (!element) return undefined;
    const onChange = (event: Event): void => {
      const { onCheckedChange, onUserChange, onChangeReported } = latest.current;
      const next = element.checked;
      follow(next);
      onUserChange?.();
      onCheckedChange?.(next, { value: next, reason: 'user', event });
      onChangeReported?.(element);
      // A group that took the change renders again before this runs.
      queueMicrotask(restore);
    };
    element.addEventListener('change', onChange);
    return () => {
      element.removeEventListener('change', onChange);
    };
  });

  // The write-back after a read-only click; cleared on unmount.
  const writeBack = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(
    () => () => {
      clearTimeout(writeBack.current);
    },
    [],
  );

  return {
    checked: current,
    participation,
    inputProps: {
      defaultChecked: mountChecked,
      onClick: (event: MouseEvent<HTMLInputElement>) => {
        if (!readOnly) return;
        // Canceling the activation makes the browser restore the state, with no `change` event.
        event.preventDefault();
        // The restore does not go through the `checked` property, so React's value tracker would still hold the
        // toggled state and miss the next real click (an `onChange` the author passed). Writing the model through
        // the property syncs it.
        const element = event.currentTarget;
        const restored = current;
        writeBack.current = setTimeout(() => {
          element.checked = restored;
        }, 0);
      },
    },
    readFromDom,
  };
}

/**
 * The machine's input part as props of the element, without `checked`: the model is rendered through the start state of
 * {@link useCheckedState}, which a form reset restores.
 *
 * @param machineInput - The `input` part of the machine result.
 * @returns A new record with the element's prop names.
 */
export function machineInputProps(machineInput: object): Record<string, unknown> {
  return withoutReserved({ ...toReactProps(machineInput) }, ['checked']);
}
