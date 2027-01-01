import { Component, signal } from '@angular/core';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckSelectImports } from '../index';
import { gone } from './helpers';
import { stubOverlayApis } from './overlay-stubs';

@Component({
  imports: [...CckSelectImports, ...CckFormFieldImports],
  template: `
    <fieldset [disabled]="lock() === 'fieldset'">
      <cck-form-field [disabled]="lock() === 'field'" [readonly]="lock() === 'readonly field'">
        <cck-select
          filter
          aria-label="Dish"
          [disabled]="lock() === 'own'"
          [readonly]="lock() === 'readonly'"
          (touch)="log.push('touch')"
          (openedChange)="log.push('open ' + $event)"
          (selectionChange)="log.push('change')"
        >
          <cck-select-header><input cckSelectSearch aria-label="Find a dish" /></cck-select-header>
          <cck-select-option value="Pizza">Pizza</cck-select-option>
          <cck-select-option value="Pasta">Pasta</cck-select-option>
        </cck-select>
      </cck-form-field>
    </fieldset>
    <button type="button">Outside</button>
  `,
})
class Host {
  readonly lock = signal('');
  readonly log: string[] = [];
}

const trigger = (): HTMLElement => screen.getByRole('combobox', { name: 'Dish' });
const search = (): HTMLElement => screen.getByRole('combobox', { name: 'Find a dish' });
const isMarked = (): boolean => document.querySelector('cck-form-field')?.hasAttribute('data-focused') === true;
const isTouched = (): boolean => document.querySelector('cck-form-field')?.hasAttribute('data-touched') === true;

/** Sends `blur` and `focusout` when the element with the focus is removed, as Chromium does. jsdom sends nothing. */
function sendBlurOnRemoval(): void {
  const remove = Reflect.get(Element.prototype, 'remove');
  vi.spyOn(Element.prototype, 'remove').mockImplementation(function (this: Element) {
    const active = document.activeElement;
    if (active instanceof HTMLElement && this.contains(active)) active.blur();
    remove.call(this);
  });
}

describe.each([
  { engine: 'no event when the search is removed (Firefox, WebKit)', sends: false },
  { engine: 'blur when the search is removed (Chromium)', sends: true },
])('Select with the focus in its search, $engine', ({ sends }) => {
  beforeEach(stubOverlayApis);
  afterEach(() => {
    vi.restoreAllMocks();
  });

  /** Opens the list and waits for the focus in the search. */
  const openList = async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    const { lock, log } = fixture.componentInstance;
    await user.click(trigger());
    await waitFor(() => {
      expect(document.activeElement).toBe(search());
    });
    // The trigger and the list are one place for the focus.
    expect(log).toEqual(['open true']);
    expect(isMarked()).toBe(true);
    expect(isTouched()).toBe(false);
    if (sends) sendBlurOnRemoval();
    log.length = 0;
    const settle = async (): Promise<void> => {
      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve, 60));
      await fixture.whenStable();
    };
    return { fixture, user, lock, log, settle };
  };

  it.each(['readonly', 'readonly field'])('gives the focus to the trigger when it turns %s', async (name) => {
    const { user, lock, log, settle } = await openList();
    lock.set(name);
    await gone();
    await settle();
    expect(document.activeElement).toBe(trigger());
    expect(log).toEqual(['open false']);
    expect(isMarked()).toBe(true);
    expect(isTouched()).toBe(false);
    await user.tab();
    await settle();
    expect(log).toEqual(['open false', 'touch']);
    expect(isMarked()).toBe(false);
  });

  it.each(['own', 'field', 'fieldset'])('is left once when it is disabled by %s', async (name) => {
    const { user, lock, log, settle } = await openList();
    lock.set(name);
    await gone();
    await settle();
    expect(log).toEqual(['open false', 'touch']);
    expect(isMarked()).toBe(false);
    expect(isTouched()).toBe(true);
    lock.set('');
    await settle();
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(isMarked()).toBe(false);
    trigger().focus();
    await settle();
    expect(isMarked()).toBe(true);
    await user.tab();
    await settle();
    expect(log).toEqual(['open false', 'touch', 'touch']);
  });

  it.each([
    ['Escape', '{Escape}', ['open false']],
    ['a choice', '{Enter}', ['change', 'open false']],
  ])('goes on with the visit when %s closes the list', async (_name, key, reports) => {
    const { user, log, settle } = await openList();
    await user.keyboard(key);
    await gone();
    await settle();
    expect(document.activeElement).toBe(trigger());
    expect(log).toEqual(reports);
    expect(isMarked()).toBe(true);
  });

  it.each(['open', 'closing'])('reports nothing when it goes away with its list %s', async (state) => {
    const { fixture, user, log, settle } = await openList();
    if (state === 'closing') await user.keyboard('{Escape}');
    log.length = 0;
    const errors = vi.spyOn(console, 'error');
    fixture.destroy();
    await settle();
    expect(errors).not.toHaveBeenCalled();
    expect(log).toEqual([]);
  });

  it('is left once when the user presses outside the open list', async () => {
    const { user, log, settle } = await openList();
    await user.click(screen.getByRole('button', { name: 'Outside' }));
    await gone();
    await settle();
    expect(log.filter((entry) => entry === 'touch')).toHaveLength(1);
    expect(isMarked()).toBe(false);
  });
});
