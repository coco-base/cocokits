import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CckCalendarImports } from '../index';
import { cell, header, must } from './helpers';

const imports = [...CckCalendarImports];

/** The four rows of the disabled and read-only table, for a calendar that has a value. */
const rows: readonly {
  readonly name: string;
  readonly attribute: string;
  readonly rootData: readonly [disabled: boolean, readonly: boolean];
  readonly gridAria: readonly [disabled: string | null, readonly: string | null];
  readonly tabStops: number;
  readonly headerNativelyDisabled: boolean;
  readonly selects: boolean;
}[] = [
  {
    name: 'normal',
    attribute: '',
    rootData: [false, false],
    gridAria: [null, null],
    tabStops: 1,
    headerNativelyDisabled: false,
    selects: true,
  },
  {
    name: 'readonly',
    attribute: 'readonly',
    rootData: [false, true],
    gridAria: [null, 'true'],
    tabStops: 1,
    headerNativelyDisabled: false,
    selects: false,
  },
  {
    name: 'disabled',
    attribute: 'disabled',
    rootData: [true, false],
    gridAria: ['true', null],
    tabStops: 0,
    headerNativelyDisabled: true,
    selects: false,
  },
];

const calendars = [
  { tag: 'cck-calendar', selected: ['2026-12-05'] },
  { tag: 'cck-range-calendar', selected: ['2026-12-05', '2026-12-06', '2026-12-07'] },
] as const;

describe.each(calendars)('$tag disabled and read-only', ({ tag, selected }) => {
  it.each(rows)('$name', async (row) => {
    const user = userEvent.setup();
    const changes: unknown[] = [];
    const value =
      tag === 'cck-calendar' ? new Date(2026, 11, 5) : { start: new Date(2026, 11, 5), end: new Date(2026, 11, 7) };
    const { container } = await render(
      `<${tag} ${row.attribute} [value]="value" (valueChange)="changes.push($event)" />`,
      {
        imports,
        componentProperties: { value, changes },
      },
    );
    const root = must(container.querySelector(tag));
    expect(root.hasAttribute('data-disabled')).toBe(row.rootData[0]);
    expect(root.hasAttribute('data-readonly')).toBe(row.rootData[1]);
    for (const grid of container.querySelectorAll('table')) {
      expect(grid.getAttribute('aria-disabled')).toBe(row.gridAria[0]);
      expect(grid.getAttribute('aria-readonly')).toBe(row.gridAria[1]);
    }
    expect(container.querySelectorAll('.cck-calendar__cell-trigger[tabindex="0"]')).toHaveLength(row.tabStops);
    for (const part of ['prev-trigger', 'view-trigger', 'next-trigger'] as const) {
      expect(header(part).hasAttribute('disabled')).toBe(row.headerNativelyDisabled);
      expect(header(part).hasAttribute('data-disabled')).toBe(row.headerNativelyDisabled);
    }
    // The selection is still told, in every state.
    for (const iso of selected) expect(cell(iso).closest('td')?.getAttribute('aria-selected')).toBe('true');
    expect(cell('2026-12-20').closest('td')?.getAttribute('aria-selected')).toBe('false');
    if (row.name === 'disabled') {
      expect(cell('2026-12-20').getAttribute('aria-disabled')).toBe('true');
      expect(cell('2026-12-20').hasAttribute('disabled')).toBe(false);
    }
    await user.click(cell('2026-12-20'));
    await user.click(cell('2026-12-21'));
    expect(changes.length > 0).toBe(row.selects);
  });
});

describe('Calendar paging with a read-only calendar', () => {
  it('still pages and moves the focus', async () => {
    const user = userEvent.setup();
    await render(`<cck-calendar defaultFocusedValue="2026-12-05" readonly />`, { imports });
    await user.click(header('next-trigger'));
    expect(cell('2027-01-10')).toBeDefined();
    expect(cell('2027-01-10').getAttribute('tabindex')).toBe('-1');
  });
});
