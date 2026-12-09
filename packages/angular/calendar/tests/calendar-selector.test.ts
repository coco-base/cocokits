import { render } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { CckCalendarImports } from '../index';

describe('Calendar selectors', () => {
  it('creates no part from the attribute form on another element', async () => {
    const { container } = await render(
      `<div cckCalendar></div><div cckRangeCalendar></div><div cckCalendarHeading></div><div cckCalendarViewTriggerIcon></div>`,
      { imports: [...CckCalendarImports] },
    );
    expect(container.querySelector('[class*="cck-"]')).toBeNull();
  });
});
