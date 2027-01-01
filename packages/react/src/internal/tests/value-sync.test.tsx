// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useFormParticipation } from '@cocokits/react-core';
import type { ReasonChangeEvent } from '@cocokits/shared';
import { useEffect, useRef, useState, type ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Calendar } from '../../calendar';
import { day, selectedDays } from '../../calendar/tests/fixtures';
import { Checkbox } from '../../checkbox';
import { DateField } from '../../date-field';
import { DatePicker, DateRangePicker } from '../../date-picker';
import { Input } from '../../input';
import { stubTopLayer } from '../../time-picker/tests/fixtures';
import { useControllableState } from '../use-controllable-state';
import { must, nextTask, strict } from './choice-fixtures';
import { shown as segments, spinbuttons } from './date-time-fixtures';

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

type Event = ReasonChangeEvent & { readonly value: unknown };
type OnChange = (value: unknown, event: Event) => void;

/** The props of a control; a key that is not given is not passed. */
interface Binding {
  readonly value?: unknown;
  readonly defaultValue?: unknown;
  readonly onChange?: OnChange;
}

/** A control under test, with the value `start` at first and `changed` after the change of the user. */
interface Subject {
  readonly name: string;
  readonly view: (binding: Binding) => ReactElement;
  readonly start: unknown;
  readonly changed: unknown;
  /** Values the parent passes one after the other; the last one is neither of the shown values before it. */
  readonly writes: readonly unknown[];
  readonly shown: () => unknown;
  readonly change: () => Promise<void>;
}

function Probe({ value, defaultValue, onChange }: Binding): ReactElement {
  const elementRef = useRef<HTMLInputElement | null>(null);
  const [mountValue] = useState(value ?? defaultValue);
  const [state, setState] = useControllableState<unknown, ReasonChangeEvent>({
    value,
    defaultValue,
    onChange,
    name: '<Probe value>',
  });
  useFormParticipation({
    elementRef,
    getValue: () => String(state),
    onReset: (event) => void setState(mountValue, { reason: 'form-reset', event }),
  });
  return (
    <>
      <input type="hidden" ref={elementRef} />
      <button type="button" onClick={(event) => setState('Grace', { reason: 'user', event: event.nativeEvent })}>
        change
      </button>
      <output>{String(state)}</output>
    </>
  );
}

const textbox = (): HTMLInputElement => screen.getByRole('textbox');
const checkbox = (): HTMLInputElement => screen.getByRole('checkbox');

const subjects: readonly Subject[] = [
  {
    name: 'useControllableState',
    view: (binding) => <Probe {...binding} />,
    start: 'Ada',
    changed: 'Grace',
    writes: ['Alan'],
    shown: () => screen.getByRole('status').textContent,
    change: () => userEvent.click(screen.getByRole('button')),
  },
  {
    name: 'Input',
    view: ({ onChange, ...binding }) => (
      <Input aria-label="Name" {...(binding as object)} onValueChange={onChange as never} />
    ),
    start: 'Ada',
    changed: 'Grace',
    writes: ['Alan'],
    shown: () => textbox().value,
    change: async () => {
      // One change event, as a paste gives.
      textbox().focus();
      textbox().select();
      await userEvent.paste('Grace');
    },
  },
  {
    name: 'Checkbox',
    view: ({ onChange, value, defaultValue }) => (
      <Checkbox
        {...(value === undefined ? {} : { checked: value as boolean })}
        defaultChecked={defaultValue as boolean | undefined}
        onCheckedChange={onChange}
      >
        Accept
      </Checkbox>
    ),
    start: false,
    changed: true,
    // A checkbox has only two values, so the third one is the first one written again.
    writes: [true, false],
    shown: () => {
      expect(checkbox().closest('.cck-checkbox')?.hasAttribute('data-checked')).toBe(checkbox().checked);
      return checkbox().checked;
    },
    change: () => userEvent.click(checkbox()),
  },
];

