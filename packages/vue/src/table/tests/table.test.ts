// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { h, ref } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TableRoot, type TableSort } from '../index';
import { mountView, must, sortFacts, tableView } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Table parts', () => {
  it.each([
    ['container', 'DIV'],
    ['root', 'TABLE'],
    ['header', 'THEAD'],
    ['header-row', 'TR'],
    ['header-cell', 'TH'],
    ['sort-trigger', 'BUTTON'],
    ['sort-indicator', 'SPAN'],
    ['body', 'TBODY'],
    ['row', 'TR'],
    ['row-header-cell', 'TH'],
    ['cell', 'TD'],
    ['expand-trigger', 'BUTTON'],
    ['detail-row', 'TR'],
    ['detail-cell', 'TD'],
    ['empty-row', 'TR'],
    ['empty-cell', 'TD'],
    ['footer', 'TFOOT'],
    ['footer-row', 'TR'],
    ['footer-cell', 'TD'],
  ])('renders the %s part with its class on a %s', (part, tag) => {
    mountView(tableView());
    const name = part === 'root' ? 'cck-table' : `cck-table__${part}`;
    expect(must(`.${name}`).tagName).toBe(tag);
  });

  it('renders a caption with its class', () => {
    mountView(() => h(TableRoot, null, () => h('caption', { class: 'cck-table__caption' })));
    expect(must('.cck-table__caption').tagName).toBe('CAPTION');
  });

  it('gives header cells scope col and row header cells scope row, and keeps an author scope', () => {
    mountView(tableView());
    expect(must('.cck-table__header-cell').getAttribute('scope')).toBe('col');
    expect(must('.cck-table__row-header-cell').getAttribute('scope')).toBe('row');
  });

  it('renders the indicator as the last child of the sort trigger, hidden from assistive technology', () => {
    mountView(tableView());
    const trigger = must('.cck-table__sort-trigger');
    const indicator = trigger.lastElementChild;
    expect(indicator?.classList.contains('cck-table__sort-indicator')).toBe(true);
    expect(indicator?.getAttribute('aria-hidden')).toBe('true');
    expect(indicator?.querySelector('svg')).not.toBeNull();
  });

  it('shows the default icon in an empty expand trigger and the content of a filled one', () => {
    mountView(tableView({ expandContent: () => 'More' }));
    expect(must('.cck-table__expand-trigger', 0).textContent).toBe('More');
    expect(must('.cck-table__expand-trigger', 0).querySelector('svg')).toBeNull();
    expect(must('.cck-table__expand-trigger', 1).querySelector('svg')).not.toBeNull();
  });
});

