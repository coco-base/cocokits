import { Component } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckAutocompleteImports } from '../index';
import { activeName, gone, input } from './helpers';
import { stubOverlayApis } from './overlay-stubs';

@Component({
  imports: [...CckAutocompleteImports],
  template: `
    <form>
      <input [cckAutocomplete]="auto" aria-label="Dish" />
      <cck-autocomplete #auto="cckAutocomplete">
        <cck-autocomplete-option value="Cake">Cake</cck-autocomplete-option>
        <cck-autocomplete-option value="Pizza" disabled>Pizza</cck-autocomplete-option>
        <cck-autocomplete-option value="Burger">Burger</cck-autocomplete-option>
      </cck-autocomplete>
    </form>
    <button id="after">After</button>
  `,
})
class Host {
  readonly label = 'Dish';
}

/** Sends one keydown to the input without the browser's text editing, and tells whether the key was taken. */
function press(key: string, init: KeyboardEventInit = {}): boolean {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
  input().dispatchEvent(event);
  return event.defaultPrevented;
}

const open = (): boolean => input().getAttribute('aria-expanded') === 'true';

const EDITING_KEYS = ['Home', 'End', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'a', 'Backspace', 'Delete'];

describe('Autocomplete: keyboard', () => {
  beforeEach(() => {
    stubOverlayApis();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('ignores any key while composing: neither the list nor the highlight changes', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    expect(press('ArrowDown', { isComposing: true })).toBe(false);
    await fixture.whenStable();
    expect(open()).toBe(false);
    await user.click(input());
    await screen.findByRole('listbox');
    expect(press('ArrowDown', { isComposing: true })).toBe(false);
    await fixture.whenStable();
    expect(input().hasAttribute('aria-activedescendant')).toBe(false);
    expect(press('Escape', { isComposing: true })).toBe(false);
    await fixture.whenStable();
    expect(open()).toBe(true);
  });

  it('leaves Enter to the browser while closed, and while open with no highlight', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    input().focus();
    expect(press('Enter')).toBe(false);
    await fixture.whenStable();
    expect(open()).toBe(false);
    await user.click(input());
    await screen.findByRole('listbox');
    expect(press('Enter')).toBe(false);
    await fixture.whenStable();
    expect(open()).toBe(true);
  });

  it('stops at the ends of the list: no wrap', async () => {
    const user = userEvent.setup();
    await render(Host);
    input().focus();
    await user.keyboard('{ArrowDown}');
    await screen.findByRole('listbox');
    expect(activeName()).toBe('Cake');
    await user.keyboard('{ArrowUp}');
    expect(activeName()).toBe('Cake');
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(activeName()).toBe('Burger');
    await user.keyboard('{ArrowDown}');
    expect(activeName()).toBe('Burger');
  });

  it('closes without choosing on Shift+Tab, and moves the focus on', async () => {
    const user = userEvent.setup();
    await render(Host);
    await user.click(input());
    await user.keyboard('{ArrowDown}');
    await user.keyboard('{Shift>}{Tab}{/Shift}');
    await gone();
    expect(input().value).toBe('');
    expect(document.activeElement).not.toBe(input());
  });

  describe.each(['closed', 'open'])('with the list %s', (state) => {
    it.each(EDITING_KEYS)('never takes %s: text editing is left to the browser', async (key) => {
      const user = userEvent.setup();
      const { fixture } = await render(Host);
      if (state === 'open') {
        await user.click(input());
        await screen.findByRole('listbox');
        await user.keyboard('{ArrowDown}');
      } else {
        input().focus();
      }
      await fixture.whenStable();
      const before = activeName();
      expect(before).toBe(state === 'open' ? 'Cake' : '');
      expect(press(key)).toBe(false);
      await fixture.whenStable();
      expect(open()).toBe(state === 'open');
      expect(activeName()).toBe(before);
    });
  });
});
