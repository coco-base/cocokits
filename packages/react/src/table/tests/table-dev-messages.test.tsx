// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { Table } from '../index';
import { Example, must } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function spies(): { error: MockInstance<typeof console.error>; warn: MockInstance<typeof console.warn> } {
  return {
    error: vi.spyOn(console, 'error').mockImplementation(() => undefined),
    warn: vi.spyOn(console, 'warn').mockImplementation(() => undefined),
  };
}

describe('Table development messages', () => {
  it('logs nothing for a valid table', async () => {
    const { error, warn } = spies();
    render(<Example />);
    await userEvent.click(must(document.querySelector('.cck-table__sort-trigger')));
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it('logs one error for a sort trigger in a header cell without a column, and the click does nothing', async () => {
    const { error } = spies();
    const onSortChange = vi.fn();
    render(
      <Table.Root aria-label="t" onSortChange={onSortChange}>
        <Table.Header>
          <Table.HeaderRow>
            <Table.HeaderCell>
              <Table.SortTrigger>A</Table.SortTrigger>
            </Table.HeaderCell>
          </Table.HeaderRow>
        </Table.Header>
      </Table.Root>,
    );
    await userEvent.click(must(document.querySelector('.cck-table__sort-trigger')));
    expect(onSortChange).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0]?.[0])).toMatch(/^CocoKits:/);
  });

  it('logs one error for an expand trigger in a row without a value, and the click does nothing', async () => {
    const { error } = spies();
    const onExpandedKeysChange = vi.fn();
    render(
      <Table.Root aria-label="t" onExpandedKeysChange={onExpandedKeysChange}>
        <Table.Body>
          <Table.Row>
            <Table.Cell>
              <Table.ExpandTrigger />
            </Table.Cell>
          </Table.Row>
        </Table.Body>
      </Table.Root>,
    );
    await userEvent.click(must(document.querySelector('.cck-table__expand-trigger')));
    expect(onExpandedKeysChange).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0]?.[0])).toMatch(/^CocoKits:/);
  });

  it.each([
    [
      'a caption',
      <Table.Root key="1">
        <Table.Caption>Orders</Table.Caption>
      </Table.Root>,
      0,
    ],
    ['an aria-label', <Table.Root key="2" aria-label="Orders" />, 0],
    [
      'an aria-labelledby',
      <div key="3">
        <span id="orders-name">Orders</span>
        <Table.Root aria-labelledby="orders-name" />
      </div>,
      0,
    ],
    ['no name', <Table.Root key="4" />, 1],
  ])('warns once about the name of a table with %s: %i', (_name, ui, count) => {
    const { error, warn } = spies();
    render(ui);
    expect(warn).toHaveBeenCalledTimes(count);
    expect(error).not.toHaveBeenCalled();
    if (count > 0) expect(String(warn.mock.calls[0]?.[0])).toMatch(/^CocoKits:/);
  });
});
