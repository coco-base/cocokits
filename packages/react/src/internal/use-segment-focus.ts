'use client';

import { useCallback, useRef, type FocusEvent, type RefObject } from 'react';
import { createFocusVisit, deepActiveElement } from '@cocokits/cdk/focus';
import type { FormFieldContextValue } from './form-field-context';
import type { MissedBlurRule } from './use-focused-fact';
import { useIsomorphicLayoutEffect } from './use-isomorphic-layout-effect';

/** The counter of the focus visits of a control. */
export type FocusVisitRef = RefObject<ReturnType<typeof createFocusVisit>>;

/** Whether a segment inside the element has the focus. */
export function hasFocusedSegment(element: HTMLElement): boolean {
  const active = deepActiveElement(element.ownerDocument);
  return active?.getAttribute('role') === 'spinbutton' && element.contains(active);
}

/**
 * What a control made of segments does with a blur that React missed. The visit is over when the focus is gone from an
 * element that is still there. It goes on when the focus is inside again. A removed segment ends it without a blur.
 *
 * @param visit - The counter of the visits.
 * @param root - The root element of the control.
 * @param hasFocus - Whether the root shows the focus.
 * @returns The rule for `useFocusedFact`.
 */
export function useSegmentBlurRule(
  visit: FocusVisitRef,
  root: RefObject<HTMLElement | null>,
  hasFocus: MissedBlurRule['hasFocus'],
): MissedBlurRule {
  return {
    onMissed: () => {
      // A focus that comes back now starts no new visit.
      visit.current.returns = true;
    },
    isLost: (target) => {
      const isBack = root.current?.contains(deepActiveElement(target.ownerDocument)) === true;
      const isLost = target.isConnected && !isBack;
      if (!isLost) visit.current.returns = false;
      return isLost;
    },
    hasFocus,
  };
}

/** What {@link useSegmentVisits} returns. */
export interface SegmentVisits {
  /** Whether a node is in the root or in a registered element. */
  readonly isInside: (node: EventTarget | null) => boolean;
  /** The focus handler of the root. */
  readonly focusIn: (event: FocusEvent<HTMLElement>) => void;
  /** The blur handler of the root. */
  readonly focusOut: (event: FocusEvent<HTMLElement>) => void;
  /** Counts an element outside the root as part of the field. Returns the function that stops counting it. */
  readonly registerInside: (element: Element) => () => void;
}

/**
 * Tells when the focus enters and leaves a field: once each per visit.
 *
 * @param visit - The counter of the visits.
 * @param root - The root element of the field.
 * @param onEnter - Runs when a visit starts.
 * @param onLeave - Runs when a visit ends.
 * @returns The focus handlers of the root, and what counts as inside.
 */
export function useSegmentVisits(
  visit: FocusVisitRef,
  root: RefObject<HTMLElement | null>,
  onEnter: (event: FocusEvent<HTMLElement>) => void,
  onLeave: (event: FocusEvent<HTMLElement>) => void,
): SegmentVisits {
  const inside = useRef(new Set<Element>());
  const isInside = (node: EventTarget | null): boolean =>
    node instanceof Node &&
    (root.current?.contains(node) === true || Array.from(inside.current).some((element) => element.contains(node)));

  // The focus handlers read the latest closures, so the elements `registerInside` listens on never go stale.
  const focusIn = (event: FocusEvent<HTMLElement>): void => {
    visit.current.enter(event, isInside, () => {
      onEnter(event);
    });
  };
  const focusOut = (event: FocusEvent<HTMLElement>): void => {
    visit.current.leave(event.nativeEvent, isInside, () => {
      onLeave(event);
    });
  };
  const focusApi = useRef({ focusIn, focusOut });
  useIsomorphicLayoutEffect(() => {
    focusApi.current = { focusIn, focusOut };
  });

  const registerInside = useCallback((element: Element): (() => void) => {
    inside.current.add(element);
    // The registered element is outside the field's DOM, so it reports native events; the handlers read the same fields.
    const onIn = (event: Event): void => {
      focusApi.current.focusIn(event as unknown as FocusEvent<HTMLElement>);
    };
    const onOut = (event: Event): void => {
      focusApi.current.focusOut(Object.assign(event, { nativeEvent: event }) as unknown as FocusEvent<HTMLElement>);
    };
    element.addEventListener('focusin', onIn);
    element.addEventListener('focusout', onOut);
    return () => {
      inside.current.delete(element);
      element.removeEventListener('focusin', onIn);
      element.removeEventListener('focusout', onOut);
    };
  }, []);
  return { isInside, focusIn, focusOut, registerInside };
}

/**
 * Ends a visit whose end no event told, once the control is enabled again. When the window has lost the focus, the
 * browser takes the focus from a disabled segment and sends nothing. The missing `focusout` comes from the root then.
 *
 * @param visit - The counter of the visits.
 * @param root - The root element of the field.
 * @param isInside - Whether a node is part of the field.
 * @param selfDisabled - Whether the field is disabled by its own prop or a `fieldset`.
 * @param formField - The FormField context, or `null` outside one. A disabled one disables the field.
 */
export function useUntoldLeave(
  visit: FocusVisitRef,
  root: RefObject<HTMLElement | null>,
  isInside: (node: EventTarget | null) => boolean,
  selfDisabled: boolean,
  formField: FormFieldContextValue | null,
): void {
  const disabled = selfDisabled || formField?.own.disabled === true;
  const latest = useRef(isInside);
  useIsomorphicLayoutEffect(() => {
    latest.current = isInside;
  });
  const wasDisabled = useRef(false);
  useIsomorphicLayoutEffect(() => {
    const isEnabledAgain = wasDisabled.current && !disabled;
    wasDisabled.current = disabled;
    if (!isEnabledAgain) return undefined;
    // An event that was heard in this task is worked off first.
    const timer = setTimeout(() => {
      if (root.current) visit.current.settle(root.current, latest.current);
    });
    return () => {
      clearTimeout(timer);
    };
  }, [visit, root, disabled]);
}

/** The facts {@link useLostFocus} looks at after each commit. */
export interface LostFocusFacts {
  /** The field shows the focus. */
  readonly focused: boolean;
  /** Names the segments the field shows: another text may mean that the focused one is gone. */
  readonly layout: string;
}

/**
 * Tells when a commit takes the focus from a field because it removes the focused segment. Chromium sends the
 * `focusout` during the commit, where React ignores events, and the other browsers send none for a removed element. It
 * is no end of a visit: nothing is reported.
 *
 * @param root - The root element of the field.
 * @param facts - The facts of this render.
 * @param isInside - Whether a node is part of the field.
 * @param onLost - Runs in the commit that took the focus, before the browser paints.
 */
export function useLostFocus(
  root: RefObject<HTMLElement | null>,
  { focused, layout }: LostFocusFacts,
  isInside: (node: EventTarget | null) => boolean,
  onLost: () => void,
): void {
  const last = useRef(layout);
  useIsomorphicLayoutEffect(() => {
    const lastLayout = last.current;
    last.current = layout;
    const doc = root.current?.ownerDocument;
    if (!doc) return;
    if (focused && layout !== lastLayout && !isInside(deepActiveElement(doc))) onLost();
  });
}
