// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup } from '@testing-library/vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { mountView, picker, rangePicker, settle, stubTopLayer, trigger } from './fixtures';

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('DatePicker accessibility (axe)', () => {
  it('has no violation closed and open', async () => {
    const user = userEvent.setup();
    const { container } = mountView(() => picker({ defaultValue: '2026-12-05' }));
    expect((await axe(container)).violations).toEqual([]);
    await user.click(trigger());
    await settle();
    expect((await axe(document.body)).violations).toEqual([]);
  });

  it('has no violation in a range picker, closed and open', async () => {
    const user = userEvent.setup();
    const { container } = mountView(() => rangePicker({ defaultValue: { start: '2026-12-05', end: '2026-12-12' } }));
    expect((await axe(container)).violations).toEqual([]);
    await user.click(trigger());
    await settle();
    expect((await axe(document.body)).violations).toEqual([]);
  });
});
