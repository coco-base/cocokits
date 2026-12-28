import { By } from '@angular/platform-browser';
import { render } from '@testing-library/angular';
import { describe, expect, it, vi } from 'vitest';
import { CckDatePickerImports, type CckDatePicker, type CckDateRangePicker } from '../index';
import { must, spinbuttons } from './fixtures';

describe.each([{ tag: 'cck-date-picker' }, { tag: 'cck-date-range-picker' }])('focus() of $tag', ({ tag }) => {
  it('focuses the first segment with the given options', async () => {
    const { fixture } = await render(`<${tag} aria-label="Visit" locale="en-US" />`, {
      imports: [...CckDatePickerImports],
    });
    const picker = fixture.debugElement.query(By.css(tag)).componentInstance as CckDatePicker | CckDateRangePicker;
    const first = must(spinbuttons()[0]);
    const focus = vi.spyOn(first, 'focus');
    picker.focus({ preventScroll: true });
    expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
    expect(document.activeElement).toBe(first);
  });
});
