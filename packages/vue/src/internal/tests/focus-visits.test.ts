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

describe.each(dateTimeControls.filter(({ name }) => /^Date.*Picker$/.test(name)))(
  'the exit animation of the popup of a $name',
  (control) => {
    /** Opens the popup, locks the picker and ends the visit; the day stays until `finish`. */
    const closeByLock = async () => {
      const host = await mountControl(control);
      await host.user.click(host.trigger());
      await settle();
      const day = document.activeElement as HTMLElement;
      const content = day.closest<HTMLElement>('.cck-date-picker__content');
      if (content === null) throw new Error('Expected the focus on a day of the popup.');
      let finish: () => void = () => undefined;
      const finished = new Promise<void>((resolve) => {
        finish = resolve;
      });
      const exit = {
        finished,
        animationName: 'exit',
        playState: 'running',
        effect: { getComputedTiming: () => ({ endTime: 300 }) },
      } as unknown as Animation;
      content.getAnimations = () => [exit];
      await host.lock('disabled');
      expect(day.isConnected).toBe(true);
      await vi.waitFor(() => {
        expect(host.report().slice(0, 2)).toEqual([1, 1]);
      });
      const unlock = async (): Promise<void> => {
        finish();
        await settle();
        expect(day.isConnected).toBe(false);
        await host.unlock();
      };
      return { host, day, unlock };
    };

    it('does not cost the next visit its focus event when a lock closed the popup', async () => {
      const { host, day, unlock } = await closeByLock();
      // Chromium sends this when the focused day is removed; jsdom sends nothing.
      day.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
      await unlock();
      host.segment().focus();
      await settle();
      expect(host.report().slice(0, 2)).toEqual([2, 1]);
    });

    it('reports nothing when the focus moves to an element outside, also with a late event of the day', async () => {
      const { host, day, unlock } = await closeByLock();
      const outside = document.body.appendChild(document.createElement('button'));
      // The disabled trigger cannot take the focus back.
      expect(document.activeElement).toBe(document.body);
      outside.focus();
      day.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: outside }));
      await unlock();
      expect(host.report().slice(0, 2)).toEqual([1, 1]);
      host.segment().focus();
      await settle();
      expect(host.report().slice(0, 2)).toEqual([2, 1]);
      outside.remove();
    });
  },
);
