// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { strict } from '../../internal/tests/choice-fixtures';
import { ChipList } from '../index';
import { chipTexts, Controlled, listRoot, must, nextFrame, nextTask, removeOf, textbox } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const noTextBox = (): void => {
  expect(document.querySelector('.cck-chip-list__input')).toBeNull();
};

describe('ChipList: the chip that fills the list', () => {
  it.each([
    ['Enter', 'b{Enter}'],
    ['the delimiter', 'b,'],
  ])('takes the text box away and keeps the focus in the list, added by %s', async (_name, keys) => {
    const user = userEvent.setup();
    const onBlur = vi.fn();
    render(strict(<Controlled max={2} delimiter="," initial={['a']} onBlur={onBlur} />));
    await user.type(textbox(), keys);
    expect(chipTexts()).toEqual(['a', 'b']);
    noTextBox();
    expect(document.activeElement).toBe(listRoot());
    await act(nextTask);
    expect(listRoot().hasAttribute('data-focused')).toBe(true);
    expect(listRoot().hasAttribute('data-touched')).toBe(false);
  });

  it('ends the visit once when the focus then leaves', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Controlled max={1} />
        <button type="button">after</button>
      </>,
    );
    await user.type(textbox(), 'a{Enter}');
    await user.click(screen.getByRole('button', { name: 'after' }));
    expect(listRoot().hasAttribute('data-touched')).toBe(true);
    expect(listRoot().hasAttribute('data-focused')).toBe(false);
  });

  it('does not take a focus that is somewhere else', () => {
    const ui = (value: string[]): ReactElement => (
      <>
        <ChipList aria-label="Tags" max={1} value={value} onValueChange={() => undefined} />
        <button type="button">after</button>
      </>
    );
    const { rerender } = render(ui([]));
    act(() => {
      screen.getByRole('button', { name: 'after' }).focus();
    });
    rerender(ui(['a']));
    noTextBox();
    expect(document.activeElement?.textContent).toBe('after');
  });
});

describe('ChipList: a full list gets room again', () => {
  it('by Backspace, twice, from the list to the text box', async () => {
    const user = userEvent.setup();
    render(<Controlled max={1} />);
    await user.type(textbox(), 'a{Enter}');
    await user.keyboard('{Backspace}');
    expect(document.activeElement).toBe(removeOf('a'));
    await user.keyboard('{Backspace}');
    expect(chipTexts()).toEqual([]);
    expect(document.activeElement).toBe(textbox());
    await user.keyboard('b{Enter}');
    expect(chipTexts()).toEqual(['b']);
  });

  it.each([
    ['a press', (user: ReturnType<typeof userEvent.setup>) => user.click(removeOf('b'))],
    [
      'Enter on the remove button',
      async (user: ReturnType<typeof userEvent.setup>) => {
        act(() => {
          removeOf('b').focus();
        });
        await user.keyboard('{Enter}');
      },
    ],
  ])('by %s, with the focus in the text box', async (_name, remove) => {
    const user = userEvent.setup();
    render(strict(<Controlled max={2} initial={['a', 'b']} />));
    await remove(user);
    expect(chipTexts()).toEqual(['a']);
    expect(document.activeElement).toBe(textbox());
    expect(listRoot().hasAttribute('data-touched')).toBe(false);
  });

  it('and shows the text that was typed after the delimiter', async () => {
    const user = userEvent.setup();
    render(<Controlled max={1} delimiter="," />);
    fireEvent.input(textbox(), { target: { value: 'a,b' }, inputType: 'insertText', data: ',' });
    noTextBox();
    await user.click(removeOf('a'));
    expect(textbox().value).toBe('b');
  });

  it('keeps the focus in a list that is still full', async () => {
    const user = userEvent.setup();
    render(<Controlled max={1} initial={['a', 'b']} />);
    await user.click(removeOf('b'));
    expect(chipTexts()).toEqual(['a']);
    noTextBox();
    expect(document.activeElement).toBe(listRoot());
  });
});

describe('ChipList: a full list in a form', () => {
  it('is a group named by the Label, which points at the text box again later', async () => {
    const user = userEvent.setup();
    render(
      <FormField label={<Label>Tags</Label>}>
        <ChipList max={1} defaultValue={['a']} />
      </FormField>,
    );
    const label = screen.getByText('Tags');
    expect(screen.getByRole('group', { name: 'Tags' })).toBe(listRoot());
    expect(label.getAttribute('for')).toBeNull();
    await user.click(removeOf('a'));
    expect(screen.queryByRole('group')).toBeNull();
    expect(screen.getByRole('textbox', { name: 'Tags' })).toBe(textbox());
    expect(label.getAttribute('for')).toBe(textbox().id);
  });

  it('follows the submit, the fieldset and the reset, also when it starts full', async () => {
    const ui = (disabled: boolean): ReactElement => (
      <form data-testid="form">
        <fieldset disabled={disabled}>
          <ChipList aria-label="Tags" name="t" max={1} defaultValue={['a']} />
        </fieldset>
      </form>
    );
    const { rerender } = render(ui(false));
    const form = screen.getByTestId<HTMLFormElement>('form');
    expect(new FormData(form).getAll('t')).toEqual(['a']);
    fireEvent.submit(form);
    expect(listRoot().hasAttribute('data-submitted')).toBe(true);
    rerender(ui(true));
    await waitFor(() => {
      expect(listRoot().hasAttribute('data-disabled')).toBe(true);
    });
    rerender(ui(false));
    await waitFor(() => {
      expect(listRoot().hasAttribute('data-disabled')).toBe(false);
    });
    await userEvent.setup().click(removeOf('a'));
    expect(chipTexts()).toEqual([]);
    form.reset();
    await waitFor(() => {
      expect(chipTexts()).toEqual(['a']);
    });
    noTextBox();
  });

  it('renders no text box on the server', () => {
    const html = renderToString(<ChipList aria-label="Tags" max={1} defaultValue={['a']} />);
    expect(html).not.toContain('cck-chip-list__input');
    expect(html).toContain('role="group"');
  });

  it('warns once when nothing names a list that starts full', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(<ChipList max={1} defaultValue={['a']} />);
    await act(nextFrame);
    expect(error).toHaveBeenCalledTimes(1);
    expect(must(error.mock.calls[0])[0]).toContain('has no accessible name');
  });
});
