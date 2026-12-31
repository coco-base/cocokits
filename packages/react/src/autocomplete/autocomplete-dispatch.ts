import type { AutocompleteEvent, AutocompleteTransition } from '@cocokits/machines/autocomplete';
import type { AutocompleteModel, AutocompleteModelValue } from './use-autocomplete-model';

/** What {@link applyAutocompleteTransition} changes besides the model. */
export interface AutocompleteTransitionEffects<T> {
  /** The user changed the value: the Autocomplete is dirty and a blocked submit is cleared. */
  readonly changed: (value: AutocompleteModelValue<T>) => void;
  /** Starts the highlight when the options have mounted: the list was opened by this event. */
  readonly begin: (event: AutocompleteEvent) => void;
  /** Sets the highlight; `undefined` clears it. */
  readonly highlight: (key: string | undefined) => void;
  /** Scrolls the highlighted option into view. */
  readonly reveal: () => void;
  /** Sets the text typed since the list opened. */
  readonly query: (text: string) => void;
  /** Sets the typed texts among the values. */
  readonly typed: (texts: readonly string[]) => void;
  /** Moves the DOM focus into the input. */
  readonly focus: () => void;
}

/**
 * Applies what the machine decided: the value, the text and the open state through the model (each reports its change
 * callback once, and only when it differs), then the highlight, the scroll, the query and the focus.
 *
 * @param next - The transition the machine returned.
 * @param event - The event that caused it.
 * @param wasOpen - Whether the list was open before the event.
 * @param model - The value, the text and the open state.
 * @param effects - The view effects.
 */
export function applyAutocompleteTransition<T>(
  next: AutocompleteTransition<T | null>,
  event: AutocompleteEvent,
  wasOpen: boolean,
  model: AutocompleteModel<T>,
  effects: AutocompleteTransitionEffects<T>,
): void {
  const source = 'event' in event ? event.event : null;
  if (next.value !== undefined && next.valueReason !== undefined) {
    const value = next.value as AutocompleteModelValue<T>;
    effects.changed(value);
    model.setValue(value, { reason: next.valueReason, event: source });
  }
  if (next.inputValue !== undefined) model.setText(next.inputValue);
  if (next.open) {
    model.setOpen(next.open.open);
    if (next.open.open && !wasOpen) effects.begin(event);
  }
  if (next.highlight !== undefined) effects.highlight(next.highlight ?? undefined);
  if (next.reveal) effects.reveal();
  if (next.query !== undefined) effects.query(next.query);
  if (next.typed !== undefined) effects.typed(next.typed);
  if (next.focus === 'input') effects.focus();
}
