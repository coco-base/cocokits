import { Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { tableAnatomy, type TableRowConfig, type TableRowState, type TableSort } from '@cocokits/machines/table';
import { describe, expect, it } from 'vitest';
import { CckTableImports } from '../index';
import { must } from './queries';

const { classes } = tableAnatomy;
const query = (cls: string): HTMLElement => must(document.querySelector<HTMLElement>(`.${cls}`));

@Component({
  imports: [...CckTableImports],
  template: `
    <cck-table-container>
      <table
        cckTable
        [(sort)]="sort"
        [(expandedKeys)]="expanded"
        [sortDisableClear]="disableClear()"
        [labels]="labels()"
        [rowConfig]="rowConfig()"
      >
        <caption cckTableCaption>
          Orders
        </caption>
        <thead cckTableHeader>
          <tr cckTableHeaderRow>
            <th cckTableHeaderCell column="name"><button cckTableSortTrigger>Name</button></th>
            <th cckTableHeaderCell column="total"><button cckTableSortTrigger [disabled]="locked()">Total</button></th>
            <th cckTableHeaderCell>Plain</th>
          </tr>
        </thead>
        <tbody cckTableBody>
          <tr cckTableRow value="a" [selected]="true">
            <th cckTableRowHeaderCell>A</th>
            <td cckTableCell>
              <button cckTableExpandTrigger></button>
            </td>
            <td cckTableCell>x</td>
          </tr>
          <tr cckTableDetailRow value="a">
            <td cckTableDetailCell colspan="3">Detail A</td>
          </tr>
          <tr cckTableRow value="b" [disabled]="true">
            <th cckTableRowHeaderCell>B</th>
            <td cckTableCell>
              <button cckTableExpandTrigger aria-label="Open B">+</button>
            </td>
            <td cckTableCell>y</td>
          </tr>
          <tr cckTableDetailRow value="b">
            <td cckTableDetailCell colspan="3">Detail B</td>
          </tr>
        </tbody>
        <tbody cckTableBody>
          <tr cckTableEmptyRow>
            <td cckTableEmptyCell colspan="3">Nothing</td>
          </tr>
        </tbody>
        <tfoot cckTableFooter>
          <tr cckTableFooterRow>
            <td cckTableFooterCell colspan="3">Total</td>
          </tr>
        </tfoot>
      </table>
    </cck-table-container>
  `,
})
class Host {
  readonly sort = signal<TableSort | null>(null);
  readonly expanded = signal<readonly string[]>([]);
  readonly disableClear = signal<boolean | undefined>(undefined);
  readonly labels = signal<{ expandTrigger: string } | undefined>(undefined);
  readonly rowConfig = signal<((row: TableRowState) => TableRowConfig) | undefined>(undefined);
  readonly locked = signal(false);
  readonly sortEvents: (TableSort | null)[] = [];
}

const headerCells = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>(`.${classes.headerCell}`)];
const sortState = (): (string | null)[][] =>
  headerCells().map((cell) => [cell.getAttribute('aria-sort'), cell.getAttribute('data-sort-direction')]);

