// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { DateField } from '../../date-field';
import { DatePicker } from '../../date-picker';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { TimeField } from '../../time-field';
import { TimePicker } from '../../time-picker';
import { must } from '../../time-picker/tests/fixtures';

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

const fields: readonly { readonly name: string; readonly ui: ReactElement; readonly block: string }[] = [
  { name: 'the Date field', ui: <DateField.Root aria-label="Day" />, block: 'date-field' },
  { name: 'the Time field', ui: <TimeField.Root aria-label="Time" />, block: 'time-field' },
  { name: 'the Time picker', ui: <TimePicker.Root aria-label="Time" />, block: 'time-picker' },
  { name: 'the Date picker', ui: <DatePicker.Root aria-label="Day" />, block: 'date-picker' },
];

const first = (): HTMLElement => screen.getAllByRole('spinbutton')[0];
const page = (ui: ReactElement): ReactElement => (
  <>
    <FormField>
      <Label>Name</Label>
      {ui}
    </FormField>
    <p>Empty page area</p>
  </>
);

describe.each(fields)('a press on empty page area with $name', ({ ui, block }) => {
  it('leaves no segment focused and no data-focused', async () => {
    const user = userEvent.setup();
    render(page(ui));
    await user.click(first());
    expect(document.activeElement).toBe(first());
    await user.click(screen.getByText('Empty page area'));
    expect(document.activeElement).toBe(document.body);
    expect(document.querySelector(`.cck-${block}[data-focused]`)).toBeNull();
  });

  it('keeps the segments and the box of the Form field working', async () => {
    const user = userEvent.setup();
    render(page(ui));
    await user.click(first());
    await user.click(screen.getAllByRole('spinbutton')[1]);
    expect(document.activeElement).toBe(screen.getAllByRole('spinbutton')[1]);
    await user.click(must(document.querySelector<HTMLElement>('.cck-form-field__input-wrapper')));
    expect(document.activeElement).toBe(first());
  });

  it('leaves the segment and keeps the default of a press on text, so it can select it', () => {
    render(page(ui));
    first().focus();
    const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    screen.getByText('Empty page area').dispatchEvent(press);
    expect(press.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(document.body);
  });
});

const inBox: readonly {
  readonly name: string;
  readonly ui: (locale: string) => ReactElement;
  readonly root: string;
}[] = [
  {
    name: 'the Date field',
    ui: (locale) => <DateField.Root aria-label="Day" locale={locale} />,
    root: '.cck-date-field',
  },
  {
    name: 'the Time field',
    ui: (locale) => <TimeField.Root aria-label="Time" locale={locale} />,
    root: '.cck-time-field',
  },
  {
    name: 'the Time picker',
    ui: (locale) => <TimePicker.Root aria-label="Time" locale={locale} />,
    root: '.cck-time-picker__field',
  },
];

describe.each(inBox)('a press inside the box of $name in a FormField', ({ ui, root }) => {
  const box = (locale: string): ReactElement => (
    <FormField suffix={<button type="button">Help</button>}>
      <Label>Name</Label>
      {ui(locale)}
    </FormField>
  );
  const press = async (user: ReturnType<typeof userEvent.setup>): Promise<void> => {
    await user.click(must(document.querySelector<HTMLElement>(root)));
    expect(document.activeElement).toBe(first());
    await user.click(must(document.querySelector<HTMLElement>(root)));
    expect(document.activeElement).toBe(first());
  };

  it('focuses the first segment, also a second time and after the segments are drawn again', async () => {
    const user = userEvent.setup();
    const { rerender } = render(box('en-US'));
    await press(user);
    (document.activeElement as HTMLElement).blur();
    rerender(box('ja-JP'));
    await press(user);
  });

  it('leaves a press on a suffix button to the button', async () => {
    const user = userEvent.setup();
    render(box('en-US'));
    const button = screen.getByRole('button', { name: 'Help' });
    await user.click(button);
    expect(document.activeElement).toBe(button);
  });
});
