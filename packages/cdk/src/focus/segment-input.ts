import { isFocused } from '../is-focused';
import { trackWrittenContent, type WrittenContent } from './written-content';

/** What {@link connectSegmentInput} asks and tells the owner of a segment. @internal */
export interface SegmentInputHandlers {
  /** The text that the segment shows now, from the last render or newer. */
  text(): string;
  /** The user typed a text of one or more characters. The segment has the focus. */
  type(text: string, event: Event): void;
  /**
   * Whether a text, with plain letters and digits, needs no more characters. `type` then gets it while the
   * composition still runs. Without this function `type` waits for the end.
   */
  isComplete?(text: string): boolean;
  /** The user pressed Backspace or Delete on a keyboard that sends no key, such as one on a phone. */
  remove(key: 'Backspace' | 'Delete', event: Event): void;
}

/** Full-width letters and digits, as in "ｐ", become the plain ones. */
const toPlain = (text: string): string => text.normalize('NFKC');

/**
 * Reads the text input of an editable segment, such as the day of a date field. The browser never changes the text
 * of the segment itself.
 *
 * @remarks
 * A browser does not let a page cancel composed text: an input method, some phone keyboards and dictation write it.
 * At the end of the composition the segment gets its own nodes and text back. `type` gets the composed text in the
 * next task, or before the next input. Until then the text is dropped when the focus leaves.
 *
 * The text is also dropped when the segment becomes read-only.
 *
 * Many phone keyboards end a composition only at a space or when the focus leaves. A complete text does not wait
 * for that end, and what the user adds to it is dropped.
 *
 * @param element - The segment. It stays the same until the returned function runs.
 * @param handlers - The text of the segment, and what to do with the input. They must read the latest state.
 * @returns A function that removes the listeners. Call it when the segment goes away.
 * @example
 * const day = document.querySelector<HTMLElement>('#day')!;
 * const disconnect = connectSegmentInput(day, {
 *   text: () => '4',
 *   type: (text) => console.log(text),
 *   remove: (key) => console.log(key),
 * });
 * // When the segment goes away:
 * disconnect();
 * @internal
 */
export function connectSegmentInput(element: HTMLElement, handlers: SegmentInputHandlers): () => void {
  const listening = new AbortController();
  let content: WrittenContent | null = null;
  let isComposing = false;
  // Composed text that comes without the events of a composition ends with its `input`.
  let endsAtInput = false;
  // The text that `type` got while the composition still runs.
  let taken: string | null = null;
  let composed: { readonly text: string; readonly event: Event } | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const isComplete = (text: string): boolean => handlers.isComplete?.(text) === true;

  const send = (): void => {
    clearTimeout(timer);
    const last = composed;
    composed = null;
    if (!isComposing) content = null;
    else if (last) content?.putBack();
    if (last === null || !isFocused(element)) return;
    const text = toPlain(last.text);
    // More or less of the same text, such as "pm" after "p", says nothing new.
    if (taken !== null && (text.startsWith(taken) || taken.startsWith(text))) return;
    if (isComposing) {
      if (!isComplete(text)) return;
      taken = text;
    }
    handlers.type(text, last.event);
  };

  const sendLater = (): void => {
    clearTimeout(timer);
    timer = setTimeout(send, 0);
  };

  const begin = (atInput: boolean): void => {
    // Chromium starts a composition again, without an end, after the text of the segment was put back.
    if (!isComposing) taken = null;
    content ??= trackWrittenContent(element, () => handlers.text());
    isComposing = isFocused(element);
    endsAtInput = atInput;
  };

  // Browsers end a composition before the focus leaves, and some send the text or an `input` once more after the end.
  // All of this is over in the next task.
  const end = (text: string, event: Event): void => {
    content?.putBack();
    if (isComposing) composed = text ? { text, event } : null;
    isComposing = false;
    sendLater();
  };

  const onBeforeInput = (event: InputEvent): void => {
    if (isComposing) {
      content?.beforeWrite();
      return;
    }
    const isRepeated = composed !== null && event.data === composed.text;
    if (!isRepeated) send();
    if (event.isComposing || event.inputType === 'insertCompositionText') {
      if (!isRepeated) begin(!event.isComposing);
      content?.beforeWrite();
      return;
    }
    event.preventDefault();
    // WebKit leaves the caret in a segment that has lost the focus, and sends the next text there.
    if (isRepeated || !isFocused(element)) return;
    if (event.inputType === 'deleteContentBackward') handlers.remove('Backspace', event);
    else if (event.inputType === 'deleteContentForward') handlers.remove('Delete', event);
    else if (event.inputType === 'insertText' && event.data) handlers.type(event.data, event);
  };

  const onInput = (event: Event): void => {
    if (content === null) return;
    content.afterWrite();
    const text = (event as InputEvent).data ?? '';
    if (!isComposing || endsAtInput) {
      end(text, event);
      return;
    }
    composed = taken !== null || isComplete(toPlain(text)) ? { text, event } : null;
    if (composed) sendLater();
  };

  const onStart = (): void => {
    send();
    begin(false);
  };

  const onEnd = (event: CompositionEvent): void => {
    if (content !== null) end(event.data, event);
  };

  const drop = (): void => {
    composed = null;
    if (!isComposing) return;
    isComposing = false;
    content?.putBack();
    sendLater();
  };

  // Chromium sends no end of a composition when the segment becomes read-only.
  const editable = new MutationObserver(() => {
    if ((element.getAttribute('contenteditable') ?? 'false') === 'false') drop();
  });
  editable.observe(element, { attributes: true, attributeFilter: ['contenteditable'] });

  const { signal } = listening;
  element.addEventListener('beforeinput', onBeforeInput, { signal });
  element.addEventListener('input', onInput, { signal });
  element.addEventListener('compositionstart', onStart, { signal });
  element.addEventListener('compositionend', onEnd, { signal });
  // In the capture phase: the text comes before the key acts.
  element.addEventListener('keydown', send, { signal, capture: true });
  element.addEventListener('blur', drop, { signal });

  return () => {
    listening.abort();
    editable.disconnect();
    clearTimeout(timer);
    composed = null;
    content?.putBack();
    content = null;
  };
}
