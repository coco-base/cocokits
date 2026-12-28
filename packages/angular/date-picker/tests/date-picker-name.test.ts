import { Component, signal } from '@angular/core';
import { FormField, form } from '@angular/forms/signals';
import { render } from '@testing-library/angular';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckDatePickerImports, type DateRange } from '../index';
import { hiddenInputs, must, shown, stubOverlayApis } from './fixtures';

const imports = [...CckDatePickerImports];
const range = { start: new Date(2026, 11, 5), end: new Date(2026, 11, 12) };
const sent = (): [string, unknown][] => [...new FormData(must(document.querySelector('form')))];

beforeEach(() => {
  stubOverlayApis();
});
afterEach(() => {
  vi.restoreAllMocks();
});

@Component({
  imports: [FormField, ...CckDatePickerImports],
  template: `<form><cck-date-range-picker aria-label="Trip" locale="en-US" [formField]="f.trip" /></form>`,
})
class SignalHost {
  readonly state = signal<{ trip: DateRange | null }>({ trip: range });
  readonly f = form(this.state);
}

describe('DatePicker name', () => {
  it('a range picker with a name and without startName and endName sends nothing', async () => {
    await render(`<form><cck-date-range-picker aria-label="Trip" name="trip" [value]="v" /></form>`, {
      imports,
      componentProperties: { v: range },
    });
    expect(hiddenInputs()).toHaveLength(0);
    expect(sent()).toEqual([]);
    expect(document.querySelector('cck-date-range-picker')?.hasAttribute('name')).toBe(false);
  });

  it('a Signal Forms field binds to a range picker', async () => {
    const error = vi.spyOn(console, 'error');
    const { fixture } = await render(SignalHost);
    await fixture.whenStable();
    expect(shown()).toEqual(['12', '5', '2026', '12', '12', '2026']);
    expect(sent()).toEqual([]);
    expect(error).not.toHaveBeenCalled();
  });

  it('a single picker sends its value under the name', async () => {
    await render(`<form><cck-date-picker aria-label="Visit" name="visit" [value]="v" /></form>`, {
      imports,
      componentProperties: { v: range.start },
    });
    expect(sent()).toEqual([['visit', '2026-12-05']]);
  });
});
