import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { By } from '@angular/platform-browser';
import { describe, expect, it, vi } from 'vitest';
import { CckCalendarImports, type CckCalendar, type CckRangeCalendar } from '../index';
import { cell } from './helpers';

const imports = [...CckCalendarImports];
const roots = ['cck-calendar', 'cck-range-calendar'] as const;

async function setup(tag: string, attributes = ''): Promise<CckCalendar | CckRangeCalendar> {
  const { fixture } = await render(`<${tag} defaultFocusedValue="2026-12-05" ${attributes} aria-label="Date" />`, {
    imports,
  });
  return fixture.debugElement.query(By.css(tag)).componentInstance as CckCalendar | CckRangeCalendar;
}

describe.each(roots)('%s focus()', (tag) => {
  it('focuses the day with the tab stop', async () => {
    const calendar = await setup(tag);
    expect(document.activeElement).toBe(document.body);
    calendar.focus();
    expect(document.activeElement).toBe(cell('2026-12-05'));
  });

  it('passes the options to that element', async () => {
    const calendar = await setup(tag);
    const focus = vi.spyOn(cell('2026-12-05'), 'focus');
    calendar.focus({ preventScroll: true });
    expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
  });

  it('follows the focus stop after a move', async () => {
    const user = userEvent.setup();
    const calendar = await setup(tag);
    calendar.focus();
    await user.keyboard('{ArrowRight}');
    (document.activeElement as HTMLElement).blur();
    calendar.focus();
    expect(document.activeElement).toBe(cell('2026-12-06'));
  });

  it('does nothing in a disabled calendar', async () => {
    const calendar = await setup(tag, 'disabled');
    calendar.focus();
    expect(document.activeElement).toBe(document.body);
  });
});
