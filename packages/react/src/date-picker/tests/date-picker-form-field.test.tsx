// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FormField } from '../../form-field';
import { Hint } from '../../hint';
import { Label } from '../../label';
import { PopoverConfigProvider } from '../../popover';
import { DatePicker } from '../index';
import { content, frames, root, segment, stubTopLayer, trigger } from './fixtures';

beforeEach(() => {
  stubTopLayer();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const inField = (
  <FormField id="f" label={<Label>Visit</Label>} hint={<Hint>Weekdays only.</Hint>}>
    <DatePicker.Root locale="en-US" defaultValue="2026-12-05" />
  </FormField>
);

describe('DatePicker in a FormField', () => {
  it('is named by the Label, which renders no for, and the hint describes it', () => {
    render(inField);
    const picker = root();
    expect(picker.getAttribute('aria-labelledby')).toBe('f-label');
    expect(picker.id).toBe('f-control');
    expect(document.querySelector('label[for]')).toBeNull();
    const hint = screen.getByText('Weekdays only.');
    expect(picker.getAttribute('aria-describedby')).toContain(hint.id);
    expect(segment('month').getAttribute('aria-describedby')).toContain(hint.id);
  });

  it('names each segment by its unit and then by the Label', () => {
    render(inField);
    const labelledBy = screen.getAllByRole('spinbutton').map((element) => element.getAttribute('aria-labelledby'));
    expect(labelledBy).toEqual([
      'f-control-start-month f-label',
      'f-control-start-day f-label',
      'f-control-start-year f-label',
    ]);
    expect(screen.getByRole('spinbutton', { name: 'month Visit' })).toBeTruthy();
  });

  it('focuses the first segment on a press on the box outside a segment', async () => {
    const user = userEvent.setup();
    render(inField);
    await user.click(root());
    expect(document.activeElement).toBe(segment('month'));
  });

  it('shows the focus of a read-only segment after a press on the box', async () => {
    const user = userEvent.setup();
    render(
      <FormField readOnly>
        <DatePicker.Root aria-label="Visit" locale="en-US" />
      </FormField>,
    );
    const focus = vi.spyOn(segment('month'), 'focus');
    await user.click(must(document.querySelector<HTMLElement>('.cck-form-field__input-wrapper')));
    expect(document.activeElement).toBe(segment('month'));
    expect(focus.mock.calls).toEqual([[{ focusVisible: true }]]);
  });

  it('registers one control: no warning about a second control', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(inField);
    expect(warn.mock.calls.filter((call) => String(call[0]).includes('FormField holds one control'))).toEqual([]);
  });

  it('lines up the popup with the box of the field', async () => {
    const user = userEvent.setup();
    const rect = (left: number): DOMRect => ({
      left,
      right: left + 100,
      top: 0,
      bottom: 30,
      width: 100,
      height: 30,
      x: left,
      y: 0,
      toJSON: () => ({}),
    });
    render(inField);
    const wrapper = must(document.querySelector<HTMLElement>('.cck-form-field__input-wrapper'));
    const wrapperRect = vi.spyOn(wrapper, 'getBoundingClientRect').mockReturnValue(rect(40));
    vi.spyOn(root(), 'getBoundingClientRect').mockReturnValue(rect(10));
    await user.click(trigger());
    await frames();
    expect(content()).not.toBeNull();
    // The anchor is the box: the content's position reads the wrapper, not the root.
    expect(wrapperRect).toHaveBeenCalled();
  });

  it('opens the popup at the start edge of the field box', async () => {
    render(inField);
    await userEvent.setup().click(trigger());
    await frames();
    expect(content()?.getAttribute('data-align')).toBe('start');
  });

  it('keeps its own start edge inside a Popover config provider that asks for center', async () => {
    render(
      <PopoverConfigProvider align="center">
        <DatePicker.Root aria-label="Visit" locale="en-US" />
      </PopoverConfigProvider>,
    );
    await userEvent.setup().click(trigger());
    await frames();
    expect(content()?.getAttribute('data-align')).toBe('start');
  });

  it('opens a standalone popup with its left edge on the left edge of the root', async () => {
    const box = (left: number, width: number): DOMRect => new DOMRect(left, 100, width, 30);
    // jsdom has no layout: give the viewport a size, the root a box and the popup its own width.
    vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(1000);
    vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(800);
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(300);
    render(<DatePicker.Root aria-label="Visit" locale="en-US" />);
    vi.spyOn(root(), 'getBoundingClientRect').mockReturnValue(box(120, 200));
    await userEvent.setup().click(trigger());
    await frames();
    expect(content()?.getAttribute('data-align')).toBe('start');
    expect(content()?.style.left).toBe('120px');
  });

  it('lets an align on the popup win', async () => {
    render(
      <DatePicker.Root aria-label="Visit" locale="en-US">
        <DatePicker.Field />
        <DatePicker.Trigger />
        <DatePicker.Content align="end" />
      </DatePicker.Root>,
    );
    await userEvent.setup().click(trigger());
    await frames();
    expect(content()?.getAttribute('data-align')).toBe('end');
  });

  it('shows invalid after the user left it, and the error of the field', () => {
    render(
      <FormField id="g" label={<Label>Visit</Label>} error="Pick a weekday.">
        <DatePicker.Root locale="en-US" min="2026-12-10" defaultValue="2026-12-05" touched />
      </FormField>,
    );
    expect(root().hasAttribute('data-invalid')).toBe(true);
    expect(screen.getByText('Pick a weekday.')).toBeTruthy();
  });
});

function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Expected a value.');
  return value;
}
