// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { memo, StrictMode, useState, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Chip, type ChipProps } from '../../chip';
import { ChipList, type ChipListItem } from '../index';

beforeEach(() => {
  // The list has another number of chips than values for a moment.
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const items: readonly ChipListItem[] = [
  { value: 'Pizza', selected: true },
  { value: 'Pasta', selected: false },
  { value: 'Soup', selected: true },
];
const pressed = (name: string): string | null => screen.getByRole('button', { name }).getAttribute('aria-pressed');

let setFirstShown: (isShown: boolean) => void = () => undefined;
/** A chip of the author that comes and goes by itself, so no other chip renders with it. */
const First = memo(function First({ startsShown, ...props }: ChipProps & { readonly startsShown: boolean }) {
  const [isShown, setShown] = useState(startsShown);
  setFirstShown = setShown;
  return isShown ? <Chip {...props} /> : null;
});

const view = (value: readonly ChipListItem[], isFirstShown: boolean, chips: readonly ChipListItem[]): ReactElement => (
  <StrictMode>
    <ChipList<ChipListItem> aria-label="Dishes" value={value}>
      {chips.map((chip) =>
        chip.value === 'Pizza' ? (
          <First key="Pizza" startsShown={isFirstShown} defaultSelected>
            Pizza
          </First>
        ) : (
          <Chip key={chip.value} defaultSelected={chip.selected}>
            {chip.value}
          </Chip>
        ),
      )}
    </ChipList>
  </StrictMode>
);

describe('a written chip reads its own entry', () => {
  it('when the parent removes a chip before it later than the entry', () => {
    const { rerender } = render(view(items, true, items));
    rerender(view(items.slice(1), true, items));
    rerender(view(items.slice(1), true, items.slice(1)));
    expect([pressed('Pasta'), pressed('Soup')]).toEqual(['false', 'true']);
  });

  it('when a chip before it goes by itself later than the entry', () => {
    const { rerender } = render(view(items, true, items));
    rerender(view(items.slice(1), true, items));
    act(() => {
      setFirstShown(false);
    });
    expect([pressed('Pasta'), pressed('Soup')]).toEqual(['false', 'true']);
  });

  it('when a chip before it comes by itself later than the entry', () => {
    render(view(items, false, items));
    act(() => {
      setFirstShown(true);
    });
    expect([pressed('Pizza'), pressed('Pasta'), pressed('Soup')]).toEqual(['true', 'false', 'true']);
  });
});
