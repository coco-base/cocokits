// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ChipList } from '../../chip-list';
import { stubTopLayer } from '../../date-picker/tests/fixtures';
import { FileUpload } from '../../file-upload';
import { installFileInputStub } from '../../file-upload/tests/file-input-stub';
import { Input } from '../../input';
import { NumberField } from '../../number-field';
import { must, nextTask, strict } from './choice-fixtures';
import { dateTimeRows, shown, spinbuttons } from './date-time-fixtures';

/** What a test gives a control. The app holds the value and `touched`. */
interface RowProps {
  readonly value: unknown;
  readonly touched?: boolean | undefined;
  readonly onValueChange: (value: unknown, details: { readonly reason: string }) => void;
}

/** A control that can show something that is not in its value. */
interface Row {
  readonly name: string;
  readonly control: (props: RowProps) => ReactElement;
  readonly empty: unknown;
  /** A complete value, and the start value of the app. */
  readonly first: () => unknown;
  readonly second: () => unknown;
  /** The keys that leave something that is not in the value. */
  readonly half: string;
  /** What the user can type into, in order. */
  readonly stops: () => HTMLElement[];
  readonly texts: () => string[];
}

const textbox = (role = 'textbox'): HTMLInputElement => screen.getByRole<HTMLInputElement>(role);
const chipTexts = (): string[] =>
  [...document.querySelectorAll('.cck-chip__content-wrapper')].map((chip) => chip.textContent);

const rows: readonly Row[] = [
  ...dateTimeRows.map((row) => ({
    name: row.name,
    control: (props: RowProps) => row.control(props as Parameters<typeof row.control>[0], null),
    empty: null,
    first: row.first,
    second: row.second,
    half: '1',
    stops: spinbuttons,
    texts: shown,
  })),
  {
    name: 'ChipList',
    control: (props) => <ChipList aria-label="When" {...(props as object)} />,
    empty: [],
    first: () => ['Cake'],
    second: () => ['Pizza'],
    half: 'Sal',
    stops: () => [textbox()],
    texts: () => [...chipTexts(), textbox().value],
  },
];

interface Host {
  readonly onValueChange: ReturnType<typeof vi.fn>;
  /** The app writes its form state from code. */
  readonly write: (state: { readonly value?: unknown; readonly touched?: boolean; readonly open?: boolean }) => void;
}

/** Renders a control in a form, in StrictMode; the app holds its value and, unless `own` is set, its `touched`. */
function mount(
  control: Row['control'],
  start: { readonly value: unknown; readonly touched?: boolean },
  onReset?: (write: Host['write']) => void,
): Host {
  const onValueChange = vi.fn();
  let write: Host['write'] = () => undefined;
  function App(): ReactElement {
    const [state, setState] = useState(start);
    write = (next) => {
      setState((current) => ({ ...current, ...next }));
    };
    return (
      <form onReset={() => onReset?.(write)}>
        {control({
          ...state,
          onValueChange: (value, details) => {
            write({ value });
            onValueChange(value, details);
          },
        })}
        <button type="button">Outside</button>
      </form>
    );
  }
  render(strict(<App />));
  return {
    onValueChange,
    write: (state) => {
      act(() => {
        write(state);
      });
    },
  };
}

const focus = (element: HTMLElement): void => {
  act(() => {
    element.focus();
  });
};
/** Types keys at a stop. */
const type = async (stop: HTMLElement, keys: string): Promise<void> => {
  focus(stop);
  await userEvent.keyboard(keys);
};
const leave = async (): Promise<void> => {
  await userEvent.click(screen.getByText('Outside'));
};

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe.each(rows)('$name when the app resets its form from code', (row) => {
  it('drops what the user typed and the value does not have, and reports nothing', async () => {
    const host = mount(row.control, { value: row.empty, touched: false });
    const before = row.texts();
    await type(row.stops()[0], row.half);
    await leave();
    host.write({ touched: true });
    expect(row.texts()).not.toEqual(before);
    host.write({ value: row.empty, touched: false });
    expect(row.texts()).toEqual(before);
    expect(host.onValueChange).not.toHaveBeenCalled();
  });

  it('keeps it while the focus is in the control', async () => {
    const host = mount(row.control, { value: row.empty, touched: true });
    await type(row.stops()[0], row.half);
    const typed = row.texts();
    host.write({ value: row.empty, touched: false });
    expect(row.texts()).toEqual(typed);
    await leave();
    expect(row.texts().join('')).toContain(row.half);
  });

  it('shows the start value after a full value, and reports nothing', () => {
    const host = mount(row.control, { value: row.first(), touched: true });
    const start = row.texts();
    host.write({ value: row.second() });
    expect(row.texts()).not.toEqual(start);
    host.write({ value: row.first(), touched: false });
    expect(row.texts()).toEqual(start);
    expect(host.onValueChange).not.toHaveBeenCalled();
  });

  it('keeps a complete value', () => {
    const host = mount(row.control, { value: row.first(), touched: true });
    const before = row.texts();
    host.write({ touched: false });
    expect(row.texts()).toEqual(before);
    expect(host.onValueChange).not.toHaveBeenCalled();
  });

  it('keeps what the user typed when the app passes no touched', async () => {
    const host = mount(row.control, { value: row.empty });
    await type(row.stops()[0], row.half);
    await leave();
    const typed = row.texts();
    host.write({ value: row.empty });
    expect(row.texts()).toEqual(typed);
  });

  it('reports a native reset once when the app also resets touched', async () => {
    const start = row.first();
    const host = mount(row.control, { value: start, touched: true }, (write) => {
      write({ touched: false });
    });
    const before = row.texts();
    host.write({ value: row.second() });
    await type(must(row.stops().at(-1)), row.name === 'ChipList' ? row.half : '{Backspace}');
    await leave();
    host.onValueChange.mockClear();
    await act(async () => {
      must(document.querySelector('form')).reset();
      await nextTask();
    });
    expect(row.texts()).toEqual(before);
    expect(host.onValueChange).toHaveBeenCalledTimes(1);
    expect(host.onValueChange).toHaveBeenCalledWith(start, expect.objectContaining({ reason: 'form-reset' }));
  });
});

