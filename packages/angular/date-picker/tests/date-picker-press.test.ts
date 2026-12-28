import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckPopoverImports } from '@cocokits/angular/popover';
import { CckDatePickerImports } from '../index';
import {
  content,
  dayButton,
  emptyEnd,
  endTexts,
  frames,
  inField,
  must,
  pickerCases,
  root,
  segment,
  spinbuttons,
  stubOverlayApis,
  trigger,
} from './fixtures';

const imports = [...CckDatePickerImports, ...CckFormFieldImports, ...CckPopoverImports];

beforeEach(() => {
  stubOverlayApis();
});
afterEach(() => {
  vi.restoreAllMocks();
});

const page = (): HTMLElement => document.body;
const first = (): HTMLElement => must(spinbuttons()[0]);
const second = (): HTMLElement => must(spinbuttons()[1]);
const last = (): HTMLElement => must(spinbuttons().at(-1));
const literal = (): HTMLElement =>
  must(root().querySelector<HTMLElement>('.cck-date-picker__field > :not([role="spinbutton"])'));
const separator = (): HTMLElement => must(root().querySelector<HTMLElement>('.cck-date-picker__separator'));
const stopped = (markup: string): string => `<div (mousedown)="$event.stopPropagation()">${markup}</div>`;

// A dispatched press: `user-event` moves the focus by itself, as a browser does, and would hide a missing rule.
describe.each(pickerCases)('DatePicker press: $name', ({ tag, value, side, wrap }) => {
  const markup = (attrs = ''): string =>
    wrap(`<${tag} aria-label="Visit" locale="en-US" [value]="v" (touch)="touch()" ${attrs} />`);
  const setup = async (template: string) => {
    const touch = vi.fn();
    await render(template, { imports, componentProperties: { v: value, touch } });
    return touch;
  };

  it.each([
    { from: 'nothing', start: page, template: markup() },
    { from: 'a segment', start: second, template: markup() },
    { from: 'a segment, in a parent that stops the event', start: second, template: stopped(markup()) },
  ])('focuses the trigger in WebKit too, from $from, and the click opens the popup', async ({ start, template }) => {
    const user = userEvent.setup();
    const touch = await setup(template);
    start().focus();
    expect(fireEvent.mouseDown(trigger())).toBe(false);
    expect(document.activeElement).toBe(trigger());
    fireEvent.click(trigger());
    await frames();
    expect(content()).not.toBeNull();
    await user.keyboard('{Escape}');
    await frames();
    expect(document.activeElement).toBe(trigger());
    expect(root().hasAttribute('data-touched')).toBe(false);
    expect(touch).not.toHaveBeenCalled();
  });

  it.each([
    { on: 'the padding, from nothing', target: root, start: page, template: markup() },
    { on: 'the padding, from the last segment', target: root, start: last, template: markup() },
    { on: 'the padding, from the trigger', target: root, start: trigger, template: markup() },
    { on: 'a literal, from the last segment', target: literal, start: last, template: markup() },
    { on: 'the padding, in a parent that stops the event', target: root, start: last, template: stopped(markup()) },
    { on: 'the padding of a read-only picker', target: root, start: page, template: markup('readonly') },
    ...(side === undefined
      ? []
      : [{ on: 'the separator, from the last segment', target: separator, start: last, template: markup() }]),
  ])('focuses the first segment and is not leaving: $on', async ({ target, start, template }) => {
    const touch = await setup(template);
    start().focus();
    expect(fireEvent.mouseDown(target())).toBe(false);
    expect(document.activeElement).toBe(first());
    await frames();
    expect(root().hasAttribute('data-touched')).toBe(false);
    expect(touch).not.toHaveBeenCalled();
  });

  it.each([
    { on: 'the padding of a disabled picker', target: root, template: markup('disabled') },
    { on: 'the trigger of a disabled picker', target: trigger, template: markup('disabled') },
    { on: 'the disabled trigger of a read-only picker', target: trigger, template: markup('readonly') },
    { on: 'the padding in a draggable element', target: root, template: `<div draggable="true">${markup()}</div>` },
    { on: 'the trigger in a draggable element', target: trigger, template: `<div draggable="true">${markup()}</div>` },
  ])('leaves the press to the browser: $on', async ({ target, template }) => {
    await setup(template);
    expect(fireEvent.mouseDown(target())).toBe(true);
    expect(document.activeElement).toBe(document.body);
  });

  it('focuses a pressed segment and does not prevent the press', async () => {
    await setup(markup());
    expect(fireEvent.mouseDown(second())).toBe(true);
    expect(document.activeElement).toBe(second());
  });

  it.each([
    { by: 'a press on the trigger', act: (user: UserEvent) => user.click(trigger()) },
    {
      by: 'Enter on the trigger',
      act: async (user: UserEvent) => {
        trigger().focus();
        await user.keyboard('{Enter}');
      },
    },
    {
      by: 'Alt+ArrowDown on a segment',
      act: async (user: UserEvent) => {
        first().focus();
        await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
      },
    },
  ])('keeps the Popover around the picker open, opened by $by', async ({ act }) => {
    const user = userEvent.setup();
    const outerChange = vi.fn();
    await render(
      `<button [cckPopoverTriggerFor]="outer" (openChange)="outerChange($event)">Filter</button>
       <ng-template #outer><cck-popover-content aria-label="Outer">${markup()}</cck-popover-content></ng-template>`,
      { imports, componentProperties: { v: value, touch: vi.fn(), outerChange } },
    );
    const outer = (): HTMLElement | null => document.querySelector<HTMLElement>('[aria-label="Outer"]');
    await user.click(screen.getByRole('button', { name: 'Filter' }));
    await frames();
    await act(user);
    await frames();
    expect(document.activeElement).toBe(dayButton('2026-12-05'));
    await user.keyboard('{Escape}');
    await frames();
    expect(content()).toBeNull();
    expect(outer()).not.toBeNull();
    await act(user);
    await frames();
    await user.click(dayButton('2026-12-10'));
    if (side !== undefined) await user.click(dayButton('2026-12-12'));
    await frames();
    expect(content()).toBeNull();
    expect(outer()).not.toBeNull();
    expect(outerChange.mock.calls).toEqual([[true]]);
    await user.keyboard('{Escape}');
    await frames();
    expect(outer()).toBeNull();
  });
});

