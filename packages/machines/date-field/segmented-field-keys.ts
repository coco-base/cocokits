import type { SegmentedFieldKey } from './segmented-field.types';

/** What a key does on an editable segment. */
export type SegmentedFieldKeyAction = 'previous' | 'next' | 'increment' | 'decrement' | 'min' | 'max' | 'remove';

/**
 * The keys of a segment and what each does. `PageUp` and `PageDown` use the larger step of the unit. The reducer
 * dispatches on this table; the meta lists the same keys.
 */
export const segmentedFieldKeymap: Readonly<Record<SegmentedFieldKey, SegmentedFieldKeyAction>> = {
  ArrowLeft: 'previous',
  ArrowRight: 'next',
  ArrowUp: 'increment',
  ArrowDown: 'decrement',
  PageUp: 'increment',
  PageDown: 'decrement',
  Home: 'min',
  End: 'max',
  Backspace: 'remove',
  Delete: 'remove',
};

/** The keydown facts the engine reads. */
export interface SegmentedFieldKeyEvent {
  /** The `key` of the event. */
  readonly key: string;
  /** Shift is held. */
  readonly shiftKey: boolean;
  /** Ctrl is held. */
  readonly ctrlKey: boolean;
  /** Alt is held. */
  readonly altKey: boolean;
  /** Meta is held. */
  readonly metaKey: boolean;
  /** An IME composition is running. */
  readonly isComposing?: boolean | undefined;
  /** The legacy key code; `229` marks a key of a composition in some browsers. */
  readonly keyCode?: number | undefined;
}

/**
 * The semantic key of a keydown on a segment. A modified key and a key of an IME composition are not ours.
 *
 * @param event - The keydown.
 * @returns The key the engine handles, or `null` (the adapter then does nothing and prevents nothing).
 */
export function getSegmentedFieldKey(event: SegmentedFieldKeyEvent): SegmentedFieldKey | null {
  if (event.isComposing === true || event.keyCode === 229) return null;
  if (event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return null;
  return Object.hasOwn(segmentedFieldKeymap, event.key) ? (event.key as SegmentedFieldKey) : null;
}
