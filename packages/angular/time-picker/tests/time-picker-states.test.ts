import { Component, Renderer2, signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { FormField, disabled as disabledRule, form, readonly as readonlyRule } from '@angular/forms/signals';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckLabelImports } from '@cocokits/angular/label';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { CckTimePickerImports, type CckTimePicker, type TimePickerOption } from '../index';
import { must, optionTexts, root, segment, stubOverlay, trigger } from './fixtures';
import { listGone } from './harness';

beforeEach(() => {
  stubOverlay();
});
afterEach(() => {
  vi.restoreAllMocks();
});

@Component({
  imports: [...CckTimePickerImports, ...CckFormFieldImports, ...CckLabelImports, FormField],
  template: `<form>
    @switch (source) {
      @case ('own input') {
        <cck-time-picker
          aria-label="x"
          name="at"
          [(opened)]="opened"
          (openedChange)="openedChange($event)"
          (touch)="touch()"
          [disabled]="off() === 'disabled'"
          [readonly]="off() === 'read only'"
        />
      }
      @case ('Signal Forms') {
        <cck-time-picker
          aria-label="x"
          name="at"
          [formField]="model.at"
          [(opened)]="opened"
          (openedChange)="openedChange($event)"
        />
      }
      @case ('form field') {
        <cck-form-field [disabled]="off() === 'disabled'" [readonly]="off() === 'read only'">
          <label cckLabel>x</label>
          <cck-time-picker name="at" [(opened)]="opened" (openedChange)="openedChange($event)" (touch)="touch()" />
        </cck-form-field>
      }
      @case ('fieldset') {
        <fieldset [disabled]="off() === 'disabled'">
          <cck-time-picker aria-label="x" name="at" [(opened)]="opened" (openedChange)="openedChange($event)" />
        </fieldset>
      }
    }
  </form>`,
})
class Host {
  source = '';
  readonly off = signal('');
  readonly opened = signal(false);
  readonly openedChange = vi.fn();
  readonly touch = vi.fn();
  readonly state = signal<{ at: Date | null }>({ at: null });
  readonly model = form(this.state, (path) => {
    disabledRule(path.at, { when: () => this.off() === 'disabled' });
    readonlyRule(path.at, { when: () => this.off() === 'read only' });
  });
}

const locks = [
  { source: 'own input', off: 'disabled' },
  { source: 'own input', off: 'read only' },
  { source: 'Signal Forms', off: 'disabled' },
  { source: 'Signal Forms', off: 'read only' },
  { source: 'form field', off: 'disabled' },
  { source: 'form field', off: 'read only' },
  { source: 'fieldset', off: 'disabled' },
];

