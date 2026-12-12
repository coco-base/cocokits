// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mountView, tableView } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const triggers = (): HTMLElement[] => screen.getAllByRole('button', { name: 'Toggle details' });
const expanded = (): (string | null)[] => triggers().map((trigger) => trigger.getAttribute('aria-expanded'));

describe('Table expandMode', () => {
  it('closes the open row when another opens, with one update event of the new list', async () => {
    const onUpdate = vi.fn<(keys: readonly string[]) => void>();
    mountView(tableView({ root: { expandMode: 'single', 'onUpdate:expandedKeys': onUpdate } }));
    await userEvent.click(triggers()[0]);
    await userEvent.click(triggers()[1]);
    expect(expanded()).toEqual(['false', 'true']);
    const first = document.getElementById(triggers()[0]?.getAttribute('aria-controls') ?? '');
    expect(first?.hasAttribute('hidden')).toBe(true);
    expect(onUpdate).toHaveBeenCalledTimes(2);
    expect(onUpdate.mock.calls[1]?.[0]).toEqual(['b']);
    await userEvent.click(triggers()[1]);
    expect(onUpdate.mock.calls[2]?.[0]).toEqual([]);
  });

  it('keeps every opened row with multiple, the default', async () => {
    mountView(tableView());
    await userEvent.click(triggers()[0]);
    await userEvent.click(triggers()[1]);
    expect(expanded()).toEqual(['true', 'true']);
  });

  it('shows a list the parent sets as given, also with single', () => {
    mountView(tableView({ root: { expandMode: 'single', expandedKeys: ['a', 'b'] } }));
    expect(expanded()).toEqual(['true', 'true']);
  });
});

describe('Table row index', () => {
  it('writes data-parity from index and no attribute named index', () => {
    mountView(tableView({ secondRow: { index: 1 } }));
    const rows = Array.from(document.querySelectorAll('.cck-table__row'));
    expect(rows.map((row) => row.getAttribute('data-parity'))).toEqual([null, 'odd']);
    expect(rows.some((row) => row.hasAttribute('index'))).toBe(false);
  });

  it.each([
    { index: 0, parity: 'even' },
    { index: 1, parity: 'odd' },
    { index: 2, parity: 'even' },
  ])('index $index gives $parity', ({ index, parity }) => {
    mountView(tableView({ secondRow: { index } }));
    expect(document.querySelectorAll('.cck-table__row')[1].getAttribute('data-parity')).toBe(parity);
  });

  it('keeps a consumer data-parity from replacing the computed one', () => {
    mountView(tableView({ secondRow: { index: 1, 'data-parity': 'even' } }));
    expect(document.querySelectorAll('.cck-table__row')[1].getAttribute('data-parity')).toBe('odd');
  });
});
