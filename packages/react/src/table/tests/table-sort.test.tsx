// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { TableSort } from '../index';
import { Example, sortFacts } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const name = (): HTMLElement => screen.getByRole('button', { name: 'Name' });
const total = (): HTMLElement => screen.getByRole('button', { name: 'Total' });

describe('Table sort', () => {
  it('sets aria-sort and data-sort-direction on the sorted header cell only, and clears on the third click', async () => {
    render(<Example />);
    expect(sortFacts()).toEqual(['null/null', 'null/null', 'null/null']);
    await userEvent.click(name());
    expect(sortFacts()).toEqual(['ascending/ascending', 'null/null', 'null/null']);
    await userEvent.click(name());
    expect(sortFacts()).toEqual(['descending/descending', 'null/null', 'null/null']);
    await userEvent.click(name());
    expect(sortFacts()).toEqual(['null/null', 'null/null', 'null/null']);
  });

  it('moves the sort to another column and writes the direction on the trigger and its indicator', async () => {
    render(<Example />);
    await userEvent.click(name());
    await userEvent.click(total());
    expect(sortFacts()).toEqual(['null/null', 'ascending/ascending', 'null/null']);
    expect(total().getAttribute('data-sort-direction')).toBe('ascending');
    expect(total().querySelector('.cck-table__sort-indicator')?.getAttribute('data-sort-direction')).toBe('ascending');
    expect(name().hasAttribute('data-sort-direction')).toBe(false);
  });

  it('ends on the start direction with sortDisableClear, and starts descending with sortStart', async () => {
    render(<Example sortDisableClear sortStart="descending" />);
    await userEvent.click(name());
    expect(sortFacts()[0]).toBe('descending/descending');
    await userEvent.click(name());
    expect(sortFacts()[0]).toBe('ascending/ascending');
    await userEvent.click(name());
    expect(sortFacts()[0]).toBe('descending/descending');
  });

  it('does nothing for a disabled trigger', async () => {
    const onSortChange = vi.fn();
    render(<Example sortDisabled onSortChange={onSortChange} />);
    await userEvent.click(total());
    expect(onSortChange).not.toHaveBeenCalled();
    expect(sortFacts()).toEqual(['null/null', 'null/null', 'null/null']);
  });

  it('reports the new value with the reason user, and null after a clear', async () => {
    const onSortChange = vi.fn();
    render(<Example onSortChange={onSortChange} />);
    await userEvent.click(name());
    await userEvent.click(name());
    await userEvent.click(name());
    const calls = onSortChange.mock.calls as [TableSort | null, { reason: string; event: Event }][];
    expect(calls.map(([sort]) => sort)).toEqual([
      { column: 'name', direction: 'ascending' },
      { column: 'name', direction: 'descending' },
      null,
    ]);
    expect(calls[0]?.[1].reason).toBe('user');
    expect(calls[0]?.[1].event).toBeInstanceOf(Event);
  });

  it('renders a start sort on the first render and follows the parent without reporting', async () => {
    const onSortChange = vi.fn();
    function Parent(): React.ReactElement {
      const [sort, setSort] = useState<TableSort | null>({ column: 'total', direction: 'descending' });
      return (
        <>
          <button
            onClick={() => {
              setSort({ column: 'name', direction: 'ascending' });
            }}
          >
            set
          </button>
          <button
            onClick={() => {
              setSort(null);
            }}
          >
            clear
          </button>
          <Example sort={sort} onSortChange={onSortChange} />
        </>
      );
    }
    render(<Parent />);
    expect(sortFacts()).toEqual(['null/null', 'descending/descending', 'null/null']);
    await userEvent.click(screen.getByRole('button', { name: 'set' }));
    expect(sortFacts()).toEqual(['ascending/ascending', 'null/null', 'null/null']);
    await userEvent.click(screen.getByRole('button', { name: 'clear' }));
    expect(sortFacts()).toEqual(['null/null', 'null/null', 'null/null']);
    expect(onSortChange).not.toHaveBeenCalled();
  });

  it('keeps the old value while a controlled parent does not update it', async () => {
    const onSortChange = vi.fn();
    render(<Example sort={null} onSortChange={onSortChange} />);
    await userEvent.click(name());
    expect(onSortChange).toHaveBeenCalledTimes(1);
    expect(sortFacts()).toEqual(['null/null', 'null/null', 'null/null']);
  });

  it('starts from defaultSort', () => {
    render(<Example defaultSort={{ column: 'name', direction: 'descending' }} />);
    expect(sortFacts()[0]).toBe('descending/descending');
  });
});
