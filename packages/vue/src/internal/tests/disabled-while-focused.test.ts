// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { dateTimeControls } from './date-time-controls';
import { mountControl, outside, settle, type Host, type Lock } from './date-time-host';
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

const LOCKS: readonly { readonly by: string; readonly lock: Lock }[] = [
  { by: 'its own prop', lock: 'disabled' },
  { by: 'its FormField', lock: 'field' },
  { by: 'a fieldset', lock: 'fieldset' },
];

/** What a browser does to a focused element that is disabled: the focus goes to the page, and one event tells it. */
function loseFocus(): void {
  const lost = document.activeElement;
  const swallow = (event: Event): void => {
    event.stopImmediatePropagation();
  };
  for (const type of ['focusin', 'focusout']) window.addEventListener(type, swallow, true);
  outside().focus();
  outside().blur();
  for (const type of ['focusin', 'focusout']) window.removeEventListener(type, swallow, true);
  expect(document.activeElement).toBe(document.body);
  lost?.dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true, relatedTarget: null }));
}

describe.each(dateTimeControls)('a $name that has the focus', (control) => {
  describe.each(LOCKS)('and is disabled by $by', ({ lock }) => {
    it('reports one blur, is touched and shows the value over half-typed digits', async () => {
      const host = await mountControl(control);
      const before = host.shown();
      await host.user.click(host.segment());
      await host.user.keyboard('{Backspace}');
      expect(host.shown()).not.toEqual(before);
      expect(host.report()).toEqual([1, 0, false, true]);
      await host.lock(lock);
      expect(host.root().hasAttribute('data-focused')).toBe(false);
      loseFocus();
      await settle();
      expect(host.report()).toEqual([1, 1, true, false]);
      expect(host.shown()).toEqual(before);
    });

    it('goes on with the visit when it is enabled before the browser took the focus', async () => {
      const host = await mountControl(control);
      host.segment().focus();
      await host.lock(lock);
      await host.unlock();
      expect(host.report()).toEqual([1, 0, false, true]);
      outside().focus();
      await settle();
      expect(host.report()).toEqual([1, 1, true, false]);
    });

    it('does not get the fact back when it is enabled after the focus was lost', async () => {
      const host = await mountControl(control);
      host.segment().focus();
      await host.lock(lock);
      loseFocus();
      await settle();
      await host.unlock();
      expect(host.report()).toEqual([1, 1, true, false]);
      host.segment().focus();
      await settle();
      expect(host.report()).toEqual([2, 1, true, true]);
    });
  });

  it('keeps no fact when a fieldset is disabled and enabled in one tick and took the focus', async () => {
    const host = await mountControl(control);
    host.segment().focus();
    await settle();
    host.fieldset().disabled = true;
    loseFocus();
    host.fieldset().disabled = false;
    await settle();
    expect(host.report()).toEqual([1, 1, true, false]);
  });

  it('keeps the focus and reports nothing when it becomes read only', async () => {
    const host = await mountControl(control);
    host.segment().focus();
    await host.set({ readonly: true });
    expect(document.activeElement).toBe(host.segment());
    expect(host.report()).toEqual([1, 0, false, true]);
    expect(host.log).toEqual(['focus']);
  });
});

describe.each(dateTimeControls.filter(({ name }) => name.endsWith('Picker')))('the trigger of a $name', (control) => {
  it.each(LOCKS)('reports one blur when it is disabled by $by', async ({ lock }) => {
    const host = await mountControl(control);
    host.trigger().focus();
    await host.lock(lock);
    loseFocus();
    await settle();
    expect(host.report()).toEqual([1, 1, true, false]);
    expect(host.log).toEqual(['focus', 'blur']);
    await host.unlock();
    expect(host.report()).toEqual([1, 1, true, false]);
  });
});

describe('a Date field whose focused segment is removed', () => {
  it('reports no blur, is not touched, and reports the next focus once', async () => {
    const host = await mountControl(dateTimeControls[0]);
    const swallow = (event: Event): void => {
      event.stopImmediatePropagation();
    };
    host.segment().focus();
    // A browser may send no event for a removed element.
    window.addEventListener('focusout', swallow, true);
    await host.set({ locale: 'en-GB' });
    window.removeEventListener('focusout', swallow, true);
    expect(document.activeElement).toBe(document.body);
    expect(host.report()).toEqual([1, 0, false, false]);
    host.segment().focus();
    await settle();
    expect(host.report()).toEqual([2, 0, false, true]);
  });
});

describe('a Time picker with an open list that has the focus', () => {
  const control = dateTimeControls[4];
  const places = [
    { place: 'the trigger', focused: (host: Host) => host.trigger() },
    { place: 'a segment', focused: (host: Host) => host.segment() },
  ];

  /** Opens the list, puts the focus on the place and forgets the reports of the opening. */
  async function openList(focused: (host: Host) => HTMLElement): Promise<Host> {
    const host = await mountControl(control);
    await host.user.click(host.trigger());
    await screen.findByRole('listbox');
    focused(host).focus();
    await settle();
    expect(host.log).toEqual(['focus', 'open']);
    host.log.length = 0;
    return host;
  }

  describe.each(places)('on $place', ({ focused }) => {
    it.each(LOCKS)('closes with no open change and one blur when it is disabled by $by', async ({ lock }) => {
      const host = await openList(focused);
      await host.lock(lock);
      loseFocus();
      await settle();
      expect(screen.queryByRole('listbox')).toBeNull();
      expect(host.log).toEqual(['blur']);
      expect(host.report()).toEqual([0, 1, true, false]);
    });

    it('closes with no open change when the browser takes the focus while it disables the fieldset', async () => {
      const host = await openList(focused);
      host.fieldset().disabled = true;
      loseFocus();
      await settle();
      expect(screen.queryByRole('listbox')).toBeNull();
      expect(host.log).toEqual(['blur']);
      expect(host.report()).toEqual([0, 1, true, false]);
    });
  });
});
