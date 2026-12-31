import { resolveSelectMoveTarget } from '../select';
import type { AutocompleteEvent, AutocompleteKeyBinding, AutocompleteState } from './autocomplete.types';

/**
 * The handled keys, as data. The meta keyboard table has one row for each `row`. Vertical keys never flip with the
 * direction, so the keymap has no `dir`. Every other key edits the text and is never taken.
 */
export const autocompleteKeymap: readonly AutocompleteKeyBinding[] = [
  { keys: ['ArrowDown'], when: 'closed', alt: 'no', intent: 'open-selected-or-first', row: 'ArrowDown' },
  { keys: ['ArrowUp'], when: 'closed', alt: 'no', intent: 'open-selected-or-last', row: 'ArrowUp' },
  { keys: ['ArrowDown'], when: 'closed', alt: 'yes', intent: 'open-none', row: 'Alt+ArrowDown' },
  { keys: ['ArrowDown', 'ArrowUp'], when: 'open', alt: 'no', intent: 'step', row: 'ArrowDown / ArrowUp' },
  { keys: ['Enter'], when: 'open', alt: 'no', intent: 'choose', row: 'Enter' },
  { keys: ['Escape'], when: 'open', alt: 'no', intent: 'close', row: 'Escape' },
  { keys: ['ArrowUp'], when: 'open', alt: 'yes', intent: 'close', row: 'Alt+ArrowUp' },
  { keys: ['Tab'], when: 'open', alt: 'no', intent: 'tab', row: 'Tab, Shift+Tab' },
];

const find = (open: boolean, event: KeyboardEvent): AutocompleteKeyBinding | undefined =>
  autocompleteKeymap.find(
    (binding) =>
      (binding.when === 'open') === open &&
      binding.keys.includes(event.key) &&
      (binding.alt === 'yes') === event.altKey,
  );

/** What a key stands for: the event to send, whether its default action is stopped, whether it propagates on. */
interface KeyResult {
  readonly send: AutocompleteEvent | null;
  readonly prevent: boolean;
  readonly stop?: boolean;
}

/**
 * Enter with no highlight does what leaving the input does, and the browser submits the form after it. A text that a
 * `multiple` list takes in stops the submit, so the user can add the next one. A host takes its text itself.
 */
function acceptText(state: AutocompleteState<unknown>, event: KeyboardEvent): KeyResult | null {
  if (state.keepTextOnClose === true) return null;
  const adds = state.multiple === true && state.requireSelection !== true && state.inputValue.trim() !== '';
  return { send: { type: 'LIST.DISMISS', reason: 'blur', event }, prevent: adds };
}

function result(
  state: AutocompleteState<unknown>,
  binding: AutocompleteKeyBinding,
  event: KeyboardEvent,
): KeyResult | null {
  switch (binding.intent) {
    case 'open-selected-or-first':
      return { send: { type: 'INPUT.OPEN', initial: 'selected-or-first', event }, prevent: true };
    case 'open-selected-or-last':
      return { send: { type: 'INPUT.OPEN', initial: 'selected-or-last', event }, prevent: true };
    case 'open-none':
      return { send: { type: 'INPUT.OPEN', initial: 'none', event }, prevent: true };
    case 'step': {
      const key = resolveSelectMoveTarget(state, event.key);
      return {
        send: key === undefined || key === state.highlighted ? null : { type: 'LIST.MOVE', key, event },
        prevent: true,
      };
    }
    case 'choose':
      if (state.highlighted !== undefined) return { send: { type: 'LIST.CHOOSE', event }, prevent: true };
      return acceptText(state, event);
    case 'close':
      return { send: { type: 'LIST.DISMISS', reason: 'escape', event }, prevent: true, stop: true };
    case 'tab':
      return { send: { type: 'LIST.DISMISS', reason: 'blur', event }, prevent: false };
  }
}

/**
 * Builds the `keydown` handler of the input. A key the Autocomplete does not handle is left to the text field, as is
 * a vetoed, composing, Ctrl, Meta or Shift (except Tab) key, and every key while it is disabled or read-only.
 *
 * @param state - The state.
 * @param interactive - Whether the Autocomplete reacts: not disabled and not read-only.
 * @param send - Receives the event the key stands for.
 * @returns The handler.
 */
export function createAutocompleteKeyDown(
  state: AutocompleteState<unknown>,
  interactive: boolean,
  send: (event: AutocompleteEvent) => void,
): (event: KeyboardEvent) => void {
  return (event) => {
    if (!interactive || event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey) return;
    if (event.shiftKey && event.key !== 'Tab') return;
    const binding = find(state.open, event);
    const handled = binding ? result(state, binding, event) : null;
    if (!handled) return;
    if (handled.prevent) event.preventDefault();
    if (handled.stop === true) event.stopPropagation();
    if (handled.send) send(handled.send);
  };
}
