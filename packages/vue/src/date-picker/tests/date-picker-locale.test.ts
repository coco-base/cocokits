// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup } from '@testing-library/vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { content, dayButton, mountView, must, picker, root, settle, stubTopLayer, trigger, ymd } from './fixtures';

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('DatePicker with a Persian locale', () => {
  it('shows Persian segments and a Persian heading, and reports a Gregorian Date', async () => {
    const user = userEvent.setup();
    const onValue = vi.fn();
    mountView(() => picker({ locale: 'fa-IR', defaultValue: '2026-12-05', 'onUpdate:modelValue': onValue }));
    const texts = [...root().querySelectorAll('[role="spinbutton"]')].map((element) => element.textContent);
    expect(texts).toEqual(['۱۴۰۵', '۹', '۱۴']);
    await user.click(trigger());
    await settle();
    expect(must(content()?.querySelector('.cck-calendar__heading')).textContent).toBe('۱۴۰۵ آذر');
    await user.click(dayButton('2026-12-10'));
    expect(onValue).toHaveBeenCalledTimes(1);
    const picked = onValue.mock.calls[0]?.[0] as Date;
    expect(picked).toBeInstanceOf(Date);
    expect(ymd(picked)).toBe('2026-12-10');
  });
});