describe('DatePicker press', () => {
  it('leaves a press that the author prevented alone', async () => {
    await render(
      `<cck-date-picker aria-label="Visit">
        <ng-template cckDatePickerTriggerIcon><i (mousedown)="$event.preventDefault()">icon</i></ng-template>
      </cck-date-picker>`,
      { imports },
    );
    fireEvent.mouseDown(screen.getByText('icon'));
    expect(document.activeElement).toBe(document.body);
  });

  it('focuses the first segment of the start date after a press on a literal of the end date', async () => {
    await render(`<cck-date-range-picker aria-label="Visit" locale="en-US" />`, { imports });
    segment('day', 'end').focus();
    await userEvent.click(must(root().querySelector('[data-position="end"] > :not([role="spinbutton"])')));
    await frames();
    expect(document.activeElement).toBe(segment('month', 'start'));
  });
});

describe('DatePicker press on its own box', () => {
  it.each(pickerCases)('$name: is not leaving, and ends in the first segment', async ({ tag, value, side, wrap }) => {
    const user = userEvent.setup();
    const touch = vi.fn();
    await render(
      `${wrap(`<${tag} aria-label="Visit" locale="en-US" [value]="v" (touch)="touch()" />`)}
      <p>outside</p>`,
      { imports, componentProperties: { v: value, touch } },
    );
    const boxes = [root(), literal(), ...(side === undefined ? [] : [separator()])];
    segment('day', side).focus();
    await user.keyboard('{Delete}');
    expect(segment('day', side).textContent).toBe('dd');
    for (const box of boxes) {
      segment('day', side).focus();
      await user.click(box);
      await frames();
      expect(document.activeElement).toBe(segment('month', side));
      expect(root().hasAttribute('data-touched')).toBe(false);
      expect(touch).not.toHaveBeenCalled();
      expect(segment('day', side).textContent).toBe('dd');
    }
    await user.click(must(document.querySelector('p')));
    await frames();
    expect(root().hasAttribute('data-touched')).toBe(true);
    expect(touch).toHaveBeenCalledOnce();
  });

  it.each(pickerCases.filter(({ side }) => side))('$name: keeps an emptied end side', async ({ tag, value, wrap }) => {
    const user = userEvent.setup();
    await render(wrap(`<${tag} aria-label="Visit" locale="en-US" [value]="v" />`), {
      imports,
      componentProperties: { v: value },
    });
    await emptyEnd(user);
    expect(endTexts()).toEqual(['mm', 'dd', 'yyyy']);
    segment('year', 'end').focus();
    await user.click(root());
    await frames();
    expect(document.activeElement).toBe(segment('month', 'start'));
    expect(endTexts()).toEqual(['mm', 'dd', 'yyyy']);
    expect(root().hasAttribute('data-touched')).toBe(false);
  });

  it.each([
    ['normal', false, ''],
    ['read-only', false, 'readonly'],
    ['disabled', true, 'disabled'],
    ['disabled by its form field', true, ''],
  ])('%s: the press keeps its default: %s', async (name, keeps, attrs) => {
    const picker = `<cck-date-picker aria-label="Visit" ${attrs} />`;
    await render(name.endsWith('form field') ? inField(picker, 'disabled') : picker, { imports });
    expect(fireEvent.mouseDown(root())).toBe(keeps);
  });
});
