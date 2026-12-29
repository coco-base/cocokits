import { Component, signal, viewChild } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { fireEvent, render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckSelect, CckSelectImports } from '../index';
import { gone, must, nextTask } from './helpers';
import { stubOverlayApis } from './overlay-stubs';

@Component({
  imports: [...CckSelectImports, ...CckFormFieldImports],
  template: `
    <cck-form-field>
      <cck-select
        [filter]="filter()"
        aria-label="Dish"
        [multiple]="multiple()"
        [disableClose]="refuse()"
        [closePredicate]="mayClose"
        (touch)="log.push('blur')"
        (openedChange)="tell('open ' + $event)"
        (selectionChange)="tell('value ' + $event.value)"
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
  readonly filter = signal(true);
  readonly log: string[] = [];
  readonly select = viewChild.required<CckSelect>(CckSelect);
  /** The reason of the closes the app refuses. */
  refusedReason = '';
  readonly mayClose = ({ reason }: { reason: string }): boolean => reason !== this.refusedReason;
  /** The app moves the focus out when it hears this report. */
  movesOn = '';
  /** The app closes the list when it hears this report. */
  closesOn = '';

  tell(report: string): void {
    this.log.push(report);
    if (report === this.movesOn) outside().focus();
    if (report === this.closesOn) this.select().close();
  }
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
    return { user, log, settle, select: fixture.componentInstance.select() };
  };

  it('chooses the highlighted option and is left once by a press outside', async () => {
    const { user, log, settle } = await setup();
    await user.click(outside());
    await gone();
    await settle();
    expect(log).toEqual(['value Pizza', 'open false', 'blur']);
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
    expect(log).toEqual(['value Pizza', 'open false']);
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
    expect(log).toEqual(['value Pizza', 'open false', 'blur']);
    expect(document.activeElement).toBe(outside());
  });

  it('chooses the highlighted option when code moves the focus out of the search', async () => {
    const { log, settle } = await setup();
    outside().focus();
    await gone();
    await settle();
    expect(log).toEqual(['value Pizza', 'open false', 'blur']);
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

  it('gives the focus to the trigger and is not left when code closes the list', async () => {
    const { log, settle, select } = await setup();
    select.close();
    await gone();
    await settle();
    expect(document.activeElement).toBe(trigger());
    expect(log).toEqual(['open false']);
    expect(isMarked()).toBe(true);
  });

  it('gives the letters typed right after the open to the search', async () => {
    const user = userEvent.setup({ delay: null });
    const { fixture } = await render(Host);
    await user.click(trigger());
    await user.keyboard('pas{Enter}');
    await gone();
    expect(fixture.componentInstance.log).toEqual(['open true', 'value Pasta', 'open false']);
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

  it('gives a key that comes before the render of the list to the search', async () => {
    const { fixture } = await render(Host);
    trigger().focus();
    // Plain events: `fireEvent` renders after each one, and no render runs between two fast keys.
    for (const key of ['ArrowDown', 'p']) trigger().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    expect(document.activeElement).toBe(search());
    fireEvent.keyDown(search(), { key: 'Escape' });
    await fixture.whenStable();
  });

  it('gives the focus to a pressed button of the footer, and keeps it on a press beside one', async () => {
    const { log, settle } = await setup();
    const add = screen.getByRole('button', { name: 'Add' });
    expect(fireEvent.mouseDown(must(add.parentElement))).toBe(false);
    expect(document.activeElement).toBe(search());
    expect(fireEvent.mouseDown(search())).toBe(true);
    expect(fireEvent.mouseDown(add)).toBe(false);
    expect(document.activeElement).toBe(add);
    // The button opens a dialog: that is no choice.
    outside().focus();
    await settle();
    expect(log).toEqual(['blur']);
  });

  it.each(['Escape', 'Enter'])('has the focus on the trigger as soon as %s closes the list', async (key) => {
    const { log, settle } = await setup();
    fireEvent.keyDown(search(), { key });
    expect(document.activeElement).toBe(trigger());
    await gone();
    await settle();
    expect(document.activeElement).toBe(trigger());
    expect(log).not.toContain('blur');
    expect(isMarked()).toBe(true);
  });

  it.each(
    [true, false].flatMap((filter) =>
      ['{Enter}', '{Tab}', 'option', 'press', 'focus'].map((way) => [filter, way] as const),
    ),
  )('filter %s: tells the value first and then the close, by %s', async (filter, way) => {
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    const { log, filter: hasFilter } = fixture.componentInstance;
    hasFilter.set(filter);
    await fixture.whenStable();
    await user.click(trigger());
    await nextTask(60);
    log.length = 0;
    if (way === 'option') await user.click(screen.getByRole('option', { name: 'A Pizza' }));
    else if (way === 'press') await user.click(outside());
    else if (way === 'focus') outside().focus();
    else await user.keyboard(way);
    await gone();
    await nextTask(60);
    expect(log.filter((report) => report !== 'blur')).toEqual(['value Pizza', 'open false']);
  });

  it('keeps one report of the close when the app closes the list in the value report', async () => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    await userEvent.click(trigger());
    await nextTask(60);
    host.log.length = 0;
    host.closesOn = 'value Pizza';
    fireEvent.keyDown(search(), { key: 'Enter' });
    await gone();
    expect(host.log).toEqual(['value Pizza', 'open false']);
  });

  it.each([
    [true, '{ArrowDown}{Enter}', 'value Pasta', ['value Pasta', 'open false']],
    [true, '{ArrowDown}{Enter}', 'open false', ['value Pasta', 'open false']],
    [true, '{ArrowDown}{Escape}', 'open false', ['open false']],
    [false, '{ArrowDown}{Enter}', 'value Pasta', ['value Pasta', 'open false']],
    [false, '{ArrowDown}{Escape}', 'open false', ['open false']],
  ])('filter %s, %s: leaves the focus where the app puts it on "%s"', async (filter, keys, movesOn, reports) => {
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    host.filter.set(filter);
    host.movesOn = movesOn;
    await fixture.whenStable();
    await user.click(trigger());
    await nextTask(60);
    host.log.length = 0;
    await user.keyboard(keys);
    await gone();
    await nextTask(60);
    await fixture.whenStable();
    expect(host.log.filter((line) => line !== 'blur')).toEqual(reports);
    expect(host.log.filter((line) => line === 'blur')).toHaveLength(1);
    expect(document.activeElement).toBe(outside());
    expect(isMarked()).toBe(false);
  });

  it.each([true, false])('filter %s: keeps the chosen value when the close is refused', async (filter) => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    host.filter.set(filter);
    host.movesOn = 'value Pasta';
    host.refusedReason = 'select';
    await fixture.whenStable();
    await userEvent.click(trigger());
    await nextTask(60);
    host.log.length = 0;
    // A tap moves no highlight: it is still on the first option.
    fireEvent.click(screen.getByRole('option', { name: 'A Pasta' }));
    await gone();
    expect(host.log.filter((report) => report !== 'blur')).toEqual(['value Pasta', 'open false']);
  });
});