describe('Time picker disabled and read only', () => {
  it.each(locks)('$off from the $source', async ({ source, off }) => {
    const { fixture } = await render(Host, {
      componentProperties: { source },
    });
    const host = fixture.componentInstance;
    host.off.set(off);
    await fixture.whenStable();
    const disabled = off === 'disabled';
    await vi.waitFor(() => {
      expect(trigger().disabled).toBe(true);
    });
    expect(segment('hour').getAttribute('tabindex')).toBe(disabled ? null : '0');
    expect(must(document.querySelector<HTMLInputElement>('input[aria-hidden="true"]')).matches(':disabled')).toBe(
      disabled,
    );
    await userEvent.click(trigger());
    // Sent to the segment itself: a disabled one takes no focus.
    fireEvent.keyDown(segment('hour'), { key: 'ArrowDown', altKey: true });
    await fixture.whenStable();
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(root().dataset.state).toBe('closed');
    expect(host.openedChange).not.toHaveBeenCalled();
  });

  it.each(
    locks.flatMap((lock) => [
      { ...lock, order: 'after the user opened it', reported: 'reported once' },
      { ...lock, order: 'after `opened` opened it', reported: 'reported once' },
      { ...lock, order: 'before `opened` becomes true', reported: 'reported once' },
      { ...lock, order: 'in one update with `opened`', reported: 'reported once' },
      { ...lock, order: 'from the start, with `opened`', reported: 'not reported' },
    ]),
  )('$off from the $source, $order: closed, and $reported', async ({ source, off, order }) => {
    const user = userEvent.setup();
    const byUser = order === 'after the user opened it';
    const openFirst = byUser || order === 'after `opened` opened it';
    const fromStart = order === 'from the start, with `opened`';
    const shown = vi.spyOn(HTMLElement.prototype, 'showPopover');
    const { fixture } = await render(Host, {
      componentProperties: { source, off: signal(fromStart ? off : ''), opened: signal(fromStart) },
    });
    const host = fixture.componentInstance;
    if (byUser) await user.click(trigger());
    else if (openFirst) host.opened.set(true);
    if (openFirst) await screen.findByRole('listbox');
    const opening = byUser ? [[true]] : [];
    expect(host.openedChange.mock.calls).toEqual(opening);
    const reports = fromStart ? opening : [...opening, [false]];

    host.off.set(off);
    if (order.startsWith('before')) await fixture.whenStable();
    host.opened.set(true);
    await vi.waitFor(() => {
      expect(trigger().disabled).toBe(true);
    });
    await fixture.whenStable();
    await listGone();
    expect(shown).toHaveBeenCalledTimes(openFirst ? 1 : 0);

    host.off.set('');
    await vi.waitFor(() => {
      expect(trigger().disabled).toBe(false);
    });
    await fixture.whenStable();
    expect(root().dataset.state).toBe('closed');
    expect(host.openedChange.mock.calls).toEqual(reports);

    await user.click(trigger());
    await screen.findByRole('listbox');
    expect(host.openedChange.mock.calls).toEqual([...reports, [true]]);
    await user.keyboard('{Escape}');
    await listGone();
    expect(host.openedChange.mock.calls).toEqual([...reports, [true], [false]]);
    expect(host.opened()).toBe(false);
  });

  it.each([{ source: 'own input' }, { source: 'form field' }, { source: 'fieldset' }])(
    'disabled from the $source: the blur it causes adds no report',
    async ({ source }) => {
      const user = userEvent.setup();
      const { fixture } = await render(Host, { componentProperties: { source } });
      const host = fixture.componentInstance;
      await user.click(trigger());
      await screen.findByRole('listbox');
      host.off.set('disabled');
      fixture.detectChanges();
      // The picker hears of its fieldset in a microtask, and renders later than that.
      await Promise.resolve();
      // The browser takes the focus off a disabled trigger by itself. jsdom does not, so another element takes it.
      const other = document.body.appendChild(document.createElement('button'));
      other.focus();
      other.remove();
      await listGone();
      await fixture.whenStable();
      expect(host.openedChange.mock.calls).toEqual([[true], [false]]);
    },
  );

  it('leaves the value on ArrowUp and Backspace in a read-only form field', async () => {
    const change = vi.fn();
    await render(
      `<cck-form-field readonly><cck-time-picker aria-label="x" locale="en-US" [value]="v" (valueChange)="change($event)" /></cck-form-field>`,
      {
        imports: [...CckTimePickerImports, ...CckFormFieldImports],
        componentProperties: { v: new Date(2026, 11, 5, 9, 30), change },
      },
    );
    segment('minute').focus();
    await userEvent.keyboard('{ArrowUp}{Backspace}{Backspace}');
    expect(segment('minute').textContent).toBe('30');
    expect(change).not.toHaveBeenCalled();
  });

  it.each(
    ['own input', 'form field'].flatMap((source) => [
      { source, place: 'the page' },
      { source, place: 'an open shadow root' },
    ]),
  )('read only from the $source while open, in $place: focus goes to the first segment', async ({ source, place }) => {
    const { fixture } = await render(Host, { componentProperties: { source } });
    const [button, hour, picker] = [trigger(), segment('hour'), root()];
    let scope: DocumentOrShadowRoot = document;
    if (place === 'an open shadow root') {
      const box = document.body.appendChild(document.createElement('div'));
      onTestFinished(() => {
        box.remove();
      });
      const shadow = box.attachShadow({ mode: 'open' });
      shadow.append(must(document.querySelector('form')));
      scope = shadow;
    }
    button.focus();
    await userEvent.keyboard('{ArrowDown}');
    await vi.waitFor(() => {
      expect(picker.dataset.state).toBe('open');
    });
    const focused = vi.spyOn(hour, 'focus');
    fixture.componentInstance.off.set('read only');
    await fixture.whenStable();
    // Without the option a browser shows no focus on a read-only segment when the mouse opened the list.
    expect(focused.mock.calls).toEqual([[{ focusVisible: true }]]);
    expect(picker.dataset.state).toBe('closed');
    expect(scope.activeElement).toBe(hour);
    expect(picker.hasAttribute('data-touched')).toBe(false);
    expect(fixture.componentInstance.touch).not.toHaveBeenCalled();
  });
});

/** Stops each `focusout` before the page hears it: Firefox and WebKit send none for a removed element. */
function stopFocusOut(fixture: ComponentFixture<unknown>): void {
  const renderer = fixture.debugElement.injector.get(Renderer2);
  const stop = (event: Event): void => {
    event.stopImmediatePropagation();
  };
  onTestFinished(renderer.listen('window', 'focusout', stop, { capture: true }));
}

