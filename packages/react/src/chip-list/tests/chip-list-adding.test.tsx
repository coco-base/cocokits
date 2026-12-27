// @vitest-environment jsdom
import { act, cleanup, createEvent, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChipConfigProvider } from '../../chip';
import { ConfigProvider } from '@cocokits/react-core';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { ChipList, ChipListConfigProvider } from '../index';
import { Controlled, chipTexts, nextTask, textbox } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** Fires the `input` event of a text typed or pasted into the box, as a browser does. */
function inputEvent(text: string, init: InputEventInit): void {
  fireEvent.input(textbox(), { target: { value: text }, ...init });
}

describe('ChipList delimiter', () => {
  it('adds the text before a typed delimiter and keeps the text after the last one', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Controlled delimiter="," onChange={onChange} />);
    await user.type(textbox(), 'a,b,c');
    expect(chipTexts()).toEqual(['a', 'b']);
    expect(textbox().value).toBe('c');
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('adds both pieces of one event, clears a duplicate, and trims', () => {
    render(<Controlled delimiter="," initial={['a']} />);
    inputEvent(' a , b ,', { inputType: 'insertText', data: ',' });
    expect(chipTexts()).toEqual(['a', 'b']);
    expect(textbox().value).toBe('');
  });

  it.each(['insertFromPaste', 'insertFromDrop', 'deleteContentBackward', 'historyUndo'])(
    'never splits for %s',
    (type) => {
      render(<Controlled delimiter="," />);
      inputEvent('a,b,', { inputType: type, data: type === 'insertFromPaste' ? 'a,b,' : null });
      expect(chipTexts()).toEqual([]);
      expect(textbox().value).toBe('a,b,');
    },
  );

  it('never splits inside a composition', () => {
    render(<Controlled delimiter="," />);
    inputEvent('a,', { inputType: 'insertText', data: ',', isComposing: true });
    expect(chipTexts()).toEqual([]);
  });

  it('does nothing without a delimiter, and for an empty string', () => {
    render(<Controlled delimiter="" />);
    inputEvent('a,', { inputType: 'insertText', data: ',' });
    expect(chipTexts()).toEqual([]);
  });

  it('splits twice with the same RegExp that has the g flag', () => {
    render(<Controlled delimiter={/[,;]/g} />);
    inputEvent('a,', { inputType: 'insertText', data: ',' });
    inputEvent('b;', { inputType: 'insertText', data: ';' });
    expect(chipTexts()).toEqual(['a', 'b']);
  });
});

/** A paste event with clipboard text. */
function paste(text: string): Event {
  const event = createEvent.paste(textbox(), { clipboardData: { getData: () => text } });
  fireEvent(textbox(), event);
  return event;
}

