import { signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { render } from '@testing-library/angular';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckCalendarImports } from '@cocokits/angular/calendar';
import { dateTimeControls, dateTimeImports, type DateTimeControl } from './date-time-controls';
import { stubOverlayApis } from './overlay-stubs';

beforeEach(() => {
  stubOverlayApis();
});
afterEach(() => {
  vi.restoreAllMocks();
});

type Row = Pick<DateTimeControl, 'tag' | 'make' | 'later'>;
const day = (): Date => new Date(2026, 2, 5);
const rows: readonly Row[] = [
  ...dateTimeControls,
  { tag: 'cck-calendar', make: day, later: () => new Date(2026, 2, 9) },
  {
    tag: 'cck-range-calendar',
    make: () => ({ start: day(), end: new Date(2026, 2, 9) }),
    later: () => ({ start: day(), end: new Date(2026, 2, 12) }),
  },
];

describe.each(rows)('the identity of the value of $tag', ({ tag, make, later }) => {
  it('keeps the change of the user for the same object, and a new object of the same time takes it back', async () => {
    const value = signal(make());
    const label = signal('When');
    const { fixture } = await render(`<${tag} [attr.data-label]="label()" aria-label="When" [value]="value()" />`, {
      imports: [...dateTimeImports, ...CckCalendarImports],
      componentProperties: { value, label },
    });
    const control = fixture.debugElement.query(By.css(tag)).componentInstance as {
      readonly value: ReturnType<typeof signal<unknown>>;
    };
    // The control writes its model so when the user changes it.
    control.value.set(later());
    label.set('Day');
    await fixture.whenStable();
    expect(control.value()).toEqual(later());
    value.set(make());
    await fixture.whenStable();
    expect(control.value()).toEqual(make());
  });
});