describe('Time picker openedChange', () => {
  /** A picker with the reports of the user, and its two methods. */
  const setup = async (attributes = '', properties: Record<string, unknown> = {}) => {
    const onOpened = vi.fn();
    const { fixture } = await render(
      `<cck-time-picker #picker aria-label="x" ${attributes} (openedChange)="onOpened($event)" />`,
      { imports: [...CckTimePickerImports], componentProperties: { onOpened, ...properties } },
    );
    const picker = fixture.debugElement.children[0]?.references.picker as CckTimePicker;
    return { picker, fixture, onOpened, user: userEvent.setup() };
  };

  it('reports the Escape that closes a list opened by open(), and nothing before', async () => {
    const { picker, onOpened, user } = await setup();
    picker.open();
    await screen.findByRole('listbox');
    expect(onOpened).not.toHaveBeenCalled();
    await user.keyboard('{Escape}');
    await listGone();
    expect(onOpened.mock.calls).toEqual([[false]]);
  });

  it('reports nothing for open() and close()', async () => {
    const { picker, onOpened } = await setup();
    picker.open();
    await screen.findByRole('listbox');
    picker.close();
    await listGone();
    expect(onOpened).not.toHaveBeenCalled();
  });

  it('reports the opening by the user after close()', async () => {
    const { picker, onOpened, user } = await setup();
    await user.click(trigger());
    await screen.findByRole('listbox');
    picker.close();
    await listGone();
    await user.click(trigger());
    await screen.findByRole('listbox');
    expect(onOpened.mock.calls).toEqual([[true], [true]]);
  });

  it.each(['disabled', 'readonly'])('open() does nothing while %s, also later', async (fact) => {
    const locked = signal(true);
    const { picker, fixture, onOpened } = await setup(`[${fact}]="locked()"`, { locked });
    // Unlocked in the same turn: an opening that only waits would show now.
    picker.open();
    locked.set(false);
    await fixture.whenStable();
    expect(trigger().disabled).toBe(false);
    expect(root().dataset.state).toBe('closed');
    expect(onOpened).not.toHaveBeenCalled();
  });

  it.each([
    {
      name: 'open(), also when an option comes in the same turn',
      attributes: '',
      options: [{ value: '09:00', label: '9' }],
    },
    { name: '`opened`', attributes: '[opened]="true"', options: [] },
  ])('stays closed without an option, with no report: $name', async ({ attributes, options }) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const given = signal<TimePickerOption[]>([]);
    const { picker, fixture, onOpened } = await setup(`[options]="given()" ${attributes}`, { given });
    if (options.length > 0) picker.open();
    given.set(options);
    await fixture.whenStable();
    expect(root().dataset.state).toBe('closed');
    expect(onOpened).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledOnce();
  });

  it.each([
    { name: 'a time of disabled', attributes: '[disabled]="held()"' },
    { name: 'a time of read only', attributes: '[readonly]="held()"' },
    { name: 'a time without an option', attributes: '[options]="held() ? [] : given"' },
  ])('after $name, a bound `opened` opens the list only once it was false', async ({ attributes }) => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const [held, isOpen] = [signal(true), signal(true)];
    const given: TimePickerOption[] = [{ value: '09:00', label: '9' }];
    const { fixture, onOpened, user } = await setup(`[(opened)]="isOpen" ${attributes}`, { held, isOpen, given });
    const write = async (value: boolean): Promise<string | undefined> => {
      isOpen.set(value);
      await fixture.whenStable();
      return root().dataset.state;
    };
    expect(root().dataset.state).toBe('closed');
    held.set(false);
    await fixture.whenStable();
    expect(root().dataset.state).toBe('closed');
    expect(isOpen()).toBe(true);
    expect(await write(true)).toBe('closed');
    expect(await write(false)).toBe('closed');
    expect(await write(true)).toBe('open');
    expect(onOpened).not.toHaveBeenCalled();

    held.set(true);
    await write(false);
    await write(true);
    held.set(false);
    await fixture.whenStable();
    expect(root().dataset.state).toBe('closed');
    expect(onOpened.mock.calls).toEqual([[false]]);
    await user.click(trigger());
    expect(root().dataset.state).toBe('open');
    expect(onOpened.mock.calls).toEqual([[false], [true]]);
  });

  it('keeps a two-way bound signal and the list in step', async () => {
    const isOpen = signal(false);
    const { fixture, user } = await setup('[(opened)]="isOpen"', { isOpen });
    isOpen.set(true);
    await fixture.whenStable();
    await screen.findByRole('listbox');
    isOpen.set(false);
    await fixture.whenStable();
    await listGone();
    await user.click(trigger());
    await screen.findByRole('listbox');
    expect(isOpen()).toBe(true);
    await user.keyboard('{Escape}');
    await listGone();
    expect(isOpen()).toBe(false);
  });
});

