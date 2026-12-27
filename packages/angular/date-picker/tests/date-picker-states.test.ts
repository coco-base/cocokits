import { Renderer2 } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckDatePickerImports } from '../index';
import {
  content,
  dayButton,
  emptyEnd,
  endTexts,
  frames,
  hiddenInputs,
  inField,
  must,
  pickerCases,
  root,
  segment,
  spinbuttons,
  stubOverlayApis,
  trigger,
} from './fixtures';

const imports = [...CckDatePickerImports, ...CckFormFieldImports];
const value = new Date(2026, 11, 5);

beforeEach(() => {
  stubOverlayApis();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('DatePicker disabled and read-only', () => {
  it.each([
    ['normal', '', { tabindex: true, triggerDisabled: false, opens: true, inputDisabled: false }],
    ['readonly', 'readonly', { tabindex: true, triggerDisabled: true, opens: false, inputDisabled: false }],
    ['disabled', 'disabled', { tabindex: false, triggerDisabled: true, opens: false, inputDisabled: true }],
  ])('%s', async (_name, attrs, expected) => {
    const user = userEvent.setup();
    await render(`<cck-date-picker aria-label="Visit" locale="en-US" name="visit" [value]="v" ${attrs} />`, {
      imports,
      componentProperties: { v: value },
    });
    expect(spinbuttons().every((element) => element.hasAttribute('tabindex') === expected.tabindex)).toBe(true);
    expect(trigger().hasAttribute('disabled')).toBe(expected.triggerDisabled);
    expect(hiddenInputs()[0]?.disabled).toBe(expected.inputDisabled);
    await user.click(trigger());
    segment('day').focus();
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await frames();
    expect(content() !== null).toBe(expected.opens);
  });
});

describe('DatePicker touched and focused', () => {
  it('is not touched by moving from a segment to the trigger or into the popup, and is touched by leaving all', async () => {
    const user = userEvent.setup();
    await render(
      `<cck-date-picker aria-label="Visit" locale="en-US" [value]="v" /><button type="button">after</button>`,
      {
        imports,
        componentProperties: { v: value },
      },
    );
    segment('day').focus();
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(trigger());
    expect(root().hasAttribute('data-touched')).toBe(false);
    await user.keyboard('{Enter}');
    await frames();
    expect(root().hasAttribute('data-touched')).toBe(false);
    await user.keyboard('{Escape}');
    await frames();
    expect(root().hasAttribute('data-touched')).toBe(false);
    await user.tab();
    await frames();
    expect(root().hasAttribute('data-touched')).toBe(true);
  });

  it('tracks data-focused while a segment has focus', async () => {
    const user = userEvent.setup();
    await render(`<cck-date-picker aria-label="Visit" locale="en-US" [value]="v" />`, {
      imports,
      componentProperties: { v: value },
    });
    expect(root().hasAttribute('data-focused')).toBe(false);
    await user.click(segment('day'));
    expect(root().hasAttribute('data-focused')).toBe(true);
    await user.tab();
    await user.tab();
    expect(root().hasAttribute('data-focused')).toBe(false);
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

describe('DatePicker data-focused when minView removes a segment', () => {
  it.each([
    { name: 'goes with the removed segment', focused: 'day', after: false },
    { name: 'stays when another segment has the focus', focused: 'month', after: true },
  ])('$name', async ({ focused, after }) => {
    const picker = `<cck-date-picker aria-label="Visit" locale="en-US" [minView]="minView" (touch)="touch()" />`;
    const touch = vi.fn();
    const { rerender, fixture } = await render(picker, { imports, componentProperties: { minView: 'day', touch } });
    segment(focused).focus();
    await fixture.whenStable();
    expect(root().hasAttribute('data-focused')).toBe(true);
    stopFocusOut(fixture);
    await rerender({ componentProperties: { minView: 'month', touch } });
    await fixture.whenStable();
    expect(spinbuttons()).toHaveLength(2);
    expect(document.activeElement).toBe(after ? segment(focused) : document.body);
    expect(root().hasAttribute('data-focused')).toBe(after);
    expect(root().hasAttribute('data-touched')).toBe(false);
    expect(touch).not.toHaveBeenCalled();
  });
});

describe('DatePicker naming', () => {
  it('warns once in development when nothing names the picker', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await render(`<cck-date-picker locale="en-US" />`, { imports });
    await frames();
    expect(warn.mock.calls.filter(([message]) => String(message).includes('has no accessible name'))).toHaveLength(1);
  });
});

const pickers = [
  ['date', 'cck-date-picker'],
  ['range', 'cck-date-range-picker'],
] as const;
const range = { start: new Date(2026, 11, 5), end: new Date(2026, 11, 9) };
const bare = (markup: string): string => markup;

describe('DatePicker opening is not leaving', () => {
  const places = [
    ['standalone', bare],
    ['in a form field', (markup: string) => inField(markup)],
  ] as const;
  const cases = pickers.flatMap(([kind, tag]) =>
    places.map(([place, wrap]) => [`${kind}, ${place}`, kind, tag, wrap] as const),
  );

  async function setup(markup: string, componentProperties: Record<string, unknown>) {
    const touch = vi.fn();
    await render(`${markup}<p>outside</p>`, {
      imports: [...imports, ReactiveFormsModule],
      componentProperties: { ...componentProperties, touch },
    });
    return { user: userEvent.setup(), touch };
  }

  /** What a browser sends when the page becomes inert: the focus is on the page, and no new element is named. */
  async function blurToPage(from: HTMLElement): Promise<void> {
    const focused = must(document.activeElement as HTMLElement | null);
    focused.blur();
    fireEvent.focusOut(from, { relatedTarget: null });
    await frames();
    focused.focus();
  }

  const leave = async (user: ReturnType<typeof userEvent.setup>): Promise<void> => {
    await user.click(must(document.querySelector('p')));
    await frames();
  };

  it.each(cases)('%s: a required empty picker stays valid while it opens', async (_name, kind, tag, wrap) => {
    const { user, touch } = await setup(
      wrap(`<${tag} ngNoCva [formControl]="control" aria-label="Visit" locale="en-US" (touch)="touch()" />`),
      { control: new FormControl(null, (c) => Validators.required(c)) },
    );
    const side = kind === 'range' ? 'start' : undefined;
    const untouched = (): void => {
      expect(root().hasAttribute('data-touched')).toBe(false);
      expect(root().hasAttribute('data-invalid')).toBe(false);
      expect(touch).not.toHaveBeenCalled();
    };
    await user.click(trigger());
    await frames();
    expect(content()).not.toBeNull();
    await blurToPage(trigger());
    await blurToPage(segment('day', side));
    untouched();
    await user.keyboard('{Escape}');
    await frames();
    expect(content()).toBeNull();
    untouched();
    await leave(user);
    expect(root().hasAttribute('data-touched')).toBe(true);
    expect(root().hasAttribute('data-invalid')).toBe(true);
    expect(touch).toHaveBeenCalledOnce();
  });

  it.each(places)('keeps a half-typed range side while it opens, %s', async (_name, wrap) => {
    const { user, touch } = await setup(
      wrap(`<cck-date-range-picker aria-label="Visit" locale="en-US" [value]="v" (touch)="touch()" />`),
      { v: range },
    );
    await emptyEnd(user);
    await user.click(trigger());
    await frames();
    await blurToPage(segment('day', 'end'));
    await blurToPage(trigger());
    expect(endTexts()).toEqual(['mm', 'dd', 'yyyy']);
    await user.keyboard('{Escape}');
    await frames();
    expect(endTexts()).toEqual(['mm', 'dd', 'yyyy']);
    expect(root().hasAttribute('data-touched')).toBe(false);
    expect(touch).not.toHaveBeenCalled();
    await leave(user);
    expect(endTexts()).toEqual(['12', '9', '2026']);
    expect(root().hasAttribute('data-touched')).toBe(true);
    expect(touch).toHaveBeenCalledOnce();
  });

  it.each(cases)(
    '%s: a focusout that keeps the focus in the segment is not leaving',
    async (_name, kind, tag, wrap) => {
      const { user, touch } = await setup(wrap(`<${tag} aria-label="Visit" locale="en-US" (touch)="touch()" />`), {});
      const day = segment('day', kind === 'range' ? 'start' : undefined);
      day.focus();
      fireEvent.focusOut(day, { relatedTarget: null });
      await frames();
      expect(root().hasAttribute('data-touched')).toBe(false);
      expect(touch).not.toHaveBeenCalled();
      await leave(user);
      expect(touch).toHaveBeenCalledOnce();
    },
  );
});

describe('DatePicker closing decides whether the picker is left', () => {
  const openings = [
    { by: 'a press on the trigger', act: (user: UserEvent) => user.click(trigger()) },
    {
      by: 'Enter on the trigger',
      act: async (user: UserEvent) => {
        trigger().focus();
        await user.keyboard('{Enter}');
      },
    },
    {
      by: 'Alt+ArrowDown in a segment',
      act: async (user: UserEvent) => {
        must(spinbuttons()[0]).focus();
        await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
      },
    },
    { by: 'the parent', act: (user: UserEvent) => user.click(screen.getByRole('button', { name: 'show' })) },
  ];

  it.each(pickerCases.flatMap((picker) => openings.map((opening) => ({ ...picker, ...opening }))))(
    '$name, opened by $by: Tab and Shift+Tab around the popup and Escape are not leaving',
    async ({ tag, value: v, wrap, act }) => {
      const user = userEvent.setup();
      const touch = vi.fn();
      await render(
        `${wrap(`<${tag} #picker aria-label="Visit" locale="en-US" [value]="v" (touch)="touch()" />`)}
         <button type="button" (click)="picker.open()">show</button>`,
        { imports, componentProperties: { v, touch } },
      );
      const untouched = (): void => {
        expect(root().hasAttribute('data-touched')).toBe(false);
        expect(touch).not.toHaveBeenCalled();
      };
      await act(user);
      await frames();
      const day = document.activeElement;
      expect(must(content()).contains(day)).toBe(true);
      // Around once in each direction: every step stays in the popup, and the last one is back on the day.
      for (const shift of [false, true]) {
        do {
          await user.tab({ shift });
          expect(must(content()).contains(document.activeElement)).toBe(true);
        } while (document.activeElement !== day);
      }
      await frames();
      untouched();
      await user.keyboard('{Escape}');
      await frames();
      expect(content()).toBeNull();
      expect(document.activeElement).toBe(trigger());
      untouched();
    },
  );

  it.each(pickerCases.flatMap((picker) => ['disabled', 'readonly'].map((fact) => ({ ...picker, fact }))))(
    '$name: becomes $fact while open, and is left once',
    async ({ tag, value: v, side, inForm, fact }) => {
      const user = userEvent.setup();
      const touch = vi.fn();
      const facts = '[readonly]="ro" [disabled]="off"';
      const picker = `<${tag} aria-label="Visit" locale="en-US" [value]="v" (touch)="touch()" ${inForm ? '' : facts} />`;
      const componentProperties = { v, touch, ro: false, off: false };
      const view = await render(inForm ? inField(picker, facts) : picker, { imports, componentProperties });
      if (side === 'start') await emptyEnd(user);
      await user.click(trigger());
      await frames();
      expect(content()).not.toBeNull();
      expect(touch).not.toHaveBeenCalled();
      await view.rerender({
        componentProperties: { ...componentProperties, ro: fact === 'readonly', off: fact === 'disabled' },
      });
      await frames();
      expect(content()).toBeNull();
      expect(root().hasAttribute('data-touched')).toBe(true);
      expect(touch).toHaveBeenCalledOnce();
      if (side === 'start') expect(endTexts()).toEqual(['12', '9', '2026']);
    },
  );

  it.each(pickerCases)('$name: a timer moves the focus after a pick, and it is left once', async (picker) => {
    const user = userEvent.setup();
    const touch = vi.fn();
    const next = (): HTMLElement => screen.getByRole('textbox', { name: 'next' });
    const markup = `<${picker.tag} aria-label="Visit" locale="en-US" [value]="v" (touch)="touch()" (valueChange)="changed()" />`;
    await render(`${picker.wrap(markup)}<input aria-label="next" />`, {
      imports,
      componentProperties: {
        v: picker.value,
        touch,
        changed: () =>
          setTimeout(() => {
            next().focus();
          }),
      },
    });
    await user.click(trigger());
    await frames();
    await user.click(dayButton('2026-12-10'));
    if (picker.side === 'start') await user.click(dayButton('2026-12-12'));
    await frames();
    expect(content()).toBeNull();
    expect(document.activeElement).toBe(next());
    expect(root().hasAttribute('data-touched')).toBe(true);
    expect(touch).toHaveBeenCalledOnce();
  });

  it.each(pickerCases)('$name: a closing popup that sends the focus to no element is not leaving', async (picker) => {
    const user = userEvent.setup();
    const touch = vi.fn();
    // Chromium sends this `focusout` as it removes the focused day: the popup is closed, and the focus is not back yet.
    const changed = vi.fn((open: boolean) => {
      if (!open) must(document.activeElement as HTMLElement | null).blur();
    });
    await render(
      picker.wrap(
        `<${picker.tag} aria-label="Visit" [value]="v" (touch)="touch()" (openedChange)="changed($event)" />`,
      ),
      { imports, componentProperties: { v: picker.value, touch, changed } },
    );
    await user.click(trigger());
    await frames();
    await user.keyboard('{Escape}');
    await frames();
    expect(changed).toHaveBeenLastCalledWith(false);
    expect(document.activeElement).toBe(trigger());
    expect(root().hasAttribute('data-touched')).toBe(false);
    expect(touch).not.toHaveBeenCalled();
  });

  it('changes nothing on a focusout that keeps the focus, with a half-typed range side', async () => {
    const user = userEvent.setup();
    const touch = vi.fn();
    await render(`<cck-date-range-picker aria-label="Visit" locale="en-US" [value]="v" (touch)="touch()" />`, {
      imports,
      componentProperties: { v: range, touch },
    });
    await emptyEnd(user);
    fireEvent.focusOut(segment('year', 'end'), { relatedTarget: null });
    await frames();
    expect(document.activeElement).toBe(segment('year', 'end'));
    expect(endTexts()).toEqual(['mm', 'dd', 'yyyy']);
    expect(root().hasAttribute('data-touched')).toBe(false);
    expect(touch).not.toHaveBeenCalled();
  });
});

describe('DatePicker in a read-only or disabled form field', () => {
  const cases = pickers.flatMap(([kind, tag]) =>
    ['readonly', 'disabled'].map((fact) => [`${fact} ${kind}`, fact, tag] as const),
  );

  it.each(cases)('%s: never opens and reports nothing', async (_name, fact, tag) => {
    const user = userEvent.setup();
    const openedChange = vi.fn();
    await render(
      `${inField(`<${tag} #picker aria-label="Visit" locale="en-US" (openedChange)="openedChange($event)" />`, fact)}
      <button type="button" (click)="picker.open()">method</button>`,
      { imports, componentProperties: { openedChange } },
    );
    await user.click(must(document.querySelector<HTMLElement>('cck-form-field ~ button')));
    await frames();
    expect(content()).toBeNull();
    if (fact === 'readonly') {
      must(spinbuttons()[0]).focus();
      await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
      await frames();
      expect(content()).toBeNull();
    }
    expect(openedChange).not.toHaveBeenCalled();
  });

  it.each(cases)('%s: stays closed when the parent sets opened', async (_name, fact, tag) => {
    const view = await render(inField(`<${tag} aria-label="Visit" [opened]="o" />`, fact), {
      imports,
      componentProperties: { o: false },
    });
    view.fixture.componentInstance['o' as never] = true as never;
    view.fixture.detectChanges();
    await frames();
    expect(content()).toBeNull();
  });

  it.each(['readonly', 'disabled'])('closes an open popup when the form field becomes %s', async (fact) => {
    const change = vi.fn();
    const view = await render(
      `<cck-form-field [readonly]="ro" [disabled]="off">
        <cck-date-picker aria-label="Visit" [opened]="true" [value]="v" (valueChange)="change($event)" />
      </cck-form-field>`,
      { imports, componentProperties: { ro: false, off: false, v: value, change } },
    );
    await frames();
    expect(content()).not.toBeNull();
    await view.rerender({
      componentProperties: { ro: fact === 'readonly', off: fact === 'disabled', v: value, change },
    });
    await frames();
    expect(content()).toBeNull();
    expect(change).not.toHaveBeenCalled();
  });
  it('leaves the value on ArrowUp and Backspace when read only', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    const picker = `<cck-date-picker aria-label="Visit" locale="en-US" [value]="v" (valueChange)="change($event)" />`;
    await render(inField(picker, 'readonly'), { imports, componentProperties: { v: value, change } });
    segment('day').focus();
    await user.keyboard('{ArrowUp}{Backspace}{Backspace}');
    expect(segment('day').textContent).toBe('5');
    expect(change).not.toHaveBeenCalled();
  });
});

describe('DatePicker closed by disabled or read-only', () => {
  const cases = pickers.flatMap(([kind, tag]) =>
    ['readonly', 'disabled'].flatMap((fact) =>
      ['picker', 'form field'].map((place) => [`${fact} ${kind}, set on the ${place}`, fact, tag, place] as const),
    ),
  );

  it.each(cases)('%s: stays closed when the fact goes away', async (_name, fact, tag, place) => {
    const openedChange = vi.fn();
    const facts = '[readonly]="ro" [disabled]="off"';
    const picker = (attrs: string): string =>
      `<${tag} aria-label="Visit" ${attrs} [opened]="true" (openedChange)="openedChange($event)" />`;
    const componentProperties = { ro: false, off: false, openedChange };
    const view = await render(place === 'picker' ? picker(facts) : inField(picker(''), facts), {
      imports,
      componentProperties,
    });
    await frames();
    expect(content()).not.toBeNull();
    await view.rerender({
      componentProperties: { ...componentProperties, ro: fact === 'readonly', off: fact === 'disabled' },
    });
    await frames();
    expect(content()).toBeNull();
    await view.rerender({ componentProperties });
    await frames();
    expect(trigger().hasAttribute('disabled')).toBe(false);
    expect(content()).toBeNull();
    expect(openedChange).not.toHaveBeenCalled();
  });
});
