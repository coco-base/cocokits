import {
  afterEveryRender,
  afterRenderEffect,
  computed,
  effect,
  untracked,
  type Signal,
  type WritableSignal,
} from '@angular/core';
import { checkNameWhenAttached, sortByDomOrderOf } from '@cocokits/angular-core';
import { hasAccessibleName } from '@cocokits/utils';
import type { AutocompleteLink, AutocompleteOptionRegistration } from './autocomplete-types';

/** The link a panel keeps to the input that owns it. @internal */
export interface AutocompletePanelLink {
  readonly _link: WritableSignal<AutocompleteLink | null>;
}

/** What the registry of a panel gives the helpers. @internal */
export interface AutocompleteRegistry {
  readonly _options: WritableSignal<readonly AutocompleteOptionRegistration[]>;
  readonly _labelVersion: WritableSignal<number>;
}

/**
 * Keeps the options of a panel in document order and tells the panel when the text of an option changed.
 * Options registered late (an `@if`, a keyed `@for`) are in creation order; in the document they have an order.
 * The text of an option is read from the document, so a change of it asks for a new render of the labels.
 * Call it in an injection context.
 *
 * @param panel - The panel of the input.
 * @param mounted - Whether the list is in the document.
 * @internal
 */
export function keepOptionsInSync(panel: Signal<AutocompleteRegistry>, mounted: Signal<boolean>): void {
  let snapshot = '';
  afterEveryRender({
    read: () => {
      const registry = untracked(panel);
      const current = untracked(registry._options);
      const labels = current.map((option) => option.label()).join('\u0000');
      if (labels !== snapshot) {
        snapshot = labels;
        registry._labelVersion.update((version) => version + 1);
      }
      if (!mounted()) return;
      const sorted = sortByDomOrderOf(current, (option) => option.element);
      if (sorted.some((option, index) => option !== current[index])) registry._options.set(sorted);
    },
  });
}

/**
 * Scrolls the highlighted option into view at the nearest edge after a keyboard move or an open. An open waits
 * until the list is placed: before that it has no scroll box to move. Call it in an injection context.
 *
 * @param tick - Bumped for each request to reveal.
 * @param placement - Where the list is placed, or `null` before that.
 * @param highlighted - The key of the highlighted option.
 * @param options - The registered options.
 * @internal
 */
export function revealHighlighted(
  tick: Signal<number>,
  placement: Signal<object | null>,
  highlighted: Signal<string | undefined>,
  options: Signal<readonly AutocompleteOptionRegistration[]>,
): void {
  const placed = computed(() => placement() !== null);
  afterRenderEffect({
    write: () => {
      tick();
      if (!placed()) return;
      untracked(() => {
        const key = highlighted();
        options()
          .find((option) => option.key === key)
          ?.element.scrollIntoView({ block: 'nearest' });
      });
    },
  });
}

/**
 * Links the panel to the input that owns it: the panel reads the props and the form inputs from the link. The link
 * ends when the input goes away. Call it in an injection context.
 *
 * @param panel - The panel of the input, from the `[cckAutocomplete]` binding.
 * @param link - What the panel needs from the input.
 * @internal
 */
export function linkPanel(panel: Signal<AutocompletePanelLink>, link: AutocompleteLink): void {
  effect((onCleanup) => {
    const current = panel();
    current._link.set(link);
    onCleanup(() => {
      current._link.update((candidate) => (candidate === link ? null : candidate));
    });
  });
}

/**
 * Warns in development about an input without an accessible name. Call it in an injection context.
 *
 * @param element - The input.
 * @internal
 */
export function warnWithoutName(element: HTMLElement): void {
  checkNameWhenAttached(
    () => element,
    (input) => {
      if (hasAccessibleName(input)) return;
      console.warn(
        'CocoKits: an Autocomplete has no accessible name. Add a <label cckLabel> with text to its form field, ' +
          'or an aria-label, or an aria-labelledby that points to an element with text, to the input.',
      );
    },
  );
}

/**
 * Writes each change of the text into the `inputValue` model: an outside change of the value moves both. Call it in an
 * injection context.
 *
 * @param text - The text of the input.
 * @param inputValue - The model.
 * @internal
 */
export function keepTextTold(text: Signal<string>, inputValue: WritableSignal<string>): void {
  effect(() => {
    const next = text();
    untracked(() => {
      if (inputValue() !== next) inputValue.set(next);
    });
  });
}

/**
 * The enabled option whose form text equals the text the browser autofilled. Without one the write is undone.
 *
 * @param options - The registered options.
 * @param input - The hidden input the browser wrote into.
 * @param current - The text the hidden input had before.
 * @param toString - `itemToStringValue`.
 * @returns The registration, or `undefined`.
 * @internal
 */
export function takeAutofill(
  options: readonly AutocompleteOptionRegistration[],
  input: HTMLInputElement,
  current: string,
  toString: (value: never) => string,
): AutocompleteOptionRegistration | undefined {
  const match = options.find((option) => {
    const value = option.value();
    return !option.disabled() && value != null && toString(value as never) === input.value;
  });
  if (!match) input.value = current;
  return match;
}
