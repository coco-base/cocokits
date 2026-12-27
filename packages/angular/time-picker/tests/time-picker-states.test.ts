import { Component, Renderer2, signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { FormField, disabled as disabledRule, form, readonly as readonlyRule } from '@angular/forms/signals';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckLabelImports } from '@cocokits/angular/label';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { CckTimePickerImports } from '../index';
import { must, optionTexts, root, segment, stubOverlay, trigger } from './fixtures';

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
          <cck-time-picker name="at" [(opened)]="opened" (openedChange)="openedChange($event)" />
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
  readonly state = signal<{ at: Date | null }>({ at: null });
  readonly model = form(this.state, (path) => {
    disabledRule(path.at, { when: () => this.off() === 'disabled' });
    readonlyRule(path.at, { when: () => this.off() === 'read only' });
  });
}

describe('Time picker disabled and read only', () => {
  it.each([
    { source: 'own input', off: 'disabled' },
    { source: 'own input', off: 'read only' },
    { source: 'Signal Forms', off: 'disabled' },
    { source: 'Signal Forms', off: 'read only' },
    { source: 'form field', off: 'disabled' },
    { source: 'form field', off: 'read only' },
    { source: 'fieldset', off: 'disabled' },
  ])('$off from the $source', async ({ source, off }) => {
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
    expect(host.opened()).toBe(false);
    expect(host.openedChange).not.toHaveBeenCalled();
    host.opened.set(true);
    await fixture.whenStable();
    await vi.waitFor(() => {
      expect(host.opened()).toBe(false);
    });
  });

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

  it('moves focus from the trigger to the first segment when read only while open', async () => {
    const { fixture } = await render(Host, { componentProperties: { source: 'own input' } });
    trigger().focus();
    await userEvent.keyboard('{ArrowDown}');
    await screen.findByRole('listbox');
    fixture.componentInstance.off.set('read only');
    await fixture.whenStable();
    await vi.waitFor(() => {
      expect(document.activeElement).toBe(segment('hour'));
    });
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
