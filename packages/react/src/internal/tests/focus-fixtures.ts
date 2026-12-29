import { act, fireEvent } from '@testing-library/react';
import { useLayoutEffect } from 'react';
import { deepActiveElement } from '@cocokits/cdk/focus';
import { must, nextTask } from './choice-fixtures';

/**
 * Runs a task while React hears no blur. Chromium sends the `focusout` of an element that a commit disables or removes
 * during that commit, where React ignores events; jsdom does not, so a test hides the event itself.
 */
export function withUnheardBlur(task: () => void): void {
  const stop = (event: Event): void => {
    event.stopImmediatePropagation();
  };
  window.addEventListener('blur', stop, true);
  window.addEventListener('focusout', stop, true);
  try {
    task();
  } finally {
    window.removeEventListener('blur', stop, true);
    window.removeEventListener('focusout', stop, true);
  }
}

/**
 * Takes the focus to the page while React hears nothing: Firefox and WebKit send no event when a commit disables the
 * focused element and moves it in the document. jsdom does not blur a locked element, so another element takes the
 * focus and is removed.
 */
export function loseFocusUnheard(): void {
  const other = document.createElement('button');
  document.body.append(other);
  withUnheardBlur(() => {
    other.focus();
  });
  other.remove();
}

/**
 * Takes the focus to the page and tells it with a `focusout` that names no new element: what a browser does with a
 * focused element that was locked. Call it where the event must come.
 */
export function blurToPage(): void {
  const element = must(deepActiveElement(document));
  loseFocusUnheard();
  fireEvent.focusOut(element, { relatedTarget: null });
}

/** {@link blurToPage} after the commit that locked the element, and the work that follows. */
export const loseFocusToPage = (): Promise<void> =>
  act(async () => {
    blurToPage();
    await nextTask();
  });

/**
 * Loses the focus inside a commit of React, where React ignores events, as Chromium does when the commit locks or
 * removes the focused element. The cleanup of a layout effect runs in that phase, in the order of the tree.
 */
export function BlurInCommit({ when }: { readonly when: boolean }): null {
  useLayoutEffect(() => {
    if (when) return undefined;
    return blurToPage;
  }, [when]);
  return null;
}
