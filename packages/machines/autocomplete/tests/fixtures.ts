import { vi, type Mock } from 'vitest';
import type { SelectItem } from '../../select';
import {
  createAutocompleteState,
  getAutocompleteProps,
  transitionAutocomplete,
  type AutocompleteEvent,
  type AutocompleteState,
  type AutocompleteTransition,
} from '../index';

export const event: Event = new Event('x');

export const cake = { key: 'cake', value: 'Cake' };
export const pizza = { key: 'pizza', value: 'Pizza', disabled: true };
export const burger = { key: 'burger', value: 'Burger' };
export const carrot = { key: 'carrot', value: 'Carrot' };
export const items: SelectItem[] = [cake, pizza, burger, carrot];

type Init = Partial<AutocompleteState>;

/** A closed single Autocomplete; the filter is on, the text is the label of the value. */
export const closed = (over: Init = {}): AutocompleteState =>
  createAutocompleteState({ id: 'a1', open: false, items, ...over });

export const opened = (over: Init = {}): AutocompleteState => closed({ open: true, ...over });

/** The transition of one event, for `expect`. */
export const run = (state: AutocompleteState, sent: AutocompleteEvent): AutocompleteTransition | null =>
  transitionAutocomplete(state, sent);

export const dataKeys = (props: object): string[] =>
  Object.entries(props)
    .filter(([name, value]) => name.startsWith('data-') && value !== undefined)
    .map(([name]) => name)
    .sort();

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

export interface KeyRun {
  send: Mock<(sent: AutocompleteEvent) => void>;
  event: KeyboardEvent;
  sent: AutocompleteEvent | undefined;
}

export function keyOn(state: AutocompleteState, keyName: string, init: KeyInit = {}): KeyRun {
  const send = vi.fn<(sent: AutocompleteEvent) => void>();
  const pressed = key(keyName, init);
  getAutocompleteProps(state, send).input.onKeyDown(pressed);
  return { send, event: pressed, sent: send.mock.calls[0]?.[0] };
}
