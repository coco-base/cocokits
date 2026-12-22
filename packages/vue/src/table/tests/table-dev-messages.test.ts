// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup } from '@testing-library/vue';
import { h } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  TableBody,
  TableCell,
  TableExpandTrigger,
  TableHeader,
  TableHeaderCell,
  TableHeaderRow,
  TableRoot,
  TableRow,
  TableSortTrigger,
} from '../index';
import { captionedView, mountView, must, tableView } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function spies() {
  return {
    error: vi.spyOn(console, 'error').mockImplementation(() => undefined),
    warn: vi.spyOn(console, 'warn').mockImplementation(() => undefined),
  };
}

describe('Table development messages', () => {
  it('logs nothing for a valid table', async () => {
    const { error, warn } = spies();
    mountView(tableView());
    await userEvent.click(must('.cck-table__sort-trigger'));
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it('logs one error for a sort trigger in a header cell without a column, and the click does nothing', async () => {
    const { error } = spies();
    const onUpdate = vi.fn();
    mountView(() =>
      h(TableRoot, { 'aria-label': 't', 'onUpdate:sort': onUpdate }, () =>
        h(TableHeader, null, () =>
          h(TableHeaderRow, null, () => h(TableHeaderCell, null, () => h(TableSortTrigger, null, () => 'A'))),
        ),
      ),
    );
    await userEvent.click(must('.cck-table__sort-trigger'));
    expect(onUpdate).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0]?.[0])).toMatch(/^CocoKits:/);
  });

  it('logs one error for an expand trigger in a row without a value, and the click does nothing', async () => {
    const { error } = spies();
    const onUpdate = vi.fn();
    mountView(() =>
      h(TableRoot, { 'aria-label': 't', 'onUpdate:expandedKeys': onUpdate }, () =>
        h(TableBody, null, () => h(TableRow, null, () => h(TableCell, null, () => h(TableExpandTrigger)))),
      ),
    );
    await userEvent.click(must('.cck-table__expand-trigger'));
    expect(onUpdate).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0]?.[0])).toMatch(/^CocoKits:/);
  });

  it.each([
    ['a caption', captionedView(), 0],
    ['an aria-label', () => h(TableRoot, { 'aria-label': 'Orders' }), 0],
    ['an aria-labelledby', () => [h('span', { id: 'n' }, 'Name'), h(TableRoot, { 'aria-labelledby': 'n' })], 0],
    ['no name', () => h(TableRoot), 1],
  ])('warns about the name of a table with %s: %i', (_name, view, count) => {
    const { error, warn } = spies();
    mountView(view);
    expect(warn).toHaveBeenCalledTimes(count);
    expect(error).not.toHaveBeenCalled();
    if (count > 0) expect(String(warn.mock.calls[0]?.[0])).toMatch(/^CocoKits:/);
  });
});