/** Renders a subject in a form, bound one-way, two-way or not at all. */
function setup(subject: Subject, mode: 'unbound' | 'one-way' | 'two-way', start: unknown = subject.start) {
  const onChange = vi.fn<OnChange>();
  const parent: { write: (value: unknown) => void } = { write: () => undefined };
  function Parent(): ReactElement {
    const [value, setValue] = useState(() => start);
    const [, setRenders] = useState(0);
    useEffect(() => {
      parent.write = (next) => {
        setValue(() => next);
        setRenders((count) => count + 1);
      };
    }, []);
    const report: OnChange = (next, event) => {
      onChange(next, event);
      if (mode === 'two-way') setValue(() => next);
    };
    return (
      <form>
        {subject.view({ ...(mode === 'unbound' ? { defaultValue: start } : { value }), onChange: report })}
        <p data-testid="parent">{String(value)}</p>
      </form>
    );
  }
  render(strict(<Parent />));
  return {
    onChange,
    reasons: () => onChange.mock.calls.map(([, event]) => event.reason),
    /** The parent renders again with this value, also when it has it already. */
    write: (value: unknown) => {
      act(() => {
        parent.write(value);
      });
    },
    reset: () =>
      act(async () => {
        must(document.querySelector('form')).reset();
        await nextTask();
      }),
  };
}

describe.each(subjects)('the value of $name', (subject) => {
  const { start, changed, shown, change } = subject;

  it('row 1: unbound, shows and reports a change of the user', async () => {
    const { onChange } = setup(subject, 'unbound');
    expect(shown()).toBe(start);
    await change();
    expect(shown()).toBe(changed);
    expect(onChange).toHaveBeenCalledExactlyOnceWith(changed, {
      value: changed,
      reason: 'user',
      event: expect.any(window.Event) as unknown,
    });
  });

  it('rows 2 and 3: one-way, keeps the change, also when the parent renders again with its value', async () => {
    const { reasons, write } = setup(subject, 'one-way');
    expect(shown()).toBe(start);
    await change();
    await act(nextTask);
    expect(shown()).toBe(changed);
    write(start);
    expect(shown()).toBe(changed);
    expect(reasons()).toEqual(['user']);
  });

  it('row 4: one-way, a new value of the parent replaces the change and reports nothing', async () => {
    const { reasons, write } = setup(subject, 'one-way');
    await change();
    subject.writes.forEach(write);
    expect(shown()).toBe(subject.writes.at(-1));
    expect(reasons()).toEqual(['user']);
  });

  it('row 5: one-way, the parent passes the changed value, and nothing happens', async () => {
    const { reasons, write } = setup(subject, 'one-way');
    await change();
    write(changed);
    expect(shown()).toBe(changed);
    expect(reasons()).toEqual(['user']);
  });

  it('rows 6 and 7: two-way, the parent holds the change and can write the old value back', async () => {
    const { reasons, write } = setup(subject, 'two-way');
    await change();
    expect(shown()).toBe(changed);
    expect(screen.getByTestId('parent').textContent).toBe(String(changed));
    write(start);
    expect(shown()).toBe(start);
    expect(reasons()).toEqual(['user']);
  });

  it('row 8: two-way, a render with the same value changes nothing', () => {
    const { reasons, write } = setup(subject, 'two-way');
    write(start);
    expect(shown()).toBe(start);
    expect(reasons()).toEqual([]);
  });

  it('row 9: one-way, a form reset restores the value at mount and reports it', async () => {
    const { reasons, onChange, reset } = setup(subject, 'one-way');
    await change();
    await reset();
    expect(shown()).toBe(start);
    expect(reasons()).toEqual(['user', 'form-reset']);
    expect(onChange).toHaveBeenLastCalledWith(start, expect.objectContaining({ value: start }));
    await reset();
    expect(reasons()).toEqual(['user', 'form-reset']);
  });

  it('row 10: one-way, the server and the first client render show the value with no warning', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const onChange = vi.fn();
    // The changed value, so a checkbox is checked.
    const ui = strict(subject.view({ value: changed, onChange }));
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = renderToString(ui);
    expect(shown()).toBe(changed);
    render(ui, { container, hydrate: true });
    expect(shown()).toBe(changed);
    expect(error).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
  });
});