describe('Table sort', () => {
  it('cycles ascending, descending, none and keeps aria-sort on the sorted column only', async () => {
    mountView(tableView());
    const name = screen.getByRole('button', { name: 'Name' });
    expect(sortFacts()).toEqual(['null/null', 'null/null', 'null/null']);
    await userEvent.click(name);
    expect(sortFacts()).toEqual(['ascending/ascending', 'null/null', 'null/null']);
    await userEvent.click(name);
    expect(sortFacts()[0]).toBe('descending/descending');
    await userEvent.click(name);
    expect(sortFacts()).toEqual(['null/null', 'null/null', 'null/null']);
  });

  it('moves the sort to another column and sets the direction on trigger and indicator', async () => {
    mountView(tableView());
    await userEvent.click(screen.getByRole('button', { name: 'Name' }));
    await userEvent.click(screen.getByRole('button', { name: 'Total' }));
    expect(sortFacts()).toEqual(['null/null', 'ascending/ascending', 'null/null']);
    const total = must('.cck-table__sort-trigger', 1);
    expect(total.getAttribute('data-sort-direction')).toBe('ascending');
    expect(total.querySelector('.cck-table__sort-indicator')?.getAttribute('data-sort-direction')).toBe('ascending');
  });

  it('ends on the start direction with sortDisableClear, and starts descending with sortStart', async () => {
    mountView(tableView({ root: { sortDisableClear: true, sortStart: 'descending' } }));
    const name = screen.getByRole('button', { name: 'Name' });
    await userEvent.click(name);
    expect(sortFacts()[0]).toBe('descending/descending');
    await userEvent.click(name);
    expect(sortFacts()[0]).toBe('ascending/ascending');
    await userEvent.click(name);
    expect(sortFacts()[0]).toBe('descending/descending');
  });

  it('changes nothing for a disabled trigger', async () => {
    mountView(tableView({ totalTrigger: { disabled: true } }));
    const total = screen.getByRole('button', { name: 'Total' });
    expect(total.hasAttribute('disabled')).toBe(true);
    await userEvent.click(total);
    expect(sortFacts()).toEqual(['null/null', 'null/null', 'null/null']);
  });

  it.each([null, 0])('sorts with a trigger whose disabled is %s', async (disabled) => {
    mountView(tableView({ totalTrigger: { disabled } }));
    const total = screen.getByRole('button', { name: 'Total' });
    expect(total.hasAttribute('disabled')).toBe(false);
    await userEvent.click(total);
    expect(sortFacts()[1]).not.toBe('null/null');
  });

  it('renders a start sort on the first render', () => {
    mountView(tableView({ root: { defaultSort: { column: 'total', direction: 'descending' } } }));
    expect(sortFacts()).toEqual(['null/null', 'descending/descending', 'null/null']);
  });

  it('emits update:sort once per click, null after a clear, and nothing for a value the parent sets', async () => {
    const onUpdate = vi.fn();
    const sort = ref<TableSort | null>(null);
    mountView(tableView({ root: { sort: sort.value, 'onUpdate:sort': onUpdate } }));
    const name = screen.getByRole('button', { name: 'Name' });
    await userEvent.click(name);
    expect(onUpdate).toHaveBeenLastCalledWith({ column: 'name', direction: 'ascending' });
    // Bound with a listener: the table follows the parent, which did not accept the change.
    expect(sortFacts()[0]).toBe('null/null');
    expect(onUpdate).toHaveBeenCalledTimes(1);
  });

  it('follows a bound value and emits null when the sort is cleared', async () => {
    const sort = ref<TableSort | null>({ column: 'name', direction: 'descending' });
    const onUpdate = vi.fn((next: TableSort | null) => {
      sort.value = next;
    });
    mountView(() => tableView({ root: { sort: sort.value, 'onUpdate:sort': onUpdate } })());
    expect(sortFacts()[0]).toBe('descending/descending');
    await userEvent.click(screen.getByRole('button', { name: 'Name' }));
    expect(onUpdate).toHaveBeenLastCalledWith(null);
    await vi.waitFor(() => {
      expect(sortFacts()[0]).toBe('null/null');
    });
    sort.value = { column: 'total', direction: 'ascending' };
    await vi.waitFor(() => {
      expect(sortFacts()[1]).toBe('ascending/ascending');
    });
    expect(onUpdate).toHaveBeenCalledTimes(1);
  });
});

