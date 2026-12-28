import { isFocused } from '@cocokits/cdk/focus';

/**
 * Whether the segment takes the text of a `beforeinput`. The browser never writes it itself. WebKit leaves the caret in
 * a segment that has lost the focus, and sends the next text there.
 */
export function takesInput(event: InputEvent): boolean {
  if (event.isComposing) return false;
  event.preventDefault();
  return isFocused(event.currentTarget as Element);
}