const names = { 'aria-label': 'When', locale: 'en-US' } as const;
/** Raises the first day segment by one. */
const raiseDay = async (): Promise<void> => {
  act(() => {
    must(spinbuttons().find((element) => element.dataset.type === 'day')).focus();
  });
  await userEvent.keyboard('{ArrowUp}');
};

const dateSubjects: readonly Subject[] = [
  {
    name: 'DateField',
    view: ({ onChange, ...binding }) => (
      <DateField.Root {...names} {...(binding as object)} onValueChange={onChange as never} />
    ),
    start: '12/5/2026',
    changed: '12/6/2026',
    writes: [],
    shown: () => segments().join('/'),
    change: raiseDay,
  },
  {
    name: 'DatePicker',
    view: ({ onChange, ...binding }) => (
      <DatePicker.Root {...names} {...(binding as object)} onValueChange={onChange as never} />
    ),
    start: '12/5/2026',
    changed: '12/6/2026',
    writes: [],
    shown: () => segments().join('/'),
    change: raiseDay,
  },
  {
    name: 'Calendar',
    view: ({ onChange, ...binding }) => (
      <Calendar.Root {...names} {...(binding as object)} onValueChange={onChange as never} />
    ),
    start: '2026-12-05',
    changed: '2026-12-06',
    writes: [],
    shown: () => selectedDays().join(),
    change: () => userEvent.click(day('2026-12-06')),
  },
];

describe.each(dateSubjects)('the date of $name, bound one-way', (subject) => {
  const isCalendar = subject.name === 'Calendar';
  const rows: [string, () => unknown][] = [
    // The value of a Calendar is a Date, never a text.
    ...(isCalendar ? [] : [['rows 2 and 3: a text', () => '2026-12-05'] as [string, () => unknown]]),
    ['rows 2, 3 and 11: a new Date of the same time', () => new Date(2026, 11, 5, 9, 30)],
  ];

  it.each(rows)('%s keeps the change when the parent renders again', async (_name, value) => {
    const { reasons, write } = setup(subject, 'one-way', value());
    expect(subject.shown()).toBe(subject.start);
    await subject.change();
    expect(subject.shown()).toBe(subject.changed);
    write(value());
    expect(subject.shown()).toBe(subject.changed);
    expect(reasons()).toEqual([isCalendar ? 'select' : 'user']);
  });
});

it('row 12: a date range picker keeps the change when the parent passes a new range of the same two times', async () => {
  const range = () => ({ start: new Date(2026, 11, 5), end: new Date(2026, 11, 12) });
  const subject: Subject = {
    ...must(dateSubjects[0]),
    view: ({ onChange, ...binding }) => (
      <DateRangePicker.Root {...names} {...(binding as object)} onValueChange={onChange as never} />
    ),
  };
  const { reasons, write } = setup(subject, 'one-way', range());
  expect(segments().join('/')).toBe('12/5/2026/12/12/2026');
  await raiseDay();
  expect(segments().join('/')).toBe('12/6/2026/12/12/2026');
  write(range());
  expect(segments().join('/')).toBe('12/6/2026/12/12/2026');
  expect(reasons()).toEqual(['user']);
});

it('an Input and a Checkbox bound to null start empty, also with a default, and a form reset keeps them so', async () => {
  const onChange = vi.fn();
  render(
    <form>
      <Input aria-label="Name" value={null} defaultValue="Ada" onValueChange={onChange} />
      <Checkbox checked={null} defaultChecked onCheckedChange={onChange}>
        Accept
      </Checkbox>
    </form>,
  );
  expect([textbox().value, checkbox().checked]).toEqual(['', false]);
  must(document.querySelector('form')).reset();
  await act(nextTask);
  expect([textbox().value, checkbox().checked]).toEqual(['', false]);
  expect(onChange).not.toHaveBeenCalled();
});

it('an Input warns when its value switches between controlled and uncontrolled', () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const { rerender } = render(<Input aria-label="Name" value="Ada" />);
  rerender(<Input aria-label="Name" />);
  expect(textbox().value).toBe('Ada');
  expect(error).toHaveBeenCalledExactlyOnceWith(
    expect.stringContaining('<Input value> changed from controlled to uncontrolled'),
  );
});