describe('Table parts', () => {
  it('renders each part with its class on its element', async () => {
    await render(Host);
    const tags: Record<string, string> = {
      container: 'CCK-TABLE-CONTAINER',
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
    for (const [part, tag] of Object.entries(tags)) {
      expect(query(classes[part as keyof typeof classes]).tagName, part).toBe(tag);
    }
  });

  it('gives a header cell scope col and a row header cell scope row', async () => {
    await render(Host);
    expect(headerCells().map((cell) => cell.getAttribute('scope'))).toEqual(['col', 'col', 'col']);
    expect(query(classes.rowHeaderCell).getAttribute('scope')).toBe('row');
  });
});

describe('Table sort', () => {
  it('cycles ascending, descending, none and keeps aria-sort on one cell', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    const name = screen.getByRole('button', { name: 'Name' });
    const total = screen.getByRole('button', { name: 'Total' });
    expect(sortState()).toEqual([
      [null, null],
      [null, null],
      [null, null],
    ]);
    await user.click(name);
    expect(sortState()[0]).toEqual(['ascending', 'ascending']);
    expect(name.getAttribute('data-sort-direction')).toBe('ascending');
    await user.click(total);
    expect(sortState()).toEqual([
      [null, null],
      ['ascending', 'ascending'],
      [null, null],
    ]);
    await user.click(total);
    expect(sortState()[1]).toEqual(['descending', 'descending']);
    await user.click(total);
    expect(sortState()[1]).toEqual([null, null]);
    expect(fixture.componentInstance.sort()).toBeNull();
  });

  it('ends on the start direction with sortDisableClear', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    fixture.componentInstance.disableClear.set(true);
    const name = screen.getByRole('button', { name: 'Name' });
    await user.click(name);
    await user.click(name);
    await user.click(name);
    expect(fixture.componentInstance.sort()).toEqual({ column: 'name', direction: 'ascending' });
  });

  it('does nothing for a disabled trigger', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    fixture.componentInstance.locked.set(true);
    fixture.detectChanges();
    await user.click(screen.getByRole('button', { name: 'Total' }));
    expect(fixture.componentInstance.sort()).toBeNull();
  });

  it('follows a value the parent writes and always renders the indicator inside the trigger', async () => {
    const { fixture } = await render(Host);
    fixture.componentInstance.sort.set({ column: 'total', direction: 'descending' });
    await fixture.whenStable();
    expect(sortState()[1]).toEqual(['descending', 'descending']);
    const indicator = must(screen.getByRole('button', { name: 'Total' }).querySelector(`.${classes.sortIndicator}`));
    expect(indicator.getAttribute('aria-hidden')).toBe('true');
    expect(indicator.getAttribute('data-sort-direction')).toBe('descending');
    expect(indicator.querySelector('svg, cck-svg-icon')).not.toBeNull();
    for (const trigger of document.querySelectorAll(`.${classes.sortTrigger}`)) {
      expect(trigger.lastElementChild?.className).toBe(classes.sortIndicator);
    }
  });
});

describe('Table expansion', () => {
  it('expands a row, shows its detail row and reverts', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    const trigger = must(document.querySelectorAll<HTMLElement>(`.${classes.expandTrigger}`)[0]);
    const row = must(document.querySelectorAll<HTMLElement>(`.${classes.row}`)[0]);
    const detail = must(document.getElementById(must(trigger.getAttribute('aria-controls'))));
    expect(detail.hasAttribute('hidden')).toBe(true);
    expect(detail.textContent).toContain('Detail A');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    await user.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(trigger.hasAttribute('data-expanded')).toBe(true);
    expect(row.hasAttribute('data-expanded')).toBe(true);
    expect(detail.hasAttribute('hidden')).toBe(false);
    expect(fixture.componentInstance.expanded()).toEqual(['a']);
    await user.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(detail.hasAttribute('hidden')).toBe(true);
    expect(fixture.componentInstance.expanded()).toEqual([]);
  });

  it('disables the trigger of a disabled row', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    const [, second] = document.querySelectorAll<HTMLButtonElement>(`.${classes.expandTrigger}`);
    expect(must(second).disabled).toBe(true);
    expect(must(second).hasAttribute('data-disabled')).toBe(true);
    await user.click(must(second));
    expect(fixture.componentInstance.expanded()).toEqual([]);
  });

  it('shows the icon for an empty trigger and the content of a filled one', async () => {
    await render(Host);
    const [empty, filled] = document.querySelectorAll<HTMLElement>(`.${classes.expandTrigger}`);
    expect(must(empty).querySelector('cck-svg-icon')).not.toBeNull();
    expect(must(filled).querySelector('cck-svg-icon')).toBeNull();
    expect(must(filled).textContent.trim()).toBe('+');
  });

  it('names the trigger by the default, the labels input and the own aria-label', async () => {
    const { fixture } = await render(Host);
    const [first, second] = document.querySelectorAll<HTMLElement>(`.${classes.expandTrigger}`);
    expect(must(first).getAttribute('aria-label')).toBe('Toggle details');
    fixture.componentInstance.labels.set({ expandTrigger: 'Show details' });
    await fixture.whenStable();
    expect(must(first).getAttribute('aria-label')).toBe('Show details');
    expect(must(second).getAttribute('aria-label')).toBe('Open B');
  });
});