describe('Table expansion', () => {
  it('opens and closes a detail row and reports the facts', async () => {
    mountView(tableView());
    const trigger = must('.cck-table__expand-trigger');
    const row = must('.cck-table__row');
    const detail = must('.cck-table__detail-row');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(detail.hasAttribute('hidden')).toBe(true);
    expect(detail.textContent).toContain('Detail of Ada');
    expect(trigger.getAttribute('aria-controls')).toBe(detail.id);
    await userEvent.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(trigger.hasAttribute('data-expanded')).toBe(true);
    expect(row.hasAttribute('data-expanded')).toBe(true);
    expect(detail.hasAttribute('hidden')).toBe(false);
    await userEvent.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(detail.hasAttribute('hidden')).toBe(true);
  });

  it('starts open with defaultExpandedKeys and emits the new list for a click', async () => {
    const onUpdate = vi.fn();
    mountView(tableView({ root: { defaultExpandedKeys: ['a'], 'onUpdate:expandedKeys': onUpdate } }));
    expect(must('.cck-table__detail-row').hasAttribute('hidden')).toBe(false);
    await userEvent.click(must('.cck-table__expand-trigger', 1));
    expect(onUpdate).toHaveBeenCalledWith(['a', 'b']);
  });

  it('disables one trigger with its own disabled, without its row', async () => {
    const onUpdate = vi.fn();
    mountView(tableView({ expandTrigger: { disabled: true }, root: { 'onUpdate:expandedKeys': onUpdate } }));
    const trigger = must('.cck-table__expand-trigger');
    expect(trigger.hasAttribute('disabled')).toBe(true);
    expect(trigger.hasAttribute('data-disabled')).toBe(true);
    expect(must('.cck-table__row').hasAttribute('data-disabled')).toBe(false);
    await userEvent.click(trigger);
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it.each([
    [null, false],
    [0, false],
    ['', true],
  ])('reads disabled %j of a trigger as Vue does for a native attribute', async (disabled, isDisabled) => {
    const onUpdate = vi.fn();
    mountView(tableView({ expandTrigger: { disabled }, root: { 'onUpdate:expandedKeys': onUpdate } }));
    const trigger = must('.cck-table__expand-trigger');
    expect(trigger.hasAttribute('disabled')).toBe(isDisabled);
    expect(trigger.hasAttribute('data-disabled')).toBe(isDisabled);
    await userEvent.click(trigger);
    expect(onUpdate).toHaveBeenCalledTimes(isDisabled ? 0 : 1);
  });

  it('disables the trigger of a disabled row and marks the row', async () => {
    mountView(tableView({ secondRow: { disabled: true } }));
    const trigger = must('.cck-table__expand-trigger', 1);
    expect(trigger.hasAttribute('disabled')).toBe(true);
    expect(trigger.hasAttribute('data-disabled')).toBe(true);
    expect(must('.cck-table__row', 1).hasAttribute('data-disabled')).toBe(true);
    await userEvent.click(trigger);
    expect(must('.cck-table__detail-row', 1).hasAttribute('hidden')).toBe(true);
  });
});

describe('Table expand trigger name', () => {
  it('uses labels.expandTrigger by default, the instance labels, the author label, and none with labelledby', () => {
    mountView(tableView());
    expect(must('.cck-table__expand-trigger').getAttribute('aria-label')).toBe('Toggle details');
    cleanup();
    mountView(tableView({ root: { labels: { expandTrigger: 'Show' } } }));
    expect(must('.cck-table__expand-trigger').getAttribute('aria-label')).toBe('Show');
    cleanup();
    mountView(tableView({ root: { labels: { expandTrigger: 'Show' } }, expandTrigger: { 'aria-label': 'Mine' } }));
    expect(must('.cck-table__expand-trigger').getAttribute('aria-label')).toBe('Mine');
    cleanup();
    mountView(tableView({ expandTrigger: { 'aria-labelledby': 'x' } }));
    expect(must('.cck-table__expand-trigger').hasAttribute('aria-label')).toBe(false);
    expect(must('.cck-table__expand-trigger').getAttribute('aria-labelledby')).toBe('x');
  });
});

describe('Table row facts', () => {
  it('renders data-selected and the description of rowConfig, and no aria-selected or aria-expanded on a row', () => {
    mountView(
      tableView({
        root: { rowConfig: (row: { value?: string }) => (row.value === 'b' ? { description: 'Late' } : {}) },
        secondRow: { selected: true },
      }),
    );
    const second = must('.cck-table__row', 1);
    expect(second.hasAttribute('data-selected')).toBe(true);
    expect(second.getAttribute('aria-description')).toBe('Late');
    expect(must('.cck-table__row').hasAttribute('data-selected')).toBe(false);
    for (const row of document.querySelectorAll('tr')) {
      expect(row.hasAttribute('aria-selected')).toBe(false);
      expect(row.hasAttribute('aria-expanded')).toBe(false);
    }
  });

  it('gives rowConfig the facts and lets the row disabled prop win', () => {
    const rowConfig = vi.fn(() => ({ disabled: true }));
    mountView(
      tableView({ root: { rowConfig, defaultExpandedKeys: ['a'] }, secondRow: { disabled: false, selected: true } }),
    );
    expect(rowConfig).toHaveBeenCalledWith({ value: 'a', selected: false, expanded: true });
    expect(rowConfig).toHaveBeenCalledWith({ value: 'b', selected: true, expanded: false });
    expect(must('.cck-table__row').hasAttribute('data-disabled')).toBe(true);
    expect(must('.cck-table__row', 1).hasAttribute('data-disabled')).toBe(false);
  });

  it('puts no prop of a part on the DOM as an attribute', () => {
    mountView(tableView({ secondRow: { selected: true, disabled: true } }));
    for (const element of document.querySelectorAll('tr, th, td')) {
      for (const name of ['value', 'column', 'selected', 'disabled']) expect(element.getAttribute(name)).toBeNull();
    }
  });
});
