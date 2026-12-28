// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FormField } from '../../form-field';
import { Hint } from '../../hint';
import { Label } from '../../label';
import { box, Hosted, stubOverlay, type Change } from './chip-list-suggestions-fixtures';
import { must } from './fixtures';

const WARNING =
  'CocoKits: an Autocomplete inside a Chip list takes its value and text from the list. Bind them on the Chip list.';

/** The list in a field with a Label and a Hint, inside a form with a reset button. */
function Field(props: Parameters<typeof Hosted>[0]): ReturnType<typeof Hosted> {
  return (
    <form>
      <Hosted
        aria-label={undefined}
        {...props}
        wrap={(list) => (
          <FormField label={<Label>Fruits</Label>} hint={<Hint>Pick or type.</Hint>}>
            {list}
          </FormField>
        )}
      />
      <button type="reset">Reset</button>
    </form>
  );
}

beforeEach(() => {
  stubOverlay();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('Chip list with suggestions in a field', () => {
  it('names the text box and the listbox with the label, describes it with the hint, and warns about nothing (20)', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const user = userEvent.setup();
    render(<Field />);
    await user.click(box());
    await user.keyboard('{ArrowDown}');
    const label = must(document.querySelector('label'));
    const hint = must(document.querySelector('.cck-hint'));
    expect(screen.getByRole('combobox', { name: 'Fruits' })).toBe(box());
    expect(label.getAttribute('for')).toBe(box().id);
    expect(box().getAttribute('aria-describedby')?.split(' ')).toContain(hint.id);
    expect(screen.getByRole('listbox').getAttribute('aria-labelledby')).toBe(label.id);
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(warn).not.toHaveBeenCalled();
  });

  it('names the listbox with the label of the field with an empty aria-label and aria-labelledby', async () => {
    const user = userEvent.setup();
    render(<Field aria-label="" aria-labelledby="" />);
    await user.click(box());
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('listbox').getAttribute('aria-labelledby')).toBe(document.querySelector('label')?.id);
  });

  it('carries only data-state and data-multiple of the Autocomplete, in every state (30)', () => {
    const dataNames = (): string[] =>
      box()
        .getAttributeNames()
        .filter((name) => name.startsWith('data-'));
    const states = [{}, { required: true, invalid: true }, { readOnly: true }, { disabled: true }];
    for (const state of states) {
      const view = render(<Hosted {...state} />);
      expect(dataNames().sort()).toEqual(['data-multiple', 'data-state']);
      expect(box().getAttribute('data-multiple')).toBe('');
      view.unmount();
    }
  });

  it('keeps the facts of the list on the text box', () => {
    render(<Hosted required />);
    expect(box().getAttribute('aria-required')).toBe('true');
    expect(box().getAttribute('role')).toBe('combobox');
    expect(box().getAttribute('aria-autocomplete')).toBe('list');
    expect(box().getAttribute('autocomplete')).toBe('off');
    expect(box().classList.contains('cck-chip-list__input')).toBe(true);
    expect(box().classList.contains('cck-autocomplete__input')).toBe(true);
    expect(box().hasAttribute('name')).toBe(false);
  });

  it('sends the chosen and the typed values with the name, and resets to the mount value (22)', async () => {
    const user = userEvent.setup();
    const seen: Change[] = [];
    render(<Field name="tags" initial={['Cherry']} seen={seen} />);
    const form = must(document.querySelector('form'));
    await user.click(box());
    await user.keyboard('{ArrowDown}{Enter}');
    await user.keyboard('{ArrowDown}{Enter}');
    await user.keyboard('kiwi{Enter}');
    const expected = ['Cherry', 'Apple', 'Apricot', 'kiwi'];
    expect(seen.at(-1)?.value).toEqual(expected);
    expect(new FormData(form).getAll('tags')).toEqual(expected);
    expect(document.querySelectorAll('input[name]')).toHaveLength(expected.length);
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    await new Promise((resolve) => setTimeout(resolve));
    expect(seen.at(-1)?.reason).toBe('form-reset');
    expect(seen.at(-1)?.value).toEqual(['Cherry']);
    expect(box().getAttribute('aria-expanded')).toBe('false');
  });
});

describe('Chip list with a bound Autocomplete Root', () => {
  it.each([
    ['value', { value: ['Apple'] }],
    ['inputValue', { inputValue: 'ap' }],
  ])('logs one warning for a Root with %s bound (25)', async (_name, root) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const view = render(<Hosted root={root} />);
    view.rerender(<Hosted root={root} />);
    await new Promise((resolve) => setTimeout(resolve));
    expect(warn.mock.calls.filter(([message]) => message === WARNING)).toHaveLength(1);
  });

  it('logs nothing for a Root that binds nothing', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(<Hosted />);
    await new Promise((resolve) => setTimeout(resolve));
    expect(warn).not.toHaveBeenCalled();
  });
});