describe('Table row facts', () => {
  it('renders selected and the description of rowConfig, and no aria-selected or attributes of props', async () => {
    const { fixture } = await render(Host);
    fixture.componentInstance.rowConfig.set((row) => ({
      description: row.value === 'a' ? `row ${row.value} ${String(row.selected)}` : undefined,
    }));
    await fixture.whenStable();
    const [rowA, rowB] = document.querySelectorAll<HTMLElement>(`.${classes.row}`);
    expect(must(rowA).hasAttribute('data-selected')).toBe(true);
    expect(must(rowB).hasAttribute('data-selected')).toBe(false);
    expect(must(rowA).getAttribute('aria-description')).toBe('row a true');
    for (const element of document.querySelectorAll('tr, th, td')) {
      expect(element.getAttribute('aria-selected')).toBeNull();
      expect(element.getAttribute('aria-expanded')).toBeNull();
      for (const name of ['value', 'column', 'selected', 'disabled']) expect(element.getAttribute(name)).toBeNull();
    }
  });

  it('lets rowConfig disable a row only when its own disabled is not set', async () => {
    const { fixture } = await render(Host);
    fixture.componentInstance.rowConfig.set((row) => ({ disabled: row.value === 'a' }));
    await fixture.whenStable();
    const [rowA, rowB] = document.querySelectorAll<HTMLElement>(`.${classes.row}`);
    expect(must(rowA).hasAttribute('data-disabled')).toBe(true);
    expect(must(rowB).hasAttribute('data-disabled')).toBe(true);
  });
});

@Component({
  imports: [...CckTableImports],
  template: `
    <table cckTable aria-label="Orders" [(expandedKeys)]="expanded">
      <thead cckTableHeader>
        <tr cckTableHeaderRow>
          <th cckTableHeaderCell [scope]="scope()">Order</th>
          <th cckTableHeaderCell scope="colgroup">Open</th>
        </tr>
      </thead>
      <tbody cckTableBody>
        @for (key of keys; track key) {
          <tr cckTableRow [value]="key">
            <td cckTableCell>
              <button cckTableExpandTrigger [disabled]="locked()" [aria-label]="'Show order ' + key"></button>
              <button cckTableExpandTrigger disabled [aria-labelledby]="'name-' + key"></button>
            </td>
          </tr>
        }
      </tbody>
    </table>
  `,
})
class BoundHost {
  protected readonly keys = ['a', 'b'];
  readonly expanded = signal<readonly string[]>([]);
  readonly locked = signal(false);
  readonly scope = signal<string | undefined>('colgroup');
}

describe('Table bound attributes', () => {
  const trigger = (index: number): HTMLButtonElement =>
    must(document.querySelectorAll<HTMLButtonElement>(`.${classes.expandTrigger}`)[index]);

  it('names each expand trigger by its bound aria-label or aria-labelledby', async () => {
    await render(BoundHost);
    expect(trigger(0).getAttribute('aria-label')).toBe('Show order a');
    expect(trigger(2).getAttribute('aria-label')).toBe('Show order b');
    expect(trigger(1).getAttribute('aria-labelledby')).toBe('name-a');
    expect(trigger(1).hasAttribute('aria-label')).toBe(false);
  });

  it('disables one expand trigger with a bound disabled, without its row', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(BoundHost);
    const host = fixture.componentInstance;
    expect(trigger(0).disabled).toBe(false);
    expect(trigger(1).disabled).toBe(true);
    host.locked.set(true);
    await fixture.whenStable();
    expect(trigger(0).disabled).toBe(true);
    expect(trigger(0).hasAttribute('data-disabled')).toBe(true);
    expect(query(classes.row).hasAttribute('data-disabled')).toBe(false);
    await user.click(trigger(0));
    expect(host.expanded()).toEqual([]);
    host.locked.set(false);
    await fixture.whenStable();
    await user.click(trigger(0));
    expect(host.expanded()).toEqual(['a']);
  });

  it('reads a bound and a written scope of a header cell, and falls back to col', async () => {
    const { fixture } = await render(BoundHost);
    expect(headerCells().map((cell) => cell.getAttribute('scope'))).toEqual(['colgroup', 'colgroup']);
    fixture.componentInstance.scope.set(undefined);
    await fixture.whenStable();
    expect(headerCells().map((cell) => cell.getAttribute('scope'))).toEqual(['col', 'colgroup']);
  });
});
