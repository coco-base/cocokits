'use client';

import { useEffect, useRef, type MouseEvent, type RefObject } from 'react';
import { focusOnPress, leaveOnEmptyPress } from '@cocokits/cdk/focus';
import { useIsomorphicLayoutEffect } from './use-isomorphic-layout-effect';

/** The press handlers of the root of a control. */
export interface PressProps {
  readonly onMouseDown: (event: MouseEvent<HTMLElement>) => void;
  readonly onClick: () => void;
}

/**
 * The press rule of a control made of segments, as props of its root.
 *
 * @remarks
 * The empty `onClick` is for iOS Safari: it sends the mouse events of a tap only when something below `<body>` listens
 * to the mouse. React listens on its container, which is the document in Next.js, and gives an element a listener of
 * its own only for `onClick`.
 *
 * @param getRoot - Reads the root element of the control.
 * @param getSegments - Reads the segment elements in the root.
 * @returns The handlers.
 */
export function getPressProps(
  getRoot: () => HTMLElement | null,
  getSegments: (root: HTMLElement) => readonly HTMLElement[],
): PressProps {
  return {
    onMouseDown: (event) => {
      const root = getRoot();
      if (root) focusOnPress(event.nativeEvent, root, getSegments(root));
    },
    onClick: () => undefined,
  };
}

/**
 * Runs the two press rules of a field: `focusOnPress` on its root, and `leaveOnEmptyPress` on the document, after the
 * handlers of the page.
 *
 * @param root - The root element of the field, which gives the document.
 * @param segments - Reads the segment elements of the field.
 * @param belongs - Whether a node is part of the field or of the box around it.
 * @returns The press handlers of the root. A field that is a part of a picker leaves them out: its picker has its own.
 */
export function useSegmentPress(
  root: RefObject<HTMLElement | null>,
  segments: () => readonly HTMLElement[],
  belongs: (node: Node) => boolean,
): PressProps {
  const latest = useRef({ segments, belongs });
  useIsomorphicLayoutEffect(() => {
    latest.current = { segments, belongs };
  });
  useEffect(() => {
    const owner = root.current?.ownerDocument ?? document;
    const listener = (event: globalThis.MouseEvent): void => {
      leaveOnEmptyPress(event, latest.current.segments(), latest.current.belongs);
    };
    owner.addEventListener('mousedown', listener);
    return () => {
      owner.removeEventListener('mousedown', listener);
    };
  }, [root]);
  return getPressProps(() => root.current, segments);
}
