import { describe, expect, it } from 'vitest';
import { COMPILE_TIMEOUT, compileStrictTemplate } from '../../tests/strict-template';

const host = `
import { Component, signal } from '@angular/core';
import { CckCalendarImports, type CckCalendarView } from '@cocokits/angular/calendar';

@Component({
  selector: 'app-host',
  imports: [CckCalendarImports],
  template: \`
    <cck-calendar [(view)]="both" />
    <cck-calendar [view]="oneWay()" />
    <cck-calendar />
    <cck-range-calendar [(view)]="both" />
  \`,
})
export class Host {
  readonly both = signal<CckCalendarView | undefined>(undefined);
  readonly oneWay = signal<CckCalendarView>('year');
}
`;

/** A calendar with its own day cell, which shows one field of the state of the cell. */
const cellHost = (field: string): string => `
import { Component } from '@angular/core';
import { CckCalendarImports } from '@cocokits/angular/calendar';

@Component({
  selector: 'app-host',
  imports: [CckCalendarImports],
  template: \`
    <cck-calendar>
      <button cckCalendarCellTrigger *cckCalendarCellDef="let cell">{{ cell.${field} }}</button>
    </cck-calendar>
  \`,
})
export class Host {}
`;

describe('Calendar view in a strict template', { timeout: COMPILE_TIMEOUT }, () => {
  it('compiles with a two-way signal that can be undefined, a one-way view and no binding', () => {
    expect(compileStrictTemplate('calendar-view', host)).toEqual({ ok: true, output: '' });
  });
});

describe('Calendar cell in a strict template', { timeout: COMPILE_TIMEOUT }, () => {
  it('compiles a read of the text of the cell', () => {
    expect(compileStrictTemplate('calendar-cell', cellHost('text'))).toEqual({ ok: true, output: '' });
  });

  it('rejects a read of a field the cell does not have', () => {
    const result = compileStrictTemplate('calendar-cell-nope', cellHost('nope'));
    expect(result.ok).toBe(false);
    expect(result.output).toContain("Property 'nope' does not exist on type 'CalendarCellState'");
  });
});
