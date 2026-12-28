// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from '@testing-library/vue';
import { h, nextTick, type VNode } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DateFieldRoot } from '../../date-field';
import { DatePickerRoot } from '../../date-picker';
import { Label } from '../../label';
import { NumberFieldInput, NumberFieldRoot } from '../../number-field';
import { FormField } from '../index';
import { mountView, pick } from '../../internal/tests/mount-helpers';

afterEach(() => {
  cleanup();
  document.getSelection()?.removeAllRanges();
});

const box = (): Element => pick(document.body, '.cck-form-field__input-wrapper');
const mountField = async (control: () => VNode): Promise<void> => {
  mountView(() =>
    h(FormField, null, { label: () => h(Label, null, () => 'Day'), prefix: () => 'P', default: control }),
  );
  await nextTick();
};

// Dispatched events: jsdom has no drag, and a browser sends the click of a drag to the parent of both ends.
describe.each([
  { name: 'a Date field', control: () => h(DateFieldRoot, { locale: 'en-US', defaultValue: '2026-12-05' }) },
  { name: 'a Date picker', control: () => h(DatePickerRoot, { locale: 'en-US', defaultValue: '2026-12-05' }) },
])('FormField press with $name', ({ control }) => {
  const setup = async () => {
    await mountField(control);
    const [first, second] = screen.getAllByRole('spinbutton');
    second.focus();
    return { first, second, root: screen.getByRole('group') };
  };

  it('keeps the focus in a segment when the press began there and ended elsewhere in the box', async () => {
    const { second, root } = await setup();
    for (const end of [root, box()]) {
      document.getSelection()?.selectAllChildren(second);
      await fireEvent.mouseDown(second);
      await fireEvent.mouseUp(end);
      await fireEvent.click(end);
      expect(document.activeElement).toBe(second);
    }
  });

  it('focuses the first segment when the press began on the box, and after a click made by code', async () => {
    const { first, second } = await setup();
    await fireEvent.mouseDown(box());
    await fireEvent.mouseUp(second);
    await fireEvent.click(box());
    expect(document.activeElement).toBe(first);
    second.focus();
    await fireEvent.click(box());
    expect(document.activeElement).toBe(first);
  });
});

it('asks for the focus look for segments only, not for the input of a Number field', async () => {
  await mountField(() => h(NumberFieldRoot, null, () => h(NumberFieldInput)));
  const focus = vi.spyOn(screen.getByRole('spinbutton'), 'focus');
  await fireEvent.click(box());
  expect(focus.mock.calls).toEqual([[]]);
});
