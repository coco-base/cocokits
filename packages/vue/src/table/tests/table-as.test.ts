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
import { mountView, must, sortFacts } from './fixtures';

afterEach(cleanup);

describe('Table element choice', () => {
  it('merges the sort trigger onto its child with asChild and keeps the indicator last', async () => {
    const onUpdate = vi.fn();
    mountView(() =>
      h(TableRoot, { 'aria-label': 't', 'onUpdate:sort': onUpdate }, () =>
        h(TableHeader, null, () =>
          h(TableHeaderRow, null, () =>
            h(TableHeaderCell, { column: 'a' }, () =>
              h(TableSortTrigger, { asChild: true }, () => h('button', { class: 'mine' }, 'A')),
            ),
          ),
        ),
      ),
    );
    const trigger = must('.cck-table__sort-trigger');
    expect(trigger.classList.contains('mine')).toBe(true);
    expect(trigger.lastElementChild?.classList.contains('cck-table__sort-indicator')).toBe(true);
    await userEvent.click(trigger);
    expect(onUpdate).toHaveBeenCalledWith({ column: 'a', direction: 'ascending' });
    expect(sortFacts()).toEqual(['ascending/ascending']);
  });

  it('renders the expand trigger as another tag with as and keeps the state attributes', async () => {
    mountView(() =>
      h(TableRoot, { 'aria-label': 't' }, () =>
        h(TableBody, null, () =>
          h(TableRow, { value: 'a' }, () => h(TableCell, null, () => h(TableExpandTrigger, { as: 'a' }))),
        ),
      ),
    );
    const trigger = must('.cck-table__expand-trigger');
    expect(trigger.tagName).toBe('A');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    await userEvent.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
  });
});
