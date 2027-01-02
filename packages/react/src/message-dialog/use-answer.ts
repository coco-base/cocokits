'use client';

import { useCallback, useEffect, useRef } from 'react';
import { getMessageDialogAnswer, type MessageDialogType } from '@cocokits/machines/message-dialog';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';

/** What {@link useAnswer} gives the view. */
export interface Answer {
  /** Gives the answer of this open period; the first one wins. It asks the parent to close. */
  readonly give: (value: unknown) => void;
  /** Whether this open period already has its answer. */
  readonly answered: () => boolean;
  /** The dialog has closed and the focus is back: reports the answer once. */
  readonly finish: () => void;
}

/**
 * The answer of one open period: given once by the user, or none (a navigation, or the dialog leaves the tree), and
 * reported once with `onClosed`, after the dialog has closed, or when it opens again during the exit animation.
 *
 * @param type - Which dialog it is: it says what a close without an answer reports.
 * @param open - Whether the dialog is open.
 * @param onOpenChange - Asks the parent to close.
 * @param onClosed - Reports the answer.
 * @returns The three functions the view needs.
 */
export function useAnswer(
  type: MessageDialogType,
  open: boolean,
  onOpenChange: (open: false) => void,
  onClosed: (result: unknown) => void,
): Answer {
  // The answer of this open period; `null` until the user gives one.
  const answer = useRef<{ readonly value: unknown } | null>(null);
  const active = useRef(false);
  const emitted = useRef(false);
  const closing = useRef(false);
  const mounted = useRef(true);
  const latest = useRef({ onOpenChange, onClosed, type });
  useIsomorphicLayoutEffect(() => {
    latest.current = { onOpenChange, onClosed, type };
  });
  const give = useCallback((value: unknown) => {
    if (answer.current) return;
    answer.current = { value };
    latest.current.onOpenChange(false);
  }, []);
  const answered = useCallback(() => answer.current !== null, []);
  const finish = useCallback(() => {
    if (!active.current || emitted.current) return;
    emitted.current = true;
    active.current = false;
    latest.current.onClosed(
      answer.current ? answer.current.value : getMessageDialogAnswer(latest.current.type, 'unanswered'),
    );
  }, []);
  useIsomorphicLayoutEffect(() => {
    if (!open) {
      closing.current = true;
      return;
    }
    // Opened again during the exit animation: the dialog never closes for the last period, so its answer comes now.
    if (closing.current) finish();
    closing.current = false;
    answer.current = null;
    active.current = true;
    emitted.current = false;
  }, [open, finish]);
  // A dialog that leaves the tree while open (the provider or the template form goes) closes without an answer.
  // StrictMode runs the cleanup and the effect again at once, so the report waits a microtask to see which one stands.
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      queueMicrotask(() => {
        if (!mounted.current) finish();
      });
    };
  }, [finish]);

  return { give, answered, finish };
}
