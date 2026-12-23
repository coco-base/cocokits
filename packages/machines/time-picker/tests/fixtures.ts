import {
  createTimePickerState,
  getTimePickerProps,
  transitionTimePicker,
  type TimePickerEvent,
  type TimePickerParts,
  type TimePickerProps,
  type TimePickerState,
  type TimePickerTracked,
  type TimePickerTransition,
} from '../index';

/** The clock the adapter would pass: 5 December 2026, 10:00. */
export const TODAY: Date = new Date(2026, 11, 5, 10, 0, 0);

export const event: Event = new Event('x');

/** A closed picker for `en-US`, or the given props. */
export function picker(props: Partial<TimePickerProps> = {}, tracked: TimePickerTracked = {}): TimePickerState {
  return createTimePickerState({ locale: 'en-US', value: null, generatedId: 'tp', today: TODAY, ...props }, tracked);
}

/** An open picker. */
export const opened = (props: Partial<TimePickerProps> = {}, tracked: TimePickerTracked = {}): TimePickerState =>
  picker(props, { open: true, mounted: true, ...tracked });

export const run = (state: TimePickerState, sent: TimePickerEvent): TimePickerTransition | null =>
  transitionTimePicker(state, sent);

/** A value that the test knows is there. */
export function must<T>(value: T | undefined): T {
  if (value === undefined) throw new Error('expected a value');
  return value;
}

/** The parts of a state; `send` collects the events. */
export function partsOf(state: TimePickerState): { parts: TimePickerParts; sent: TimePickerEvent[] } {
  const sent: TimePickerEvent[] = [];
  return { parts: getTimePickerProps(state, (sentEvent) => sent.push(sentEvent)), sent };
}

export interface KeyInit {
  ctrlKey?: boolean;
  altKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  isComposing?: boolean;
}

/** A keydown for the node environment, which has no KeyboardEvent. */
export function key(keyName: string, init: KeyInit = {}): KeyboardEvent {
  const created = new Event('keydown', { cancelable: true });
  return Object.assign(created, {
    key: keyName,
    isComposing: false,
    ctrlKey: false,
    altKey: false,
    metaKey: false,
    shiftKey: false,
    ...init,
  }) as unknown as KeyboardEvent;
}

/** What a test reads after the picker acted. */
export interface Outcome {
  readonly open: boolean;
  readonly highlighted: string | undefined;
  readonly defaultPrevented: boolean;
}

/** The state after a transition, as an adapter would keep it. */
export function outcomeOf(
  state: TimePickerState,
  sent: readonly TimePickerEvent[],
  defaultPrevented: boolean,
): Outcome {
  let { open, highlighted } = state;
  for (const entry of sent) {
    const next = transitionTimePicker({ ...state, open, highlighted }, entry);
    if (next?.open) open = next.open.open;
    if (next?.highlight !== undefined) highlighted = next.highlight ?? undefined;
  }
  return { open, highlighted, defaultPrevented };
}

/** A key on the trigger, or on a segment, through the handlers of the parts. */
export function pressKey(
  state: TimePickerState,
  keyName: string,
  init: KeyInit = {},
  on: 'trigger' | 'segment' = 'trigger',
): Outcome {
  const { parts, sent } = partsOf(state);
  const down = key(keyName, init);
  if (on === 'trigger') parts.trigger.onKeyDown(down);
  else parts.segmentKeyDown(down);
  return outcomeOf(state, sent, down.defaultPrevented);
}
