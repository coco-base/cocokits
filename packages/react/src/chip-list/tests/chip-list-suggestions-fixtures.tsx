import { screen } from '@testing-library/react';
import { useState, type ReactElement, type ReactNode } from 'react';
import { vi } from 'vitest';
import { Autocomplete } from '../../autocomplete';
import { ChipList, type ChipListChangeDetails, type ChipListEntry, type ChipListProps } from '../index';

/**
 * jsdom has no top layer and no popover: emulate `showPopover`, and `scrollIntoView`. Call it in `beforeEach`;
 * `vi.restoreAllMocks()` in `afterEach` undoes the spy.
 */
export function stubOverlay(): void {
  HTMLElement.prototype.showPopover = function (this: HTMLElement) {
    this.style.display = 'block';
  };
  Element.prototype.scrollIntoView = vi.fn();
}

/** The text box of a hosted list: the only combobox. */
export const box = (): HTMLInputElement => screen.getByRole<HTMLInputElement>('combobox');

/** The option with this name; the list is in the top layer, so it is found hidden too. */
export const option = (name: string): HTMLElement => screen.getByRole('option', { name });

/** The three fruits of the criterion 19 table. */
export function Fruits(): ReactElement {
  return (
    <Autocomplete.Content>
      {['Apple', 'Apricot', 'Banana'].map((fruit) => (
        <Autocomplete.Item key={fruit} value={fruit}>
          <Autocomplete.ItemIndicator />
          <Autocomplete.ItemText>{fruit}</Autocomplete.ItemText>
        </Autocomplete.Item>
      ))}
    </Autocomplete.Content>
  );
}

/** A change with the value it reported. */
export type Change = ChipListChangeDetails & { readonly value: readonly ChipListEntry[] };

/** A Chip list inside an Autocomplete Root, the parent holding its value and taking every change. */
export function Hosted({
  initial = [],
  seen,
  root,
  wrap,
  ...rest
}: Omit<ChipListProps, 'value' | 'onValueChange' | 'children'> & {
  readonly initial?: readonly ChipListEntry[];
  /** Receives every change. */
  readonly seen?: Change[];
  /** Props of the Root, such as a bound `value`. */
  readonly root?: Record<string, unknown>;
  /** Replaces the chip list, to stand it inside a field. */
  readonly wrap?: (list: ReactNode) => ReactNode;
}): ReactElement {
  const [value, setValue] = useState<readonly ChipListEntry[]>(initial);
  const list = (
    <ChipList
      aria-label="Fruits"
      {...rest}
      value={value}
      onValueChange={(next, details) => {
        setValue(next);
        seen?.push({ ...details, value: next });
      }}
    />
  );
  return (
    <Autocomplete.Root {...root}>
      {wrap ? wrap(list) : list}
      <Fruits />
    </Autocomplete.Root>
  );
}