describe('ChipList addOnPaste', () => {
  it('splits the pasted text by the delimiter, takes line breaks out, and reports one change', () => {
    const onChange = vi.fn();
    render(<Controlled delimiter="," addOnPaste onChange={onChange} />);
    const event = paste('a, b,,a\nc');
    expect(event.defaultPrevented).toBe(true);
    expect(chipTexts()).toEqual(['a', 'b', 'ac']);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'add' });
  });

  it('adds one chip without a delimiter and keeps the text already in the box', async () => {
    const user = userEvent.setup();
    render(<Controlled addOnPaste />);
    await user.type(textbox(), 'draft');
    paste('x,y');
    expect(chipTexts()).toEqual(['x,y']);
    expect(textbox().value).toBe('draft');
  });

  it('adds until max, and leaves a full list to the browser', () => {
    const onChange = vi.fn();
    render(<Controlled delimiter="," addOnPaste max={2} initial={['a']} onChange={onChange} />);
    paste('b,c,d');
    expect(chipTexts()).toEqual(['a', 'b']);
    expect(onChange).toHaveBeenCalledTimes(1);
    const event = paste('e');
    expect(event.defaultPrevented).toBe(false);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('reports nothing when no piece is new', () => {
    const onChange = vi.fn();
    render(<Controlled delimiter="," addOnPaste initial={['a']} onChange={onChange} />);
    paste('a,,');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('leaves a paste to the browser without addOnPaste, with a delimiter too', () => {
    render(<Controlled delimiter="," />);
    expect(paste('a,b').defaultPrevented).toBe(false);
    expect(chipTexts()).toEqual([]);
  });
});

describe('ChipList max', () => {
  it('adds nothing on a full list, keeps the text, and does not submit on Enter', async () => {
    const user = userEvent.setup();
    const submit = vi.fn((event: { preventDefault: () => void }) => {
      event.preventDefault();
    });
    render(
      <form onSubmit={submit}>
        <Controlled max={1} initial={['a']} addOnBlur delimiter="," />
      </form>,
    );
    await user.type(textbox(), 'b');
    await user.keyboard('{Enter}');
    expect(submit).not.toHaveBeenCalled();
    expect(chipTexts()).toEqual(['a']);
    expect(textbox().value).toBe('b');
    await user.type(textbox(), ',');
    expect(textbox().value).toBe('b,');
    await user.tab();
    expect(chipTexts()).toEqual(['a']);
    expect(textbox().value).toBe('b,');
  });

  it('shows a value above max from code, and removing a chip makes room', async () => {
    const user = userEvent.setup();
    render(<Controlled max={1} initial={['a', 'b']} />);
    expect(chipTexts()).toEqual(['a', 'b']);
    await user.click(screen.getByRole('button', { name: 'Remove a' }));
    await user.type(textbox(), 'c{Enter}');
    expect(chipTexts()).toEqual(['b']);
    await user.click(screen.getByRole('button', { name: 'Remove b' }));
    await user.type(textbox(), '{Enter}');
    expect(chipTexts()).toEqual(['c']);
  });
});

describe('ChipList form attribute', () => {
  const placements: readonly [string, () => ReactElement, string | undefined][] = [
    [
      'inside its form, no form prop',
      () => (
        <form id="a">
          <Controlled name="t" initial={['x']} />
        </form>
      ),
      undefined,
    ],
    [
      'outside, with form',
      () => (
        <>
          <form id="a" />
          <Controlled name="t" form="a" initial={['x']} />
        </>
      ),
      'a',
    ],
    [
      'inside form A, with the form of B',
      () => (
        <>
          <form id="b" />
          <form id="a">
            <Controlled name="t" form="b" initial={['x']} />
          </form>
        </>
      ),
      'b',
    ],
  ];

  it.each(placements)('puts the attribute on the text box: %s', (_name, ui, form) => {
    render(ui());
    expect(textbox().getAttribute('form')).toBe(form ?? null);
  });

  it('follows the reset of the named form, and adds no entry to FormData', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <>
        <form id="a" data-testid="form" />
        <Controlled name="t" form="a" initial={['x']} onChange={onChange} />
      </>,
    );
    await user.type(textbox(), 'y{Enter}');
    expect(chipTexts()).toEqual(['x', 'y']);
    const form = screen.getByTestId<HTMLFormElement>('form');
    expect(new FormData(form).getAll('t')).toEqual(['x', 'y']);
    expect([...new FormData(form).keys()]).toEqual(['t', 't']);
    form.reset();
    await waitFor(() => {
      expect(chipTexts()).toEqual(['x']);
    });
    expect(onChange.mock.calls.at(-1)?.[1]).toMatchObject({ reason: 'form-reset' });
  });
});

describe('ChipList submit tracking by the form attribute', () => {
  it('sets data-submitted when the named form is submitted', () => {
    render(
      <>
        <form
          id="a"
          data-testid="form"
          onSubmit={(event) => {
            event.preventDefault();
          }}
        />
        <Controlled name="t" form="a" />
      </>,
    );
    fireEvent.submit(screen.getByTestId('form'));
    expect(document.querySelector('.cck-chip-list')?.hasAttribute('data-submitted')).toBe(true);
  });
});

