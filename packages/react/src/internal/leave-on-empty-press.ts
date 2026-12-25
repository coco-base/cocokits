'use client';

import { useEffect, useRef, type RefObject } from 'react';
import { leaveOnEmptyPress } from '@cocokits/cdk/focus';
import { useIsomorphicLayoutEffect } from './use-isomorphic-layout-effect';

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
