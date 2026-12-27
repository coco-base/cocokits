// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { TableChangeDetails } from '../index';
import { Example } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const triggers = (): HTMLElement[] => screen.getAllByRole('button', { name: 'Toggle details' });
const expanded = (): (string | null)[] => triggers().map((trigger) => trigger.getAttribute('aria-expanded'));

describe('Table expandMode', () => {
  it('closes the open row when another opens, with one change event of the new list', async () => {
    const onExpandedKeysChange = vi.fn<(keys: readonly string[], details: TableChangeDetails) => void>();
    render(<Example expandMode="single" onExpandedKeysChange={onExpandedKeysChange} />);
    await userEvent.click(triggers()[0]);
    await userEvent.click(triggers()[1]);
    expect(expanded()).toEqual(['false', 'true']);
    expect(document.getElementById(triggers()[0].getAttribute('aria-controls') ?? '')?.hasAttribute('hidden')).toBe(
      true,
    );
    expect(onExpandedKeysChange).toHaveBeenCalledTimes(2);
    expect(onExpandedKeysChange.mock.calls[1]?.[0]).toEqual(['b']);
    await userEvent.click(triggers()[1]);
    expect(onExpandedKeysChange.mock.calls[2]?.[0]).toEqual([]);
  });

  it('keeps every opened row with multiple, the default', async () => {
    render(<Example />);
    await userEvent.click(triggers()[0]);
    await userEvent.click(triggers()[1]);
    expect(expanded()).toEqual(['true', 'true']);
  });

  it('shows a list the parent sets as given, also with single', () => {
    render(<Example expandMode="single" expandedKeys={['a', 'b']} />);
    expect(expanded()).toEqual(['true', 'true']);
  });
});

describe('Table row index', () => {
  it('writes data-parity from index and no attribute named index', () => {
    render(<Example secondRow={{ index: 1 }} />);
    const rows = Array.from(document.querySelectorAll('.cck-table__row'));
    expect(rows.map((row) => row.getAttribute('data-parity'))).toEqual([null, 'odd']);
    expect(rows.some((row) => row.hasAttribute('index'))).toBe(false);
  });

  it.each([
    { index: 0, parity: 'even' },
    { index: 1, parity: 'odd' },
    { index: 2, parity: 'even' },
  ])('index $index gives $parity', ({ index, parity }) => {
    render(<Example secondRow={{ index }} />);
    expect(document.querySelectorAll('.cck-table__row')[1].getAttribute('data-parity')).toBe(parity);
  });
});
