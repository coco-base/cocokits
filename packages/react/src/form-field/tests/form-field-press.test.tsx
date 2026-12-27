// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DateField } from '../../date-field';
import { DatePicker } from '../../date-picker';
import { Label } from '../../label';
import { NumberField } from '../../number-field';
import { FormField } from '../index';

afterEach(() => {
  cleanup();
  document.getSelection()?.removeAllRanges();
});

const box = (): Element => {
  const element = document.querySelector('.cck-form-field__input-wrapper');
  if (!element) throw new Error('Expected the box of the field.');
  return element;
};

// Dispatched events: jsdom has no drag, and a browser sends the click of a drag to the parent of both ends.
describe.each([
  { name: 'a Date field', control: <DateField.Root locale="en-US" defaultValue="2026-12-05" /> },
  { name: 'a Date picker', control: <DatePicker.Root locale="en-US" defaultValue="2026-12-05" /> },
])('FormField press with $name', ({ control }) => {
  const setup = () => {
    render(
      <FormField label={<Label>Day</Label>} prefix="P">
        {control}
      </FormField>,
    );
    const [first, second] = screen.getAllByRole('spinbutton');
    act(() => {
      second.focus();
    });
    return { first, second, root: screen.getByRole('group') };
  };

  it('keeps the focus in a segment when the press began there and ended elsewhere in the box', () => {
    const { second, root } = setup();
    for (const end of [root, box()]) {
      document.getSelection()?.selectAllChildren(second);
      fireEvent.mouseDown(second);
      fireEvent.mouseUp(end);
      fireEvent.click(end);
      expect(document.activeElement).toBe(second);
    }
  });

  it('focuses the first segment when the press began on the box, and after a click made by code', () => {
    const { first, second } = setup();
    fireEvent.mouseDown(box());
    fireEvent.mouseUp(second);
    fireEvent.click(box());
    expect(document.activeElement).toBe(first);
    act(() => {
      second.focus();
    });
    fireEvent.click(box());
    expect(document.activeElement).toBe(first);
  });
});

it('asks for the focus look for segments only, not for the input of a Number field', () => {
  render(
    <FormField label={<Label>Amount</Label>}>
      <NumberField.Root>
        <NumberField.Input />
      </NumberField.Root>
    </FormField>,
  );
  const focus = vi.spyOn(screen.getByRole('spinbutton'), 'focus');
  fireEvent.click(box());
  expect(focus.mock.calls).toEqual([[]]);
});
