// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { h, nextTick, shallowRef, type Component } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ChipList } from '../../chip-list';
import { stubTopLayer } from '../../date-picker/tests/fixtures';
import { FileUploadRoot } from '../../file-upload';
import { installFileInputStub } from '../../file-upload/tests/file-input-stub';
import { Input } from '../../input';
import { NumberFieldInput, NumberFieldRoot } from '../../number-field';
import { dateTimeControls } from './date-time-controls';
import { mountView, pick } from './mount-helpers';

/** A control that can show something that is not in its value. */
interface Row {
  readonly name: string;
  readonly component: Component;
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
const segments = (): HTMLElement[] => screen.getAllByRole('spinbutton');
const chipTexts = (): string[] =>
  [...document.querySelectorAll('.cck-chip__content-wrapper')].map((chip) => chip.textContent);

const rows: readonly Row[] = [
  ...dateTimeControls.map(({ name, component, start, other }) => ({
    name,
    component,
    empty: null,
    first: start,
    second: other,
    half: '1',
    stops: segments,
    texts: () => segments().map((segment) => segment.textContent),
  })),
  {
    name: 'ChipList',
    component: ChipList as Component,
    empty: [],
    first: () => ['Cake'],
    second: () => ['Pizza'],
    half: 'Sal',
    stops: () => [textbox()],
    texts: () => [...chipTexts(), textbox().value],
  },
];

/** The form state of the app; a control without `touched` tracks its own. */
interface State {
  readonly value?: unknown;
  readonly touched?: boolean;
  readonly open?: boolean;
}

interface Host {
  /** Each value the control reported, in order. */
  readonly reports: unknown[];
  /** The app writes its form state from code. */
  readonly write: (state: State) => Promise<void>;
}

/** Lets the reset of a form and the renders run. */
async function settle(): Promise<void> {
  for (let round = 0; round < 2; round += 1) await new Promise((resolve) => setTimeout(resolve, 0));
  await nextTick();
}

/** Mounts a control in a form; the app holds its value and, when it is in `start`, its `touched`. */
function mount(component: Component, start: State, onReset?: () => State, slots?: () => unknown): Host {
  const reports: unknown[] = [];
  const state = shallowRef(start);
  const write = (next: State): void => {
    state.value = { ...state.value, ...next };
  };
  mountView(() => {
    const { value, ...rest } = state.value;
    const onFormReset = (): void => {
      if (onReset) write(onReset());
    };
    return h('form', { onReset: onFormReset }, [
      h(
        component,
        {
          'aria-label': 'When',
          locale: component === ChipList ? undefined : 'en-US',
          ...rest,
          modelValue: value,
          'onUpdate:modelValue': (next: unknown) => {
            reports.push(next);
            write({ value: next });
          },
        },
        slots,
      ),
      h('button', { type: 'button' }, 'Outside'),
    ]);
  });
  return {
    reports,
    write: async (next) => {
      write(next);
      await nextTick();
    },
  };
}

/** Types keys at a stop. */
const type = async (stop: HTMLElement, keys: string): Promise<void> => {
  stop.focus();
  await userEvent.keyboard(keys);
  await nextTick();
};
const leave = async (): Promise<void> => {
  await userEvent.click(screen.getByText('Outside'));
  await nextTick();
};

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const rowOf = (name: string): Row => {
  const row = rows.find((entry) => entry.name === name);
  if (!row) throw new Error(`Expected a row for ${name}.`);
  return row;
};

describe.each(rows)('$name when the app resets its form from code', (row) => {
  it('drops what the user typed and the value does not have, and reports nothing', async () => {
    const host = mount(row.component, { value: row.empty, touched: false });
    const before = row.texts();
    await type(row.stops()[0], row.half);
    await leave();
    await host.write({ touched: true });
    expect(row.texts()).not.toEqual(before);
    await host.write({ value: row.empty, touched: false });
    expect(row.texts()).toEqual(before);
    expect(host.reports).toEqual([]);
  });

  it('keeps it while the focus is in the control', async () => {
    const host = mount(row.component, { value: row.empty, touched: true });
    await type(row.stops()[0], row.half);
    const typed = row.texts();
    await host.write({ value: row.empty, touched: false });
    expect(row.texts()).toEqual(typed);
    await leave();
    expect(row.texts().join('')).toContain(row.half);
  });

  it('shows the start value after a full value, and reports nothing', async () => {
    const host = mount(row.component, { value: row.first(), touched: true });
    const start = row.texts();
    await host.write({ value: row.second() });
    expect(row.texts()).not.toEqual(start);
    await host.write({ value: row.first(), touched: false });
    expect(row.texts()).toEqual(start);
    expect(host.reports).toEqual([]);
  });

  it('keeps a complete value', async () => {
    const host = mount(row.component, { value: row.first(), touched: true });
    const before = row.texts();
    await host.write({ touched: false });
    expect(row.texts()).toEqual(before);
    expect(host.reports).toEqual([]);
  });

  it('keeps what the user typed when the app passes no touched', async () => {
    const host = mount(row.component, { value: row.empty });
    await type(row.stops()[0], row.half);
    await leave();
    const typed = row.texts();
    await host.write({ value: row.empty });
    expect(row.texts()).toEqual(typed);
  });

  it('reports a native reset once when the app also resets touched', async () => {
    const start = row.first();
    const host = mount(row.component, { value: start, touched: true }, () => ({ touched: false }));
    const before = row.texts();
    await host.write({ value: row.second() });
    await type(row.stops().at(-1) ?? textbox(), row.name === 'ChipList' ? row.half : '{Backspace}');
    await leave();
    host.reports.length = 0;
    (pick(document.body, 'form') as HTMLFormElement).reset();
    await settle();
    expect(row.texts()).toEqual(before);
    expect(host.reports).toEqual([start]);
  });
});

describe('DateRangePicker when the app resets its form from code', () => {
  const row = rowOf('DateRangePicker');

  it('drops a complete side while the value is empty', async () => {
    const host = mount(row.component, { value: null, touched: true });
    const before = row.texts();
    await type(row.stops()[0], '12052026');
    await leave();
    expect(row.texts().slice(0, 3)).toEqual(['12', '5', '2026']);
    await host.write({ touched: false });
    expect(row.texts()).toEqual(before);
    expect(host.reports).toEqual([]);
  });

  it('keeps the start while the focus is in the end', async () => {
    const host = mount(row.component, { value: null, touched: true });
    await type(row.stops()[0], '1');
    row.stops()[3].focus();
    await nextTick();
    const typed = row.texts();
    await host.write({ touched: false });
    expect(row.texts()).toEqual(typed);
  });
});

describe('DatePicker when the app resets its form from code', () => {
  it('keeps what the user typed while the popup is open', async () => {
    stubTopLayer();
    const row = rowOf('DatePicker');
    const host = mount(row.component, { value: null, touched: true, open: false });
    await type(row.stops()[0], row.half);
    await leave();
    const typed = row.texts();
    await host.write({ open: true });
    await host.write({ touched: false });
    await host.write({ open: false });
    expect(row.texts()).toEqual(typed);
  });

  it('drops what the user typed when the window has lost the focus', async () => {
    const row = rowOf('DatePicker');
    const host = mount(row.component, { value: null, touched: true });
    const before = row.texts();
    await type(row.stops()[0], row.half);
    vi.spyOn(document, 'hasFocus').mockReturnValue(false);
    await host.write({ touched: false });
    expect(row.texts()).toEqual(before);
  });
});

describe('a control that shows only its value', () => {
  it('NumberField: has no typed text left after the focus leaves it', async () => {
    const host = mount(NumberFieldRoot as Component, { value: null, touched: true }, undefined, () =>
      h(NumberFieldInput, { 'aria-label': 'Amount' }),
    );
    const input = textbox('spinbutton');
    await type(input, '-');
    expect(input.value).toBe('-');
    await leave();
    expect(input.value).toBe('');
    await host.write({ touched: false });
    expect(input.value).toBe('');
    expect(host.reports).toEqual([]);
  });

  it('Input: has every typed text in its value', async () => {
    const host = mount(Input as Component, { value: '', touched: true });
    await type(textbox(), 'half');
    await leave();
    expect(host.reports.at(-1)).toBe('half');
    await host.write({ value: '', touched: false });
    expect(textbox().value).toBe('');
  });

  it('FileUpload: has every chosen file in its value', async () => {
    const stub = installFileInputStub();
    const host = mount(FileUploadRoot as Component, { value: [], touched: true });
    const input = pick(document.body, 'input[type="file"]') as HTMLInputElement;
    const file = new File(['a'], 'a.txt');
    input.files = [file] as unknown as FileList;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await settle();
    expect(host.reports.at(-1)).toEqual([file]);
    await host.write({ value: [], touched: false });
    await settle();
    expect(input.files).toHaveLength(0);
    stub.restore();
  });
});
