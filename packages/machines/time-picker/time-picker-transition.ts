import { createTime, withTimePart, type Time } from '@cocokits/cdk/date';
import { isSelectItemVisible } from '../select';
import { getListState, startHighlight } from './time-picker-state';
import type {
  TimePickerEvent,
  TimePickerInitialHighlight,
  TimePickerOpenReason,
  TimePickerState,
  TimePickerTransition,
} from './time-picker.types';

type Dismiss = Extract<TimePickerEvent, { type: 'LIST.DISMISS' }>;
type Item = TimePickerState['items'][number];

const interactive = (state: TimePickerState): boolean =>
  state.context.disabled !== true && state.context.readOnly !== true;

const findItem = (state: TimePickerState, key: string | undefined): Item | undefined =>
  state.listItems().find((candidate) => candidate.key === key);

function opened(state: TimePickerState, initial: TimePickerInitialHighlight): TimePickerTransition {
  return {
    open: { open: true, reason: 'trigger' },
    highlight: startHighlight(state, initial),
    reveal: true,
  };
}

/** Opens by a press or a key. A disabled or read-only picker never opens, nor one with no option. */
function openList(state: TimePickerState, initial: TimePickerInitialHighlight): TimePickerTransition | null {
  if (state.open || !interactive(state) || state.listItems().length === 0) return null;
  return opened(state, initial);
}

/** A close without a choice: the value stays and the highlight goes. */
const closedBy = (reason: TimePickerOpenReason): TimePickerTransition => ({
  open: { open: false, reason },
  highlight: null,
});

/**
 * The value a choice writes: the units the granularity shows come from the option, the units below it stay as they
 * are in the value (zero from `null`) and so do the milliseconds. The day is the value's, else today.
 */
function chosenValue(state: TimePickerState, time: Time): Date {
  const { value } = state.segments;
  const { granularity } = state;
  const kept = createTime(
    time.hour,
    granularity === 'hour' ? (value?.getMinutes() ?? 0) : time.minute,
    granularity === 'second' ? time.second : (value?.getSeconds() ?? 0),
    value?.getMilliseconds() ?? 0,
  );
  return withTimePart(value ?? state.today, kept);
}

/** Chooses one option and closes. The value is part of the result only when it changed. */
function choose(state: TimePickerState, item: Item | undefined): TimePickerTransition | null {
  if (!state.open || item === undefined || item.disabled === true) return null;
  const next = chosenValue(state, item.value);
  const changed = state.segments.value?.getTime() !== next.getTime();
  return { ...closedBy('select'), chosen: next, ...(changed ? { value: next } : {}) };
}

/** Enter, Space or Alt+ArrowUp: chooses the highlighted option; with no highlight it only closes. */
function chooseHighlighted(state: TimePickerState): TimePickerTransition | null {
  const item = findItem(state, state.highlighted);
  if (item !== undefined) return choose(state, item);
  return state.open ? closedBy('blur') : null;
}

/** Alt+ArrowDown on a segment: opens the list if closed and moves focus to the trigger. */
function openFromSegment(state: TimePickerState): TimePickerTransition | null {
  if (!interactive(state) || state.listItems().length === 0) return null;
  return state.open ? { focus: 'trigger' } : { ...opened(state, 'selected'), focus: 'trigger' };
}

function pointerMove(state: TimePickerState, key: string): TimePickerTransition | null {
  const item = findItem(state, key);
  return state.open &&
    item !== undefined &&
    item.disabled !== true &&
    isSelectItemVisible(getListState(state), item) &&
    key !== state.highlighted
    ? { highlight: key }
    : null;
}

/** The open model was written from outside: the highlight follows it; a picker that cannot open refuses. */
function sync(state: TimePickerState, open: boolean): TimePickerTransition | null {
  if (!open) return state.highlighted === undefined ? null : { highlight: null };
  if (!interactive(state) || state.listItems().length === 0) return closedBy('trigger');
  return { highlight: startHighlight(state, 'selected'), reveal: true };
}

/** The value changed: while open the highlight follows it. */
function followValue(state: TimePickerState): TimePickerTransition | null {
  return state.open ? { highlight: startHighlight(state, 'selected'), reveal: true } : null;
}

function dismiss(state: TimePickerState, event: Dismiss): TimePickerTransition | null {
  return state.open ? closedBy(event.reason) : null;
}

/**
 * Decides what the adapter does after an event: the open change, the highlighted option, whether to scroll it into
 * view, the value to write and where focus goes. Pure: it reads the state and nothing else (the clock is
 * `state.today`).
 *
 * - A press or a key on the trigger, or Alt+ArrowDown on a segment, opens the list with the highlight on the
 *   selected option (else the first enabled one); a disabled or read-only picker never opens, nor one with no option.
 *   Alt+ArrowDown on a segment also moves focus to the trigger.
 * - A choice writes the units the granularity shows and keeps the units below it, closes the list and reports the
 *   value after the choice; the value is left out of the result when it did not change.
 * - A close without a choice (Escape, Tab, an outside press, a press on the trigger) never changes the value.
 * - `VALUE.SYNC` while open moves the highlight to the option equal to the new value, else to the first enabled one,
 *   and reveals it. The adapter sends it with the state built from the new value.
 *
 * @param state - The state, from `createTimePickerState`.
 * @param event - The event a handler sent.
 * @returns What to do, or `null` when nothing changes.
 */
export function transitionTimePicker(state: TimePickerState, event: TimePickerEvent): TimePickerTransition | null {
  switch (event.type) {
    case 'TRIGGER.CLICK':
      return state.open ? closedBy('trigger') : openList(state, 'selected');
    case 'TRIGGER.OPEN':
      return openList(state, event.initial);
    case 'SEGMENT.OPEN':
      return openFromSegment(state);
    case 'OPEN.SYNC':
      return sync(state, event.open);
    case 'VALUE.SYNC':
      return followValue(state);
    case 'LIST.MOVE':
      return state.open ? { highlight: event.key, reveal: true } : null;
    case 'OPTION.POINTER_MOVE':
      return pointerMove(state, event.key);
    case 'OPTION.CLICK':
      return choose(state, findItem(state, event.key));
    case 'LIST.CHOOSE':
      return chooseHighlighted(state);
    case 'LIST.DISMISS':
      return dismiss(state, event);
  }
}
