// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { dateTimeControls } from './date-time-controls';
import { mountControl, outside, settle } from './date-time-host';
import { stubOverlayBrowser } from './stub-overlay-browser';

beforeEach(() => {
  stubOverlayBrowser();
  // A Date picker field has no name of its own in these tests.
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe.each(dateTimeControls)('the visit of a $name', (control) => {
  it('reports one focus with its event, nothing between two segments, and one blur with touched on leaving', async () => {
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    const host = await mountControl(control, { onFocus, onBlur });
    const [first, second] = screen.getAllByRole('spinbutton');
    first.focus();
    second.focus();
    first.focus();
    await settle();
    expect(onFocus.mock.calls).toEqual([[expect.any(FocusEvent)]]);
    expect(onBlur).not.toHaveBeenCalled();
    expect(host.root().hasAttribute('data-touched')).toBe(false);
    outside().focus();
    await settle();
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onBlur.mock.calls).toEqual([[expect.any(FocusEvent)]]);
    expect(host.root().hasAttribute('data-touched')).toBe(true);
  });

  it('reports one focus for focus() from code', async () => {
    const host = await mountControl(control);
    host.callFocus();
    await settle();
    expect(document.activeElement).toBe(screen.getAllByRole('spinbutton')[0]);
    expect(host.report()).toEqual([1, 0, false, true]);
  });
});

describe.each(dateTimeControls.filter(({ name }) => name.endsWith('Picker')))('the popup of a $name', (control) => {
  it('reports nothing on the way to the trigger, on opening and on Escape', async () => {
    const host = await mountControl(control);
    host.segment().focus();
    host.trigger().focus();
    await host.user.keyboard('{Enter}');
    await settle();
    expect(host.log).toEqual(['focus', 'open']);
    await host.user.keyboard('{Escape}');
    await settle();
    expect(host.log).toEqual(['focus', 'open', 'open']);
    expect(document.activeElement).toBe(host.trigger());
    expect(host.root().hasAttribute('data-touched')).toBe(false);
  });

  it('reports one blur when it closes and the focus is elsewhere', async () => {
    const host = await mountControl(control);
    await host.user.click(host.trigger());
    await settle();
    outside().focus();
    await host.user.keyboard('{Escape}');
    await settle();
    outside().focus();
    await settle();
    expect(host.trigger().getAttribute('aria-expanded')).toBe('false');
    expect(host.log.filter((entry) => entry === 'focus')).toHaveLength(1);
    expect(host.log.filter((entry) => entry === 'blur')).toHaveLength(1);
    expect(host.root().hasAttribute('data-touched')).toBe(true);
  });
});