describe('Time picker data-focused when the layout changes', () => {
  it.each([
    { name: 'goes with the removed segment', focused: (): HTMLElement => segment('second'), after: false },
    { name: 'stays when the trigger has the focus', focused: trigger, after: true },
  ])('$name', async ({ focused, after }) => {
    const picker = `<cck-time-picker aria-label="x" locale="en-US" [granularity]="granularity" />`;
    const { rerender, fixture } = await render(picker, {
      imports: [...CckTimePickerImports],
      componentProperties: { granularity: 'second' },
    });
    focused().focus();
    await fixture.whenStable();
    expect(root().hasAttribute('data-focused')).toBe(true);
    stopFocusOut(fixture);
    await rerender({ componentProperties: { granularity: 'minute' } });
    await fixture.whenStable();
    expect(document.activeElement).toBe(after ? trigger() : document.body);
    expect(root().hasAttribute('data-focused')).toBe(after);
    expect(root().hasAttribute('data-touched')).toBe(false);
  });
});

describe('Time picker names', () => {
  it.each([
    { name: 'no label', template: `<cck-time-picker />`, trigger: 'Choose time', list: null },
    {
      name: 'aria-label',
      template: `<cck-time-picker aria-label="Start" />`,
      trigger: 'Choose time, Start',
      list: 'Start',
    },
    {
      name: 'label ids',
      template: `<span id="l">Start</span><cck-time-picker aria-labelledby="l" />`,
      trigger: 'Choose time Start',
      list: 'Start',
    },
  ])('names the trigger and the list with $name', async ({ template, trigger: name, list }) => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await render(template, { imports: [...CckTimePickerImports] });
    expect(screen.getByRole('combobox', { name })).toBe(trigger());
    await userEvent.click(trigger());
    const listbox = await screen.findByRole('listbox', list === null ? undefined : { name: list });
    expect(listbox.hasAttribute('aria-label') || listbox.hasAttribute('aria-labelledby')).toBe(list !== null);
  });

  it('has the popup attributes only for the state it is in', async () => {
    await render(`<cck-time-picker aria-label="Start" />`, { imports: [...CckTimePickerImports] });
    expect(root().getAttribute('role')).toBe('group');
    expect(trigger().getAttribute('aria-haspopup')).toBe('listbox');
    expect(trigger().hasAttribute('aria-activedescendant')).toBe(false);
    await userEvent.click(trigger());
    await screen.findByRole('listbox');
    const active = must(document.getElementById(must(trigger().getAttribute('aria-activedescendant'))));
    expect(active.hasAttribute('data-highlighted')).toBe(true);
    expect(active.getAttribute('aria-selected')).toBe('false');
    expect(root().contains(screen.getByRole('listbox'))).toBe(false);
  });
});

describe('Time picker one format for segments and list', () => {
  it.each([
    {
      locale: 'en-US',
      hourCycle: undefined,
      granularity: 'minute',
      units: ['hour', 'minute', 'dayPeriod'],
      first: '9:00 AM',
    },
    { locale: 'de-DE', hourCycle: undefined, granularity: 'minute', units: ['hour', 'minute'], first: '09:00' },
    { locale: 'en-US', hourCycle: 24, granularity: 'minute', units: ['hour', 'minute'], first: '09:00' },
    {
      locale: 'en-US',
      hourCycle: undefined,
      granularity: 'second',
      units: ['hour', 'minute', 'second', 'dayPeriod'],
      first: '9:00:00 AM',
    },
    {
      locale: 'de-DE',
      hourCycle: undefined,
      granularity: 'second',
      units: ['hour', 'minute', 'second'],
      first: '09:00:00',
    },
  ])('$locale, $hourCycle, $granularity', async ({ locale, hourCycle, granularity, units, first }) => {
    await render(
      `<cck-time-picker aria-label="x" locale="${locale}" [hourCycle]="hourCycle" granularity="${granularity}" min="09:00" max="09:30" />`,
      { imports: [...CckTimePickerImports], componentProperties: { hourCycle } },
    );
    expect(screen.getAllByRole('spinbutton').map((element) => element.dataset.type)).toEqual(units);
    await userEvent.click(trigger());
    await screen.findByRole('listbox');
    expect(optionTexts()[0]).toBe(first);
  });
});
