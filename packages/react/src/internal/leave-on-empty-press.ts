'use client';

import { useEffect, useRef, type RefObject } from 'react';
import { deepActiveElement } from '@cocokits/cdk/focus';
import { useIsomorphicLayoutEffect } from './use-isomorphic-layout-effect';

/** What a press gives focus to by itself. */
const FOCUSABLE = 'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable="true"]';

/**
 * Takes the focus off a segment on a press outside the field on nothing focusable. A browser puts the caret of such a
 * press into the nearest editable text, which focuses a segment again, so the default action is prevented.
 *
 * @param event - The `mousedown` on the document. A prevented one is left alone.
 * @param segments - The segment elements of the field.
 * @param belongs - Whether a node is part of the field or of the box around it.
 */
function leaveOnEmptyPress(
  event: MouseEvent,
  segments: readonly HTMLElement[],
  belongs: (node: Node) => boolean,
): void {
  const [target] = event.composedPath();
  if (event.defaultPrevented || !(target instanceof Element) || belongs(target) || target.closest(FOCUSABLE)) return;
  const active = deepActiveElement(target.ownerDocument);
  if (!(active instanceof HTMLElement) || !segments.includes(active)) return;
  event.preventDefault();
  active.blur();
}

/**
 * Runs the rule of {@link leaveOnEmptyPress} for a field. It listens on the document, after the handlers of the page:
 * a press that one of them prevented is left alone.
 *
 * @param root - The root element of the field, which gives the document.
 * @param segments - Reads the segment elements of the field.
 * @param belongs - Whether a node is part of the field or of the box around it.
 */
export function useLeaveOnEmptyPress(
  root: RefObject<HTMLElement | null>,
  segments: () => readonly HTMLElement[],
  belongs: (node: Node) => boolean,
): void {
  const latest = useRef({ segments, belongs });
  useIsomorphicLayoutEffect(() => {
    latest.current = { segments, belongs };
  });
  useEffect(() => {
    const owner = root.current?.ownerDocument ?? document;
    const listener = (event: MouseEvent): void => {
      leaveOnEmptyPress(event, latest.current.segments(), latest.current.belongs);
    };
    owner.addEventListener('mousedown', listener);
    return () => {
      owner.removeEventListener('mousedown', listener);
    };
  }, [root]);
}
