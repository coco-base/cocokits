import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { CckDatePickerImports } from '../index';
import { content, frames, stubOverlayApis, trigger } from './fixtures';

const imports = [...CckDatePickerImports];

beforeEach(stubOverlayApis);
afterEach(() => {
  vi.restoreAllMocks();
});

describe('Date picker accessibility', () => {
  it.each([
    ['Date picker', `<main><cck-date-picker aria-label="Visit" locale="en-US" [value]="v" name="visit" /></main>`],
    [
      'Date range picker',
      `<main><cck-date-range-picker aria-label="Trip" locale="en-US" [value]="r" startName="a" endName="b" /></main>`,
    ],
  ])('%s has no axe violations closed or open', async (_name, template) => {
    const user = userEvent.setup();
    await render(template, {
      imports,
      componentProperties: {
        v: new Date(2026, 11, 5),
        r: { start: new Date(2026, 11, 5), end: new Date(2026, 11, 12) },
      },
    });
    expect((await axe(document.body)).violations).toEqual([]);
    await user.click(trigger());
    await frames();
    expect(content()).not.toBeNull();
    expect((await axe(document.body)).violations).toEqual([]);
  });
});
