import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckLabelImports } from '@cocokits/angular/label';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CckDateFieldImports } from '../index';
import { must, segment } from './fixtures';

const imports = [...CckDateFieldImports, ...CckFormFieldImports, ...CckLabelImports];
const template = `<cck-form-field><label cckLabel>Day</label><cck-date-field locale="en-US" /></cck-form-field>
  <p>Text below</p><button type="button">Other</button>`;

const root = (): HTMLElement => screen.getByRole('group', { name: 'Day' });
const literal = (): HTMLElement => must(root().querySelector<HTMLElement>('[data-type="literal"]'));

/** What a browser asks before it places the caret; `false` when it was refused. */
const askForCaret = (): boolean =>
  screen.getByText('Text below').dispatchEvent(new Event('selectstart', { bubbles: true, cancelable: true }));

describe('Date field press outside the field', () => {
  afterEach(() => {
    Reflect.deleteProperty(document, 'caretPositionFromPoint');
  });

  it('leaves no segment focused and no data-focused, and marks the field touched', async () => {
    await render(template, { imports });
    segment('month').focus();
    await vi.waitFor(() => {
      expect(root().hasAttribute('data-focused')).toBe(true);
    });
    await userEvent.click(screen.getByText('Text below'));
    await vi.waitFor(() => {
      expect(root().hasAttribute('data-focused')).toBe(false);
    });
    expect(document.activeElement).toBe(document.body);
    expect(root().hasAttribute('data-touched')).toBe(true);
  });

  it('refuses a caret that would go into a segment, and not the press', async () => {
    await render(template, { imports });
    // jsdom places no caret: this says where the browser would put it.
    Object.defineProperty(document, 'caretPositionFromPoint', {
      configurable: true,
      value: () => ({ offsetNode: segment('month'), offset: 0 }),
    });
    expect(fireEvent.mouseDown(screen.getByText('Text below'))).toBe(true);
    expect(askForCaret()).toBe(false);
    fireEvent.mouseUp(screen.getByText('Text below'));
    expect(askForCaret()).toBe(true);
  });

  it('leaves a press on something focusable to the browser', async () => {
    await render(template, { imports });
    segment('day').focus();
    expect(fireEvent.mouseDown(screen.getByRole('button', { name: 'Other' }))).toBe(true);
    expect(document.activeElement).toBe(segment('day'));
  });
});

describe('Date field press on its own box', () => {
  const field = `<cck-date-field aria-label="Day" locale="en-US" />`;
  const stopped = `<div (mousedown)="$event.stopPropagation()">${field}</div>`;

  it('focuses a pressed segment and does not prevent the press', async () => {
    await render(field, { imports });
    segment('day').focus();
    expect(fireEvent.mouseDown(segment('year'))).toBe(true);
    expect(document.activeElement).toBe(segment('year'));
  });

  it.each([
    { name: 'the padding, from nothing', target: root, from: null, markup: field },
    { name: 'the padding, from the second segment', target: root, from: 'day', markup: field },
    { name: 'a literal, from nothing', target: literal, from: null, markup: field },
    { name: 'a literal, from the second segment', target: literal, from: 'day', markup: field },
    { name: 'the padding, from nothing, in a parent that stops it', target: root, from: null, markup: stopped },
    {
      name: 'the padding, from the second segment, in a parent that stops it',
      target: root,
      from: 'day',
      markup: stopped,
    },
    { name: 'a literal, from nothing, in a parent that stops it', target: literal, from: null, markup: stopped },
    {
      name: 'a literal, from the second segment, in a parent that stops it',
      target: literal,
      from: 'day',
      markup: stopped,
    },
  ])('focuses the first segment and is not leaving: $name', async ({ target, from, markup }) => {
    const { fixture } = await render(markup, { imports });
    if (from !== null) segment(from).focus();
    await userEvent.click(target());
    await fixture.whenStable();
    expect(document.activeElement).toBe(segment('month'));
    expect(root().hasAttribute('data-focused')).toBe(true);
    expect(root().hasAttribute('data-touched')).toBe(false);
  });

  it('leaves a press on a disabled field to the browser', async () => {
    await render(`<cck-date-field aria-label="Day" locale="en-US" disabled />`, { imports });
    expect(fireEvent.mouseDown(root())).toBe(true);
    expect(document.activeElement).toBe(document.body);
  });
});