describe('ChipList config', () => {
  const type = async (): Promise<void> => {
    const user = userEvent.setup();
    await user.type(textbox(), 'a,b');
  };

  it.each([
    ['the default', () => <Controlled />, []],
    [
      'the app-wide key',
      () => (
        <ConfigProvider chipList={{ delimiter: ',' }}>
          <Controlled />
        </ConfigProvider>
      ),
      ['a'],
    ],
    [
      'a provider over the app-wide key',
      () => (
        <ConfigProvider chipList={{ delimiter: ',' }}>
          <ChipListConfigProvider delimiter=";">
            <Controlled />
          </ChipListConfigProvider>
        </ConfigProvider>
      ),
      [],
    ],
    [
      'the nearest provider over the outer one',
      () => (
        <ChipListConfigProvider delimiter=";">
          <ChipListConfigProvider delimiter=",">
            <Controlled />
          </ChipListConfigProvider>
        </ChipListConfigProvider>
      ),
      ['a'],
    ],
    [
      'the prop over the provider',
      () => (
        <ChipListConfigProvider delimiter=";">
          <Controlled delimiter="," />
        </ChipListConfigProvider>
      ),
      ['a'],
    ],
  ])('reads delimiter from %s', async (_name, ui, texts) => {
    render(ui());
    await type();
    expect(chipTexts()).toEqual(texts);
  });

  it('reads addOnPaste, max and addOnBlur from the config', async () => {
    const user = userEvent.setup();
    render(
      <ChipListConfigProvider delimiter="," addOnPaste addOnBlur max={2}>
        <Controlled />
      </ChipListConfigProvider>,
    );
    paste('a,b,c');
    expect(chipTexts()).toEqual(['a', 'b']);
    await user.click(textbox());
    await user.keyboard('z');
    await user.tab();
    expect(chipTexts()).toEqual(['a', 'b']);
  });

  it('names the remove button from the Chip config, also for the chips the list draws', () => {
    render(
      <ConfigProvider chip={{ labels: { remove: 'Entfernen' } }}>
        <ChipConfigProvider labels={{}}>
          <Controlled initial={['a']} />
        </ChipConfigProvider>
      </ConfigProvider>,
    );
    expect(screen.getByRole('button', { name: 'Entfernen a' })).toBeDefined();
  });

  it('lets the instance labels win', async () => {
    const { Chip } = await import('../../chip');
    render(
      <ChipConfigProvider labels={{ remove: 'Entfernen' }}>
        <Chip removable labels={{ remove: 'Delete' }}>
          a
        </Chip>
      </ChipConfigProvider>,
    );
    expect(screen.getByRole('button', { name: 'Delete a' })).toBeDefined();
  });
});

describe('ChipList addOnBlur of a list that is locked while it has the focus', () => {
  it.each([
    { source: 'its own disabled', lock: 'disabled', added: true },
    { source: 'a disabled FormField', lock: 'field-disabled', added: true },
    { source: 'a disabled fieldset', lock: 'fieldset', added: true },
    { source: 'its own readOnly', lock: 'readOnly', added: false },
    { source: 'a read-only FormField', lock: 'field-readOnly', added: false },
  ])('$source: adds the text once: $added', async ({ lock, added }) => {
    const onValueChange = vi.fn();
    const ui = (locked: string): ReactElement => (
      <fieldset disabled={locked === 'fieldset'}>
        <legend>
          <button type="button">after</button>
        </legend>
        <FormField
          label={<Label>Tags</Label>}
          disabled={locked === 'field-disabled'}
          readOnly={locked === 'field-readOnly'}
        >
          <ChipList
            addOnBlur
            defaultValue={['a']}
            disabled={locked === 'disabled'}
            readOnly={locked === 'readOnly'}
            onValueChange={onValueChange}
          />
        </FormField>
      </fieldset>
    );
    const { rerender } = render(ui(''));
    await userEvent.setup().type(textbox(), 'bb');
    rerender(ui(lock));
    // The control hears of its fieldset from a mutation observer.
    await act(nextTask);
    // jsdom ignores `blur()` on a disabled element, so the focus goes to a button.
    act(() => {
      screen.getByText('after').focus();
    });
    expect(chipTexts()).toEqual(added ? ['a', 'bb'] : ['a']);
    expect(textbox().value).toBe(added ? '' : 'bb');
    expect(onValueChange).toHaveBeenCalledTimes(added ? 1 : 0);
  });
});
