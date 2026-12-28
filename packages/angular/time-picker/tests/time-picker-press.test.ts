import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckTimePickerImports } from '../index';
import { must, root, segment, stubOverlay, trigger } from './fixtures';

beforeEach(() => {
  stubOverlay();
});
afterEach(() => {
  vi.restoreAllMocks();
});

const imports = [...CckTimePickerImports];
const picker = (attrs = ''): string => `<cck-time-picker aria-label="At" locale="en-US" ${attrs} />`;
const stopped = (markup: string): string => `<div (mousedown)="$event.stopPropagation()">${markup}</div>`;
const icon = (): HTMLElement => must(trigger().querySelector<HTMLElement>('.cck-time-picker__trigger-icon'));
const literal = (): HTMLElement => must(root().querySelector<HTMLElement>('[data-type="literal"]'));
const page = (): HTMLElement => document.body;
const first = (): HTMLElement => segment('hour');
const second = (): HTMLElement => segment('minute');

describe('Time picker press', () => {
  it('leaves a press on page text outside the picker to the browser', async () => {
    await render(`${picker()}<p>Text below</p>`, { imports });
    second().focus();
    expect(fireEvent.mouseDown(screen.getByText('Text below'))).toBe(true);
  });

  it('keeps typing after a press on a segment', async () => {
    await render(picker(), { imports });
    await userEvent.click(segment('hour'));
    await userEvent.keyboard('2');
    expect(segment('hour').textContent).toBe('2');
    expect(document.activeElement).toBe(segment('minute'));
  });

  // A dispatched press: `user-event` moves the focus by itself, as a browser does, and would hide a missing rule.
  it.each([
    { name: 'the trigger, from nothing', target: trigger, from: page, markup: picker(), focused: trigger },
    { name: 'the trigger, from a segment', target: trigger, from: second, markup: picker(), focused: trigger },
    { name: 'the icon, from nothing', target: icon, from: page, markup: picker(), focused: trigger },
    { name: 'the icon, from a segment', target: icon, from: second, markup: picker(), focused: trigger },
    {
      name: 'the trigger, in a parent that stops the event',
      target: trigger,
      from: second,
      markup: stopped(picker()),
      focused: trigger,
    },
    { name: 'the padding, from the trigger', target: root, from: trigger, markup: picker(), focused: first },
    { name: 'the padding, from the second segment', target: root, from: second, markup: picker(), focused: first },
    { name: 'a literal, from the trigger', target: literal, from: trigger, markup: picker(), focused: first },
    { name: 'a literal, from the second segment', target: literal, from: second, markup: picker(), focused: first },
    {
      name: 'the padding, in a parent that stops the event',
      target: root,
      from: trigger,
      markup: stopped(picker()),
      focused: first,
    },
    {
      name: 'the padding, with the list open',
      target: root,
      from: trigger,
      markup: picker('[opened]="true"'),
      focused: first,
    },
    {
      name: 'a literal, with the list open',
      target: literal,
      from: second,
      markup: picker('[opened]="true"'),
      focused: first,
    },
  ])('focuses the trigger or the first segment and is not leaving: $name', async (press) => {
    const { fixture } = await render(press.markup, { imports });
    await fixture.whenStable();
    press.from().focus();
    const state = root().getAttribute('data-state');
    expect(state).toBe(press.markup.includes('opened') ? 'open' : 'closed');
    expect(fireEvent.mouseDown(press.target())).toBe(false);
    await fixture.whenStable();
    expect(document.activeElement).toBe(press.focused());
    expect(root().hasAttribute('data-touched')).toBe(false);
    expect(root().getAttribute('data-state')).toBe(state);
  });

  it.each([
    { name: 'the trigger of a disabled picker', target: trigger, markup: picker('disabled') },
    { name: 'the padding of a disabled picker', target: root, markup: picker('disabled') },
    { name: 'the trigger in a draggable element', target: trigger, markup: `<div draggable="true">${picker()}</div>` },
    { name: 'the padding in a draggable element', target: root, markup: `<div draggable="true">${picker()}</div>` },
  ])('leaves the press to the browser: $name', async ({ target, markup }) => {
    await render(markup, { imports });
    expect(fireEvent.mouseDown(target())).toBe(true);
    expect(document.activeElement).toBe(document.body);
  });
});
