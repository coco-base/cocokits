// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { frames, Picker, RangePicker, stubTopLayer, trigger } from './fixtures';

beforeEach(() => {
  stubTopLayer();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('DatePicker accessibility (axe)', () => {
  it('has no violation closed and open', async () => {
    const user = userEvent.setup();
    const { container } = render(<Picker defaultValue="2026-12-05" />);
    expect((await axe(container)).violations).toEqual([]);
    await user.click(trigger());
    await frames();
    expect((await axe(document.body)).violations).toEqual([]);
  });

  it('has no violation in a range picker, closed and open', async () => {
    const user = userEvent.setup();
    const { container } = render(<RangePicker defaultValue={{ start: '2026-12-05', end: '2026-12-12' }} />);
    expect((await axe(container)).violations).toEqual([]);
    await user.click(trigger());
    await frames();
    expect((await axe(document.body)).violations).toEqual([]);
  });
});
