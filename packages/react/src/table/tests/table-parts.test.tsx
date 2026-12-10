// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { tableAnatomy } from '@cocokits/machines/table';
import { Table } from '../index';
import { Example } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const TAGS: Readonly<Record<string, string>> = {
  container: 'DIV',
  root: 'TABLE',
  caption: 'CAPTION',
  header: 'THEAD',
  headerRow: 'TR',
  headerCell: 'TH',
  sortTrigger: 'BUTTON',
  sortIndicator: 'SPAN',
  body: 'TBODY',
  row: 'TR',
  rowHeaderCell: 'TH',
  cell: 'TD',
  expandTrigger: 'BUTTON',
  detailRow: 'TR',
  detailCell: 'TD',
  emptyRow: 'TR',
  emptyCell: 'TD',
  footer: 'TFOOT',
  footerRow: 'TR',
  footerCell: 'TD',
};

describe('Table parts', () => {
  it('renders every part with its class on its native element', () => {
    render(<Example extra={<Table.Caption>Orders</Table.Caption>} />);
    for (const [part, className] of Object.entries(tableAnatomy.classes)) {
      const element = document.querySelector(`.${className}`);
      expect(element?.tagName, part).toBe(TAGS[part] ?? 'CAPTION');
    }
    expect(document.querySelector('.cck-table__caption')?.tagName).toBe('CAPTION');
  });

  it('gives the header cell scope col, the row header cell scope row, and lets the author set the scope', () => {
    const { container } = render(
      <Table.Root aria-label="t">
        <Table.Header>
          <Table.HeaderRow>
            <Table.HeaderCell>One</Table.HeaderCell>
            <Table.HeaderCell scope="colgroup">Two</Table.HeaderCell>
          </Table.HeaderRow>
        </Table.Header>
        <Table.Body>
          <Table.Row>
            <Table.RowHeaderCell>Row</Table.RowHeaderCell>
          </Table.Row>
        </Table.Body>
      </Table.Root>,
    );
    expect([...container.querySelectorAll('th')].map((cell) => cell.getAttribute('scope'))).toEqual([
      'col',
      'colgroup',
      'row',
    ]);
  });

  it('puts the sort indicator last in the sort trigger, hidden from assistive technology, with the default icon', () => {
    render(<Example />);
    for (const trigger of document.querySelectorAll('.cck-table__sort-trigger')) {
      const indicator = trigger.lastElementChild;
      expect(indicator?.className).toBe('cck-table__sort-indicator');
      expect(indicator?.getAttribute('aria-hidden')).toBe('true');
      expect(indicator?.querySelector('svg, .cck-svg-icon')).not.toBeNull();
    }
  });

  it('shows the default icon in an empty expand trigger and the content of a filled one', () => {
    const { container } = render(
      <Table.Root aria-label="t">
        <Table.Body>
          <Table.Row value="a">
            <Table.Cell>
              <Table.ExpandTrigger />
              <Table.ExpandTrigger>Open</Table.ExpandTrigger>
            </Table.Cell>
          </Table.Row>
        </Table.Body>
      </Table.Root>,
    );
    const [empty, filled] = [...container.querySelectorAll('.cck-table__expand-trigger')];
    expect(empty.querySelector('svg, .cck-svg-icon')).not.toBeNull();
    expect(filled.textContent).toBe('Open');
    expect(filled.querySelector('svg, .cck-svg-icon')).toBeNull();
  });

  it('renders the row facts and no state attribute on a plain row, and no aria-selected or aria-expanded on a tr', () => {
    render(
      <Example
        defaultExpandedKeys={['a']}
        secondRow={{ selected: true, disabled: true }}
        rowConfig={(row) => (row.value === 'a' ? { description: 'Ada is new' } : {})}
      />,
    );
    const [first, second] = [...document.querySelectorAll('.cck-table__row')];
    expect(first.getAttribute('aria-description')).toBe('Ada is new');
    expect(first.hasAttribute('data-selected')).toBe(false);
    expect(first.hasAttribute('data-expanded')).toBe(true);
    expect(second.hasAttribute('data-selected')).toBe(true);
    expect(second.hasAttribute('data-disabled')).toBe(true);
    for (const row of document.querySelectorAll('tr')) {
      expect(row.hasAttribute('aria-selected')).toBe(false);
      expect(row.hasAttribute('aria-expanded')).toBe(false);
    }
  });

  it('writes no value, column, selected or disabled attribute on any row or cell', () => {
    render(<Example secondRow={{ selected: true, disabled: true }} />);
    for (const element of document.querySelectorAll('tr, th, td')) {
      for (const name of ['value', 'column', 'selected', 'disabled']) {
        expect(element.getAttribute(name), `${element.className} ${name}`).toBeNull();
      }
    }
  });

  it('passes native attributes and the ref through', () => {
    let node: HTMLElement | null = null;
    render(
      <Table.Root
        aria-label="t"
        className="mine"
        data-testid="root"
        ref={(element) => {
          node = element;
        }}
      >
        <Table.Body>
          <Table.Row>
            <Table.Cell colSpan={2} className="cell">
              x
            </Table.Cell>
          </Table.Row>
        </Table.Body>
      </Table.Root>,
    );
    expect(node).toBe(document.querySelector('table'));
    expect(document.querySelector('table')?.className).toBe('cck-table mine');
    expect(document.querySelector('td')?.getAttribute('colspan')).toBe('2');
    expect(document.querySelector('td')?.className).toBe('cck-table__cell cell');
  });

  it('renders the triggers as the element given to render', () => {
    render(
      <Table.Root aria-label="t">
        <Table.Header>
          <Table.HeaderRow>
            <Table.HeaderCell column="a">
              <Table.SortTrigger render={<button data-mine="" />}>A</Table.SortTrigger>
            </Table.HeaderCell>
          </Table.HeaderRow>
        </Table.Header>
        <Table.Body>
          <Table.Row value="r">
            <Table.Cell>
              <Table.ExpandTrigger render={(props) => <button {...props} data-fn="" />} />
            </Table.Cell>
          </Table.Row>
        </Table.Body>
      </Table.Root>,
    );
    const sort = document.querySelector('.cck-table__sort-trigger');
    expect(sort?.hasAttribute('data-mine')).toBe(true);
    expect(sort?.lastElementChild?.className).toBe('cck-table__sort-indicator');
    expect(document.querySelector('.cck-table__expand-trigger')?.hasAttribute('data-fn')).toBe(true);
  });
});
