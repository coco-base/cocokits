import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { fireEvent, render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckSelectImports } from '../index';
import { gone, nextTask } from './helpers';
import { stubOverlayApis } from './overlay-stubs';

@Component({
  imports: [...CckSelectImports, ...CckFormFieldImports],
  template: `
    <cck-form-field>
      <cck-select
        filter
        aria-label="Dish"
        [multiple]="multiple()"
        [disableClose]="refuse()"
        (touch)="log.push('blur')"
        (openedChange)="log.push('open ' + $event)"
        (selectionChange)="log.push('value ' + $event.value)"
      >
        <cck-select-header><input cckSelectSearch aria-label="Find a dish" /></cck-select-header>
        <cck-select-option value="Pizza">A Pizza</cck-select-option>
        <cck-select-option value="Pasta">A Pasta</cck-select-option>
        <cck-select-footer><button type="button">Add</button></cck-select-footer>
      </cck-select>
    </cck-form-field>
    <button type="button">Outside</button>
  `,
})
class Host {
  readonly multiple = signal(false);
  readonly refuse = signal(false);
  readonly log: string[] = [];
}

@Component({
  imports: [ReactiveFormsModule, ...CckSelectImports],
  template: `
    <cck-select filter aria-label="Dish" ngNoCva [formControl]="control">
      <cck-select-header><input cckSelectSearch aria-label="Find a dish" /></cck-select-header>
      <cck-select-option value="Pizza">A Pizza</cck-select-option>
    </cck-select>
    <button type="button">Outside</button>
  `,
})
class FormHost {
  readonly control = new FormControl<string | null>(null);
}

const trigger = (): HTMLElement => screen.getByRole('combobox', { name: 'Dish' });
const search = (): HTMLElement => screen.getByRole('combobox', { name: 'Find a dish' });
const outside = (): HTMLElement => screen.getByRole('button', { name: 'Outside' });
const isMarked = (): boolean => document.querySelector('cck-form-field')?.hasAttribute('data-focused') === true;

/** Presses with a finger. The browser moves the focus after the finger went up and before the `click`. */
function tap(element: HTMLElement): void {
  fireEvent.pointerDown(element, { pointerType: 'touch' });
  fireEvent.pointerUp(element, { pointerType: 'touch' });
  element.focus();
  element.click();
}

describe('Select with a search, one place for the focus', () => {
  beforeEach(stubOverlayApis);
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const setup = async (facts: { multiple?: boolean; refuse?: boolean } = {}) => {
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    fixture.componentInstance.multiple.set(facts.multiple === true);
    fixture.componentInstance.refuse.set(facts.refuse === true);
    await fixture.whenStable();
    await user.click(trigger());
    await waitFor(() => {
      expect(document.activeElement).toBe(search());
    });
    const { log } = fixture.componentInstance;
    log.length = 0;
    const settle = async (): Promise<void> => {
      await nextTask(60);
      await fixture.whenStable();
    };
    return { user, log, settle };
  };

  it('chooses the highlighted option and is left once by a press outside', async () => {
    const { user, log, settle } = await setup();
    await user.click(outside());
    await gone();
    await settle();
    expect(log).toEqual(['open false', 'value Pizza', 'blur']);
    expect(document.activeElement).toBe(outside());
    expect(isMarked()).toBe(false);
  });

  it.each([
    ['a press outside', () => fireEvent.pointerDown(outside(), { pointerType: 'mouse' })],
    ['Tab', () => fireEvent.keyDown(search(), { key: 'Tab' })],
    ['Shift+Tab', () => fireEvent.keyDown(search(), { key: 'Tab', shiftKey: true })],
  ])('moves the focus to the trigger at once on %s, so the browser goes on from there', async (_name, act) => {
    const { log } = await setup();
    act();
    expect(document.activeElement).toBe(trigger());
    expect(log).toEqual(['open false', 'value Pizza']);
    expect(isMarked()).toBe(true);
  });

  it('closes a multiple Select without a change on a press outside', async () => {
    const { user, log, settle } = await setup({ multiple: true });
    await user.click(outside());
    await gone();
    await settle();
    expect(log).toEqual(['open false', 'blur']);
  });

  it('keeps the focus in the search and reports nothing when a tap outside is refused', async () => {
    const { log, settle } = await setup({ refuse: true });
    tap(outside());
    await settle();
    expect(document.activeElement).toBe(search());
    expect(log).toEqual([]);
    expect(isMarked()).toBe(true);
  });

  it('is left once by a tap outside', async () => {
    const { log, settle } = await setup();
    tap(outside());
    await gone();
    await settle();
    expect(log).toEqual(['open false', 'value Pizza', 'blur']);
    expect(document.activeElement).toBe(outside());
  });

  it('chooses the highlighted option when code moves the focus out of the search', async () => {
    const { log, settle } = await setup();
    outside().focus();
    await gone();
    await settle();
    expect(log).toEqual(['open false', 'value Pizza', 'blur']);
    expect(document.activeElement).toBe(outside());
  });

  it('stays open when the focus moves from the search to the footer', async () => {
    const { log, settle } = await setup();
    screen.getByRole('button', { name: 'Add' }).focus();
    await settle();
    expect(screen.getByRole('listbox')).toBeTruthy();
    expect(log).toEqual([]);
  });

  it('keeps the focus in the search while the trigger is pressed, and the click closes the list', async () => {
    const { log, settle } = await setup();
    // Without the default action WebKit does not take the focus off the search.
    expect(fireEvent.mouseDown(trigger())).toBe(false);
    trigger().click();
    await gone();
    await settle();
    expect(document.activeElement).toBe(trigger());
    expect(log).toEqual(['open false']);
  });

  it('is not left when the window goes to the background', async () => {
    const { log, settle } = await setup();
    search().dispatchEvent(new FocusEvent('blur'));
    search().dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    await settle();
    expect(log).toEqual([]);
    expect(isMarked()).toBe(true);
  });

  it('gives the letters typed right after the open to the search', async () => {
    const user = userEvent.setup({ delay: null });
    const { fixture } = await render(Host);
    await user.click(trigger());
    await user.keyboard('pas{Enter}');
    await gone();
    expect(fixture.componentInstance.log).toEqual(['open true', 'open false', 'value Pasta']);
  });

  it('touches the control of a reactive form only when the focus leaves', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(FormHost);
    const { control } = fixture.componentInstance;
    const openList = async (): Promise<void> => {
      await user.click(trigger());
      await waitFor(() => {
        expect(document.activeElement).toBe(search());
      });
    };
    await openList();
    await user.keyboard('{Escape}');
    await gone();
    await nextTask(60);
    expect(control.touched).toBe(false);
    await openList();
    await user.click(outside());
    await gone();
    expect(control.value).toBe('Pizza');
    expect(control.touched).toBe(true);
  });
});
