import { signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckDialogImports } from '@cocokits/angular/dialog';
import { CckTimePickerImports, type TimePickerOpenChangeDetails, type TimePickerOpenChangeReason } from '../index';
import { activeText, must, root, segment, stubOverlay, trigger } from './fixtures';
import { at, listShown, outside } from './harness';

const imports = [...CckTimePickerImports, ...CckDialogImports];
const picker = `<cck-time-picker aria-label="Start" locale="en-US" min="09:00" max="11:00"`;

beforeEach(() => {
  stubOverlay();
});
afterEach(() => {
  vi.restoreAllMocks();
});

const list = (): HTMLElement | null => screen.queryByRole('listbox');

/** Lets the timers of a press and the exit of the list run. */
const frames = (): Promise<void> =>
  new Promise((resolve) => {
    requestAnimationFrame(() => {
      setTimeout(resolve, 20);
    });
  });

/** A tap: the focus moves before the click, where the list hears of the press. */
const tap = (user: UserEvent, target: HTMLElement): Promise<unknown> => user.pointer({ keys: '[TouchA]', target });

/** Renders a picker at 10:00 before a button that is outside it. `refuse` lists the reasons the predicate refuses. */
async function setup(attributes: string, refuse: readonly TimePickerOpenChangeReason[] = []) {
  const [isOpen, disabled, readonly] = [signal(false), signal(false), signal(false)];
  const log: string[] = [];
  const mayClose = vi.fn((details: TimePickerOpenChangeDetails) => !refuse.includes(details.reason));
  const { fixture } = await render(
    `${picker} [value]="v" [opened]="isOpen()" [disabled]="disabled()" [readonly]="readonly()" (blur)="log.push('blur')"
        (openedChange)="log.push('open ' + $event)" (valueChange)="log.push('value')"
        (optionSelected)="log.push('optionSelected')" ${attributes} />
      <button type="button">Outside</button>`,
    { imports, componentProperties: { v: at(10, 0), isOpen, disabled, readonly, log, mayClose } },
  );
  return { fixture, isOpen, disabled, readonly, log, mayClose, user: userEvent.setup() };
}
type View = Awaited<ReturnType<typeof setup>>;

/** Opens the list with the focus on the trigger or on a segment, moves the highlight and forgets the reports. */
async function openOn(on: 'the trigger' | 'a segment', { user, log, fixture }: View): Promise<HTMLElement> {
  await user.click(trigger());
  await listShown();
  await user.keyboard('{ArrowDown}');
  const target = on === 'a segment' ? segment('minute') : trigger();
  target.focus();
  await fixture.whenStable();
  expect(activeText()).toBe('10:30 AM');
  log.length = 0;
  return target;
}

const refusals = [
  { by: 'disableClose', attributes: 'disableClose', asked: 0 },
  { by: 'closePredicate', attributes: '[closePredicate]="mayClose"', asked: 1 },
];

describe.each(refusals)('Time picker: a close that $by refuses', ({ attributes, asked }) => {
  const reasons: readonly TimePickerOpenChangeReason[] = ['escape', 'outside-press', 'trigger', 'select', 'blur'];

  it.each(['the trigger', 'a segment'] as const)(
    'stays open with the same highlight after Escape on %s, and is asked once',
    async (on) => {
      const view = await setup(attributes, reasons);
      const target = await openOn(on, view);
      await view.user.keyboard('{Escape}');
      await frames();
      expect(list()).not.toBeNull();
      expect(activeText()).toBe('10:30 AM');
      expect(document.activeElement).toBe(target);
      expect(view.log).toEqual([]);
      expect(view.mayClose).toHaveBeenCalledTimes(asked);
    },
  );

  it.each([
    { how: 'a mouse', press: (user: UserEvent) => user.click(outside()), reports: [] },
    // The focus left before the picker could refuse, so that visit has ended.
    { how: 'touch', press: (user: UserEvent) => tap(user, outside()), reports: ['blur'] },
  ])('stays open after a press outside with $how, and is asked once', async ({ press, reports }) => {
    const view = await setup(attributes, reasons);
    await openOn('the trigger', view);
    await press(view.user);
    await frames();
    expect(list()).not.toBeNull();
    expect(activeText()).toBe('10:30 AM');
    expect(document.activeElement).toBe(trigger());
    expect(view.log).toEqual(reports);
    expect(view.mayClose).toHaveBeenCalledTimes(asked);
  });

  it('keeps a Dialog around it open after a refused Escape', async () => {
    const mayClose = vi.fn(() => false);
    // jsdom does not show a dialog, so its content has no role.
    HTMLDialogElement.prototype.show = vi.fn();
    await render(
      `<button [cckDialogTriggerFor]="dialog" [modal]="false">Order</button>
       <ng-template #dialog><dialog cckDialogContent aria-label="Order">${picker} ${attributes} /></dialog></ng-template>`,
      { imports, componentProperties: { mayClose } },
    );
    const user = userEvent.setup();
    await user.click(screen.getByText('Order'));
    await frames();
    const button = must(document.querySelector<HTMLElement>('.cck-time-picker__trigger'));
    await user.click(button);
    await frames();
    const shown = (): unknown => ({
      list: button.getAttribute('aria-expanded'),
      dialog: document.querySelector('dialog') !== null,
    });
    await user.keyboard('{Escape}');
    await frames();
    expect(shown()).toEqual({ list: 'true', dialog: true });
    // The document hears an Escape that no control of the picker had.
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    await frames();
    expect(shown()).toEqual({ list: 'true', dialog: true });
    expect(mayClose).toHaveBeenCalledTimes(asked * 2);
  });

  it('always closes when the focus leaves, without asking', async () => {
    const view = await setup(attributes, reasons);
    await openOn('the trigger', view);
    await view.user.tab();
    await frames();
    expect(document.activeElement).toBe(outside());
    expect(list()).toBeNull();
    expect(view.log).toEqual(['open false', 'blur']);
    expect(view.mayClose).not.toHaveBeenCalled();
  });

  it.each(['opened', 'disabled', 'readonly'] as const)('closes with %s without asking', async (by) => {
    const view = await setup(attributes, reasons);
    view.isOpen.set(true);
    await listShown();
    if (by === 'opened') view.isOpen.set(false);
    else view[by].set(true);
    await view.fixture.whenStable();
    await frames();
    expect(list()).toBeNull();
    expect(view.log).toEqual(by === 'opened' ? [] : ['open false']);
    expect(view.mayClose).not.toHaveBeenCalled();
  });
});