describe('DateRangePicker when the app resets its form from code', () => {
  const row = must(rows.find(({ name }) => name === 'DateRangePicker'));

  it('drops a complete side while the value is empty', async () => {
    const host = mount(row.control, { value: null, touched: true });
    const before = row.texts();
    await type(row.stops()[0], '12052026');
    await leave();
    expect(row.texts().slice(0, 3)).toEqual(['12', '5', '2026']);
    host.write({ touched: false });
    expect(row.texts()).toEqual(before);
    expect(host.onValueChange).not.toHaveBeenCalled();
  });

  it('keeps the start while the focus is in the end', async () => {
    const host = mount(row.control, { value: null, touched: true });
    await type(row.stops()[0], '1');
    focus(row.stops()[3]);
    const typed = row.texts();
    host.write({ touched: false });
    expect(row.texts()).toEqual(typed);
  });
});

describe('DatePicker when the app resets its form from code', () => {
  it('keeps what the user typed while the popup is open', async () => {
    stubTopLayer();
    const row = must(rows.find(({ name }) => name === 'DatePicker'));
    const host = mount(row.control, { value: null, touched: true });
    await type(row.stops()[0], row.half);
    await leave();
    const typed = row.texts();
    host.write({ open: true });
    host.write({ touched: false });
    host.write({ open: false });
    expect(row.texts()).toEqual(typed);
  });

  it('drops what the user typed when the window has lost the focus', async () => {
    const row = must(rows.find(({ name }) => name === 'DatePicker'));
    const host = mount(row.control, { value: null, touched: true });
    const before = row.texts();
    await type(row.stops()[0], row.half);
    vi.spyOn(document, 'hasFocus').mockReturnValue(false);
    host.write({ touched: false });
    expect(row.texts()).toEqual(before);
  });
});

describe('a control that shows only its value', () => {
  it('NumberField: has no typed text left after the focus leaves it', async () => {
    const host = mount(
      (props) => (
        <NumberField.Root {...(props as object)}>
          <NumberField.Input aria-label="Amount" />
        </NumberField.Root>
      ),
      { value: null, touched: true },
    );
    const input = textbox('spinbutton');
    await type(input, '-');
    expect(input.value).toBe('-');
    await leave();
    expect(input.value).toBe('');
    host.write({ touched: false });
    expect(input.value).toBe('');
    expect(host.onValueChange).not.toHaveBeenCalled();
  });

  it('Input: has every typed text in its value', async () => {
    const host = mount((props) => <Input aria-label="Email" type="email" {...(props as object)} />, {
      value: '',
      touched: true,
    });
    await type(textbox(), 'not-an-email');
    await leave();
    expect(host.onValueChange).toHaveBeenLastCalledWith('not-an-email', expect.anything());
    host.write({ value: '', touched: false });
    expect(textbox().value).toBe('');
  });

  it('FileUpload: has every chosen file in its value', async () => {
    const stub = installFileInputStub();
    const host = mount((props) => <FileUpload.Root aria-label="Files" {...(props as object)} />, {
      value: [],
      touched: true,
    });
    const input = must(document.querySelector<HTMLInputElement>('input[type="file"]'));
    const file = new File(['a'], 'a.txt');
    await act(async () => {
      input.files = [file] as unknown as FileList;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      await nextTask();
    });
    expect(host.onValueChange).toHaveBeenLastCalledWith([file], expect.anything());
    host.write({ value: [], touched: false });
    expect(input.files).toHaveLength(0);
    stub.restore();
  });
});
