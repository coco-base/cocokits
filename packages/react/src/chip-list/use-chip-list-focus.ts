'use client';

import { useCallback, useRef, useState, type RefObject } from 'react';
import { deepActiveElement, isFocused, moveFocusInFrame } from '@cocokits/cdk/focus';
import type { ChipListFocusTarget, ChipListItem } from '@cocokits/machines/chip-list';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';
import { focusHome, getListChips, getRenderedEntries } from './chip-list-dom';

/** What {@link useChipListFocus} returns. */
export interface ChipListFocus {
  /** Moves focus to the text box, or to the root of a full list. */
  readonly focusInput: (options?: FocusOptions) => void;
  /** Moves focus to the first enabled button of the chip at a position, or as `focusInput` when it has none. */
  readonly focusChip: (position: number) => void;
  /** The facts of the chips as rendered, so the keys read what the user sees. */
  readonly readEntries: () => ChipListItem[];
  /** Moves focus to `target` after the next commit, so the chips already show the removal. */
  readonly focusAfterCommit: (target: ChipListFocusTarget) => void;
  /** Keeps the click that activated a remove button, so the change can report it. Call it in the capture phase. */
  readonly rememberActivation: (event: Event) => void;
  /** Returns the click kept by `rememberActivation`, once. */
  readonly takeActivation: () => Event | null;
  /** Remembers the remove button that got focus. */
  readonly rememberFocus: (button: HTMLElement) => void;
  /** Forgets the remove button when focus left it. A window that loses the focus leaves it on the button. */
  readonly forgetFocus: (button: EventTarget, next: EventTarget | null) => void;
}

/**
 * The focus rules of a Chip list. Focus moves to the text box after a remove button is activated, when the
 * remove button that has focus is gone (the chip at its position was removed by the parent), and when the list
 * turns read-only. It does not move when the list is disabled: the text box is disabled too. It does not move either
 * once the user has left the list.
 *
 * @param inputRef - The ref of the text box.
 * @param rootRef - The ref of the list root, which holds the chips.
 * @param readOnly - Whether the list is read-only and not disabled.
 * @returns The focus helpers the list calls from its handlers.
 */
export function useChipListFocus(
  inputRef: RefObject<HTMLInputElement | null>,
  rootRef: RefObject<HTMLElement | null>,
  readOnly: boolean,
): ChipListFocus {
  const focusedButton = useRef<HTMLElement | null>(null);
  const activation = useRef<Event | null>(null);
  const pending = useRef<ChipListFocusTarget | null>(null);

  const focusChip = useCallback(
    (position: number) => {
      const target = getListChips(rootRef.current)[position]?.querySelector<HTMLElement>('button:not(:disabled)');
      if (target) target.focus();
      else focusHome(inputRef.current, rootRef.current);
    },
    [rootRef, inputRef],
  );
  const readEntries = useCallback(() => getRenderedEntries(rootRef.current), [rootRef]);
  const focusAfterCommit = useCallback((target: ChipListFocusTarget) => {
    pending.current = target;
    // A change may render nothing (the value is the same as before), so the request ends with the current event loop turn.
    setTimeout(() => {
      pending.current = null;
    }, 0);
  }, []);

  useIsomorphicLayoutEffect(() => {
    const target = pending.current;
    if (target !== null) {
      pending.current = null;
      focusedButton.current = null;
      if (target === 'input') focusHome(inputRef.current, rootRef.current);
      else focusChip(target);
      return;
    }
    const button = focusedButton.current;
    if (button === null) return;
    const active = deepActiveElement(button.ownerDocument);
    // Another element has the focus: the user left, and no event told it.
    const isElsewhere = active !== null && active !== button && active !== button.ownerDocument.body;
    if (!isElsewhere && button.isConnected && !readOnly) return;
    focusedButton.current = null;
    if (!isElsewhere) {
      moveFocusInFrame(rootRef.current, () => {
        focusHome(inputRef.current, rootRef.current);
      });
    }
  });

  const focusInput = useCallback(
    (options?: FocusOptions) => {
      focusHome(inputRef.current, rootRef.current, options);
    },
    [inputRef, rootRef],
  );
  const rememberActivation = useCallback((event: Event) => {
    activation.current = event;
  }, []);
  const takeActivation = useCallback(() => {
    const event = activation.current;
    activation.current = null;
    return event;
  }, []);
  const rememberFocus = useCallback(
    (target: HTMLElement) => {
      // The text box and the root are not remove buttons: only what is inside a chip counts.
      if (target !== inputRef.current && target !== rootRef.current) focusedButton.current = target;
    },
    [inputRef, rootRef],
  );
  const forgetFocus = useCallback((button: EventTarget, next: EventTarget | null) => {
    if (focusedButton.current === button && (next !== null || !isFocused(focusedButton.current))) {
      focusedButton.current = null;
    }
  }, []);

  return {
    focusInput,
    focusChip,
    readEntries,
    focusAfterCommit,
    rememberActivation,
    takeActivation,
    rememberFocus,
    forgetFocus,
  };
}

/**
 * Whether the list renders its text box: while it is not full. A text box with the focus stays for one more commit, so
 * the focus moves to the root before it goes and never leaves the list.
 *
 * @param isFull - Whether the list is full.
 * @param inputRef - The text box.
 * @param rootRef - The root of the list.
 * @returns Whether to render the text box, and the ref of the element that has the name after mount.
 */
export function useTextBoxPresence(
  isFull: boolean,
  inputRef: RefObject<HTMLInputElement | null>,
  rootRef: RefObject<HTMLElement | null>,
): readonly [hasTextBox: boolean, namedRef: RefObject<HTMLElement | null>] {
  const [namedRef] = useState<RefObject<HTMLElement | null>>(() => (isFull ? rootRef : inputRef));
  const [isHeld, setIsHeld] = useState(!isFull);
  useIsomorphicLayoutEffect(() => {
    if (isHeld !== isFull) return;
    const input = inputRef.current;
    if (isFull && input !== null && deepActiveElement(input.ownerDocument) === input) {
      focusHome(null, rootRef.current);
    }
    setIsHeld(!isFull);
  }, [isFull, isHeld, inputRef, rootRef]);
  return [!isFull || isHeld, namedRef];
}
