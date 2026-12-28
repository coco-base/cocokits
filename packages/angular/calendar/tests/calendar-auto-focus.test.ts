import { signal } from '@angular/core';
import { render } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { CckCalendarImports } from '../index';
import { cell, must } from './helpers';

const imports = [...CckCalendarImports];
const roots = ['cck-calendar', 'cck-range-calendar'] as const;

describe.each(roots)('%s autoFocus', (tag) => {
  it('focuses the day with the tab stop after mount', async () => {
    await render(`<${tag} defaultFocusedValue="2026-12-05" autoFocus aria-label="Date" />`, { imports });
    expect(document.activeElement).toBe(cell('2026-12-05'));
    expect(must(document.querySelector(tag)).hasAttribute('autofocus')).toBe(false);
  });

  it('without it the focus stays', async () => {
    await render(`<${tag} defaultFocusedValue="2026-12-05" aria-label="Date" />`, { imports });
    expect(document.activeElement).toBe(document.body);
  });

  it('set to true later: the focus stays', async () => {
    const on = signal(false);
    const { fixture } = await render(`<${tag} [autoFocus]="on()" aria-label="Date" />`, {
      imports,
      componentProperties: { on },
    });
    on.set(true);
    await fixture.whenStable();
    expect(document.activeElement).toBe(document.body);
  });

  it.each([
    { view: 'month', value: '2026-12-01' },
    { view: 'year', value: '2026-01-01' },
  ])('in the $view view it focuses that cell', async ({ view, value }) => {
    await render(`<${tag} defaultFocusedValue="2026-12-05" defaultView="${view}" autoFocus aria-label="Date" />`, {
      imports,
    });
    expect(document.activeElement).toBe(cell(value));
  });

  it('a disabled calendar takes no focus', async () => {
    await render(`<${tag} autoFocus disabled aria-label="Date" />`, { imports });
    expect(document.activeElement).toBe(document.body);
  });

  it('reports no focused date', async () => {
    const reports: Date[] = [];
    await render(`<${tag} autoFocus (focusedValueChange)="reports.push($event)" aria-label="Date" />`, {
      imports,
      componentProperties: { reports },
    });
    expect(document.activeElement?.matches('.cck-calendar__cell-trigger')).toBe(true);
    expect(reports).toEqual([]);
  });
});
