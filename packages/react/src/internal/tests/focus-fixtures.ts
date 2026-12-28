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
 * Takes the focus to the page while React hears nothing, as the browser does with an element that was just locked. jsdom
 * does not blur a locked element, so another element takes the focus and is removed.
 */
export function loseFocusUnheard(): void {
  const other = document.createElement('button');
  document.body.append(other);
  withUnheardBlur(() => {
    other.focus();
  });
  other.remove();
}
