'use client';

import { useCallback, useRef, type FocusEvent, type RefObject } from 'react';
import { createFocusVisit, deepActiveElement } from '@cocokits/cdk/focus';
import { useIsomorphicLayoutEffect } from './use-isomorphic-layout-effect';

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
 * @param root - The root element of the field.
 * @param onEnter - Runs when a visit starts.
 * @param onLeave - Runs when a visit ends.
 * @returns The focus handlers of the root, and what counts as inside.
 */
export function useSegmentVisits(
  root: RefObject<HTMLElement | null>,
  onEnter: (event: FocusEvent<HTMLElement>) => void,
  onLeave: (event: FocusEvent<HTMLElement>) => void,
): SegmentVisits {
  const inside = useRef(new Set<Element>());
  const visit = useRef(createFocusVisit());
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

/** The facts {@link useLostFocus} looks at after each commit. */
export interface LostFocusFacts {
  /** The field shows the focus. */
  readonly focused: boolean;
  /** The field is disabled, by itself or from around it. */
  readonly disabled: boolean;
  /** Names the segments the field shows: another text may mean that the focused one is gone. */
  readonly layout: string;
}

/**
 * Tells when a commit takes the focus from a field: it disables the field, or removes the focused segment. Chromium
 * sends the `focusout` during the commit, where React ignores events, and the other browsers send none for a removed
 * element. It is no end of a visit: nothing is reported.
 *
 * @param root - The root element of the field.
 * @param facts - The facts of this render.
 * @param isInside - Whether a node is part of the field.
 * @param onLost - Runs in the commit that took the focus, before the browser paints.
 */
export function useLostFocus(
  root: RefObject<HTMLElement | null>,
  { focused, disabled, layout }: LostFocusFacts,
  isInside: (node: EventTarget | null) => boolean,
  onLost: () => void,
): void {
  const last = useRef({ disabled, layout });
  useIsomorphicLayoutEffect(() => {
    const { disabled: wasDisabled, layout: lastLayout } = last.current;
    last.current = { disabled, layout };
    const doc = root.current?.ownerDocument;
    if (!doc) return;
    const isRemoved = focused && layout !== lastLayout && !isInside(deepActiveElement(doc));
    if ((disabled && !wasDisabled) || isRemoved) onLost();
  });
}
