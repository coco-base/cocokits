import { resolveSelectMoveTarget } from '../select';
import { getListState } from './time-picker-state';
import type { TimePickerEvent, TimePickerKeyBinding, TimePickerState } from './time-picker.types';

/**
 * The handled keys of the trigger, as data. The meta keyboard table has one row for each `row`. Vertical keys never
 * flip with the direction, so the keymap has no `dir`.
 */
export const timePickerKeymap: readonly TimePickerKeyBinding[] = [
  {
    keys: ['ArrowDown'],
    when: 'closed',
    alt: 'either',
    intent: 'open-selected',
    row: 'ArrowDown, Alt+ArrowDown, Enter, Space',
  },
  {
    keys: ['Enter', ' '],
    when: 'closed',
    alt: 'no',
    intent: 'open-selected',
    row: 'ArrowDown, Alt+ArrowDown, Enter, Space',
  },
  { keys: ['ArrowUp', 'Home'], when: 'closed', alt: 'no', intent: 'open-first', row: 'ArrowUp, Home' },
  { keys: ['End'], when: 'closed', alt: 'no', intent: 'open-last', row: 'End' },
  { keys: ['ArrowDown', 'ArrowUp'], when: 'open', alt: 'no', intent: 'move', row: 'ArrowDown / ArrowUp' },
  { keys: ['Home', 'End'], when: 'open', alt: 'no', intent: 'move', row: 'Home / End' },
  { keys: ['PageDown', 'PageUp'], when: 'open', alt: 'no', intent: 'move', row: 'PageDown / PageUp' },
  { keys: ['Enter', ' '], when: 'open', alt: 'no', intent: 'choose', row: 'Enter, Space, Alt+ArrowUp' },
  { keys: ['ArrowUp'], when: 'open', alt: 'yes', intent: 'choose', row: 'Enter, Space, Alt+ArrowUp' },
  { keys: ['Tab'], when: 'open', alt: 'no', intent: 'tab', row: 'Tab, Shift+Tab' },
  { keys: ['Escape'], when: 'open', alt: 'no', intent: 'escape', row: 'Escape' },
];

const interactive = (state: TimePickerState): boolean =>
  state.context.disabled !== true && state.context.readOnly !== true;

/** What a key stands for: the event to send (if any) and whether the key's default action must be stopped. */
interface KeyResult {
  readonly send: TimePickerEvent | null;
  readonly prevent: boolean;
}

function find(state: TimePickerState, event: KeyboardEvent): TimePickerKeyBinding | undefined {
  const phase = state.open ? 'open' : 'closed';
  return timePickerKeymap.find(
    (binding) =>
      binding.when === phase &&
      binding.keys.includes(event.key) &&
      (binding.alt === 'either' || (binding.alt === 'yes') === event.altKey),
  );
}

function moved(state: TimePickerState, event: KeyboardEvent): KeyResult {
  const key = resolveSelectMoveTarget(getListState(state), event.key);
  return {
    send: key === undefined || key === state.highlighted ? null : { type: 'LIST.MOVE', key, event },
    prevent: true,
  };
}

type KeyAction = (state: TimePickerState, event: KeyboardEvent) => KeyResult;

/** One action per intent of the keymap. Tab is left to the browser (`prevent: false`). */
const actions: Record<TimePickerKeyBinding['intent'], KeyAction> = {
  'open-selected': (_state, event) => ({ send: { type: 'TRIGGER.OPEN', initial: 'selected', event }, prevent: true }),
  'open-first': (_state, event) => ({ send: { type: 'TRIGGER.OPEN', initial: 'first', event }, prevent: true }),
  'open-last': (_state, event) => ({ send: { type: 'TRIGGER.OPEN', initial: 'last', event }, prevent: true }),
  move: moved,
  choose: (_state, event) => ({ send: { type: 'LIST.CHOOSE', event }, prevent: true }),
  tab: (_state, event) => ({ send: { type: 'LIST.DISMISS', reason: 'blur', event }, prevent: false }),
  escape: (_state, event) => ({ send: { type: 'LIST.DISMISS', reason: 'escape', event }, prevent: true }),
};

/**
 * Builds the `keydown` handler of the trigger. A key the picker does not handle is left alone, as is a vetoed,
 * composing, Ctrl or Meta key, and every key while the picker is disabled or read-only. Escape while closed is left
 * alone, so a dialog around the picker closes.
 *
 * @param state - The state of the picker.
 * @param send - Receives the event the key stands for.
 * @returns The handler.
 */
export function createTimePickerKeyDown(
  state: TimePickerState,
  send: (event: TimePickerEvent) => void,
): (event: KeyboardEvent) => void {
  return (event) => {
    if (!interactive(state) || event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey) return;
    if (event.shiftKey && event.key.length > 1 && event.key !== 'Tab') return;
    const binding = find(state, event);
    if (binding === undefined) return;
    const result = actions[binding.intent](state, event);
    if (result.prevent) event.preventDefault();
    if (result.send) send(result.send);
  };
}

/**
 * Builds the key hook of the segments, which runs before the segment engine acts. It takes two keys: Alt+ArrowDown
 * opens the list and moves focus to the trigger (the unit does not change), and Escape while open closes it. Every
 * other key is the engine's, whether the list is open or closed.
 *
 * @param state - The state of the picker.
 * @param send - Receives the event the key stands for.
 * @returns The hook: `true` when the block took the key (the default is prevented and the engine gets no event).
 */
export function createTimePickerSegmentKeyDown(
  state: TimePickerState,
  send: (event: TimePickerEvent) => void,
): (event: KeyboardEvent) => boolean {
  return (event) => {
    if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.shiftKey) return false;
    if (event.key === 'ArrowDown' && event.altKey && interactive(state)) {
      event.preventDefault();
      send({ type: 'SEGMENT.OPEN', event });
      return true;
    }
    if (event.key === 'Escape' && !event.altKey && state.open) {
      event.preventDefault();
      send({ type: 'LIST.DISMISS', reason: 'escape', event });
      return true;
    }
    return false;
  };
}
