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

describe('Calendar view in a strict template', { timeout: COMPILE_TIMEOUT }, () => {
  it('compiles with a two-way signal that can be undefined, a one-way view and no binding', () => {
    expect(compileStrictTemplate('calendar-view', host)).toEqual({ ok: true, output: '' });
  });
});
