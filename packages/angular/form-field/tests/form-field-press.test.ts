import { fireEvent, render, screen } from '@testing-library/angular';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CckDateFieldImports } from '../../date-field';
import { CckDatePickerImports } from '../../date-picker';
import { CckLabelImports } from '../../label';
import { CckNumberFieldImports } from '../../number-field';
import { CckFormFieldImports } from '../index';
import { must } from './queries';

const imports = [
  ...CckFormFieldImports,
  ...CckLabelImports,
  ...CckDateFieldImports,
  ...CckDatePickerImports,
  ...CckNumberFieldImports,
];

afterEach(() => {
  document.getSelection()?.removeAllRanges();
});

const box = (): Element => must(document.querySelector('.cck-form-field__input-wrapper'));
const inField = (control: string): string => `<cck-form-field><label cckLabel>Day</label>${control}</cck-form-field>`;

// Dispatched events: jsdom has no drag, and a browser sends the click of a drag to the parent of both ends.
describe.each([
  { name: 'a Date field', tag: 'cck-date-field' },
  { name: 'a Date picker', tag: 'cck-date-picker' },
])('FormField press with $name', ({ tag }) => {
  const setup = async () => {
    const componentProperties = { day: new Date(2026, 11, 5) };
    await render(inField(`<${tag} locale="en-US" [value]="day" />`), { imports, componentProperties });
    const [first, second] = screen.getAllByRole('spinbutton');
    second.focus();
    return { first, second, root: screen.getByRole('group') };
  };

  it('keeps the focus in a segment when the press began there and ended elsewhere in the box', async () => {
    const { second, root } = await setup();
    for (const end of [root, box()]) {
      document.getSelection()?.selectAllChildren(second);
      fireEvent.mouseDown(second);
      fireEvent.mouseUp(end);
      fireEvent.click(end);
      expect(document.activeElement).toBe(second);
    }
  });

  it('focuses the first segment when the press began on the box, and after a click made by code', async () => {
    const { first, second } = await setup();
    fireEvent.mouseDown(box());
    fireEvent.mouseUp(second);
    fireEvent.click(box());
    expect(document.activeElement).toBe(first);
    second.focus();
    fireEvent.click(box());
    expect(document.activeElement).toBe(first);
  });
});

it('asks for the focus look for segments only, not for the input of a Number field', async () => {
  await render(inField('<cck-number-field><input cckNumberFieldInput /></cck-number-field>'), { imports });
  const focus = vi.spyOn(screen.getByRole('spinbutton'), 'focus');
  fireEvent.click(box());
  expect(focus.mock.calls).toEqual([[]]);
});
