'use client';

import { useEffect, useRef, type RefObject } from 'react';
import { useIsomorphicLayoutEffect } from './use-isomorphic-layout-effect';

/**
 * Reads the state of a native control before the browser resets its form. A reset is answered later, when the element
 * already holds its start state, so this tells whether the reset changed anything.
 *
 * @param elementRef - The ref of the native control.
 * @param read - Reads the state from the element.
 * @returns A function that gives the state before the `reset` event; `undefined` for another event.
 */
export function useValueBeforeReset<E extends HTMLInputElement | HTMLTextAreaElement, T>(
  elementRef: RefObject<E | null>,
  read: (element: E) => T,
): (event: Event) => T | undefined {
  // One entry per event: two resets in a row are both answered after the second one.
  const states = useRef(new WeakMap<Event, T>());
  const latest = useRef(read);
  useIsomorphicLayoutEffect(() => {
    latest.current = read;
  });

  useEffect(() => {
    const root = elementRef.current?.getRootNode();
    const onReset = (event: Event): void => {
      const element = elementRef.current;
      if (element !== null && event.target === element.form) states.current.set(event, latest.current(element));
    };
    // In the capture phase, as the form participation listens: a handler cannot hide the event.
    root?.addEventListener('reset', onReset, true);
    return () => {
      root?.removeEventListener('reset', onReset, true);
    };
  }, [elementRef]);

  return (event) => states.current.get(event);
}