describe('Time picker: disableClose', () => {
  it.each([
    { name: 'a choice', act: (user: UserEvent) => user.click(screen.getByRole('option', { name: '10:00 AM' })) },
    { name: 'a press on the trigger', act: (user: UserEvent) => user.click(trigger()) },
  ])('$name closes the list', async ({ act }) => {
    const view = await setup('disableClose');
    await openOn('the trigger', view);
    await act(view.user);
    await frames();
    expect(list()).toBeNull();
    expect(view.log[0]).toBe('open false');
  });
});

describe('Time picker: closePredicate', () => {
  it('reports the choice and stays open after a refused choice, and a second choice works', async () => {
    const view = await setup('[closePredicate]="mayClose"', ['select']);
    await openOn('the trigger', view);
    await view.user.click(screen.getByRole('option', { name: '9:30 AM' }));
    await view.fixture.whenStable();
    expect(list()).not.toBeNull();
    expect(activeText()).toBe('9:30 AM');
    expect(view.log).toEqual(['value', 'optionSelected']);
    await view.user.keyboard('{ArrowDown}{Enter}');
    await view.fixture.whenStable();
    expect(list()).not.toBeNull();
    expect(root().querySelector('[data-type="minute"]')?.textContent).toBe('00');
    expect(view.log).toEqual(['value', 'optionSelected', 'value', 'optionSelected']);
    expect(view.mayClose).toHaveBeenCalledTimes(2);
  });

  it('stays open after a refused press on the trigger', async () => {
    const view = await setup('[closePredicate]="mayClose"', ['trigger']);
    await openOn('the trigger', view);
    await view.user.click(trigger());
    await frames();
    expect(list()).not.toBeNull();
    expect(activeText()).toBe('10:30 AM');
    expect(view.log).toEqual([]);
  });

  it('gets the reason and the event, and is not asked for an open', async () => {
    const view = await setup('[closePredicate]="mayClose"', ['escape', 'outside-press', 'trigger', 'select']);
    await openOn('the trigger', view);
    expect(view.mayClose).not.toHaveBeenCalled();
    await view.user.keyboard('{Escape}');
    await view.user.click(outside());
    await view.user.click(trigger());
    await view.user.keyboard('{Enter}');
    expect(view.mayClose.mock.calls.map(([{ reason, event }]) => [reason, event?.type])).toEqual([
      ['escape', 'keydown'],
      ['outside-press', 'pointerdown'],
      ['trigger', 'click'],
      ['select', 'keydown'],
    ]);
  });

  it('closes on an accepted press with touch, with the reason of the press', async () => {
    const view = await setup('[closePredicate]="mayClose"');
    await openOn('the trigger', view);
    await tap(view.user, outside());
    await frames();
    expect(list()).toBeNull();
    expect(document.activeElement).toBe(outside());
    expect(view.mayClose.mock.calls.map(([{ reason }]) => reason)).toEqual(['outside-press']);
    expect(view.log).toEqual(['blur', 'open false']);
    expect(root().hasAttribute('data-touched')).toBe(true);
  });
});
