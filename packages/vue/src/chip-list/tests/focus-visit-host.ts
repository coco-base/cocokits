import { screen } from '@testing-library/vue';
import { h, ref, type Component, type VNode } from 'vue';
import { vi } from 'vitest';
import { AutocompleteRoot } from '../../autocomplete';
import { Chip } from '../../chip';
import { FormField } from '../../form-field';
import { settle } from '../../internal/tests/lose-focus';
import { mountView, pick } from '../../internal/tests/mount-helpers';
import { Label } from '../../label';
import { ChipList, type ChipListEntry } from '../index';

/** What a test changes about one written chip. */
export interface ChipFacts {
  readonly text: string;
  readonly removable?: boolean;
  readonly disabled?: boolean;
  /** A selectable chip has a content button. */
  readonly selected?: boolean;
}

/** One visit of a Chip list, read from outside. */
export interface VisitHost {
  /** The app sets the chips. */
  readonly setChips: (chips: readonly ChipFacts[]) => void;
  readonly onBlur: ReturnType<typeof vi.fn>;
  readonly state: () => { readonly blurs: number; readonly touched: boolean; readonly shown: boolean };
}

/** What {@link VisitHost.state} reads while the visit goes on. */
export const going = { blurs: 0, touched: false, shown: true };
/** What {@link VisitHost.state} reads after one real leave. */
export const left = { blurs: 1, touched: true, shown: false };

/** The text box, also the one of an Autocomplete. */
export const textBox = (): HTMLInputElement => pick(document.body, '.cck-chip-list input') as HTMLInputElement;

/** The remove button of the chip with this text. */
export const removeOf = (text: string): HTMLElement => screen.getByRole('button', { name: `Remove ${text}` });

/** Mounts a list with one written chip per entry in a FormField. An app keeps the chips by their text, not by position. */
export async function mountVisit(
  start: readonly ChipFacts[],
  options: { readonly isBoxDisabled?: boolean; readonly list?: Record<string, unknown> } = {},
): Promise<VisitHost> {
  const chips = ref<readonly ChipFacts[]>(start);
  const onBlur = vi.fn();
  const list = (): VNode =>
    h(
      ChipList,
      {
        ...options.list,
        modelValue: chips.value.map(({ text }) => text),
        'onUpdate:modelValue': (next: ChipListEntry[]) => {
          chips.value = chips.value.filter(({ text }) => next.includes(text));
        },
        onBlur,
      },
      () =>
        chips.value.map(({ text, removable = true, ...facts }) =>
          h(Chip, { key: text, removable, ...facts }, () => text),
        ),
    );
  mountView(() => [
    h(
      FormField,
      { 'data-testid': 'field' },
      {
        label: () => h(Label, null, () => 'Name'),
        // A disabled AutocompleteRoot disables the text box, while the list and its chips stay enabled.
        default: () => (options.isBoxDisabled ? h(AutocompleteRoot as Component, { disabled: true }, list) : list()),
      },
    ),
    h('button', { type: 'button' }, 'after'),
  ]);
  await settle();
  return {
    setChips: (next) => {
      chips.value = next;
    },
    onBlur,
    state: () => ({
      blurs: onBlur.mock.calls.length,
      touched: screen.getByTestId('field').hasAttribute('data-touched'),
      shown: document.querySelectorAll('[data-focused]').length > 0,
    }),
  };
}
