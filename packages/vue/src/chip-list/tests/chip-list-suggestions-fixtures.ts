import { screen } from '@testing-library/vue';
import { h, ref, type Component, type VNode } from 'vue';
import {
  AutocompleteContent,
  AutocompleteItem,
  AutocompleteItemIndicator,
  AutocompleteItemText,
  AutocompleteRoot,
} from '../../autocomplete';
import { ChipList, type ChipListEntry } from '../index';

export { stubOverlayBrowser } from '../../internal/tests/stub-overlay-browser';

/** Returns the value, or fails the test when it is missing. */
export function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Expected a value.');
  return value;
}

/** Resolves after the next task. */
export const nextTask = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

/** The text box of a hosted list: the only combobox. */
export const box = (): HTMLInputElement => screen.getByRole<HTMLInputElement>('combobox');

/** The option with this name. */
export const option = (name: string): HTMLElement => screen.getByRole('option', { name });

/** `AutocompleteRoot` for the generic SFC: `h()` cannot infer it. */
const Root = AutocompleteRoot as Component;
const Item = AutocompleteItem as Component;

/** The list of the criterion 19 table: Apple, Apricot, Banana. */
export function fruits(): VNode {
  return h(AutocompleteContent, null, () =>
    ['Apple', 'Apricot', 'Banana'].map((fruit) =>
      h(Item, { key: fruit, value: fruit }, () => [
        h(AutocompleteItemIndicator),
        h(AutocompleteItemText, null, () => fruit),
      ]),
    ),
  );
}

/** What a hosted list needs. */
export interface HostedOptions {
  /** The start entries. */
  readonly initial?: readonly ChipListEntry[];
  /** Receives every `update:modelValue`. */
  readonly seen?: ChipListEntry[][];
  /** Props of the AutocompleteRoot, such as a bound `modelValue`. */
  readonly root?: Record<string, unknown>;
  /** Replaces the chip list, to stand it inside a field. */
  readonly wrap?: (list: VNode) => VNode;
}

/** A ChipList inside an AutocompleteRoot, the parent holding its value and taking every change. */
export function hosted(listProps: Record<string, unknown> = {}, options: HostedOptions = {}): () => VNode[] {
  const { initial = [], seen, root, wrap } = options;
  const values = ref<ChipListEntry[]>([...initial]);
  return () => {
    const list = h(ChipList, {
      'aria-label': 'Fruits',
      ...listProps,
      modelValue: values.value,
      'onUpdate:modelValue': (next: ChipListEntry[]) => {
        values.value = next;
        seen?.push(next);
      },
    });
    return [h(Root, root ?? {}, () => [wrap ? wrap(list) : list, fruits()]), h('button', null, 'after')];
  };
}
