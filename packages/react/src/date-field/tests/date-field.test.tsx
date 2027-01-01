// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DateField, type DateFieldElement } from '../index';
import { Day, group, segment, segments, shown, spinbuttons, texts, ymd } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('DateField segments', () => {
  it('follows the locale: en-US month/day/year, de-DE day.month.year', () => {
    const { rerender } = render(<Day />);
    expect(texts()).toEqual(['mm', '/', 'dd', '/', 'yyyy']);
    expect(spinbuttons().map((element) => element.dataset.type)).toEqual(['month', 'day', 'year']);
    rerender(<Day locale="de-DE" />);
    expect(spinbuttons().map((element) => element.dataset.type)).toEqual(['day', 'month', 'year']);
    expect(group().children[1].textContent).toBe('.');
  });

  it('shows the Persian calendar and digits for fa-IR', () => {
    render(<Day locale="fa-IR" defaultValue="2026-12-05" />);
    expect(shown().join('')).toMatch(/^[\u06F0-\u06F9]+$/);
    expect(shown()[0]).toBe('۱۴۰۵');
  });

  it('gives every segment a unique id and the literals a counter', () => {
    render(<Day id="d" />);
    const ids = segments().map((child) => child.id);
    expect(ids).toEqual(['d-month', 'd-literal-1', 'd-day', 'd-literal-2', 'd-year']);
    expect(group().id).toBe('d');
  });

  it('sets the roles, the placeholders and the hidden literals', () => {
    render(<Day />);
    const month = segment('month');
    expect(month.getAttribute('data-placeholder')).toBe('');
    expect(month.getAttribute('contenteditable')).toBe('true');
    expect(month.getAttribute('inputmode')).toBe('numeric');
    expect(month.getAttribute('tabindex')).toBe('0');
    expect(month.getAttribute('aria-valuemin')).toBe('1');
    expect(month.getAttribute('aria-valuemax')).toBe('12');
    expect(month.getAttribute('aria-valuenow')).toBeNull();
    expect(month.getAttribute('aria-valuetext')).toBe('Empty');
    const literal = group().children[1];
    expect(literal.getAttribute('aria-hidden')).toBe('true');
    expect(literal.getAttribute('role')).toBeNull();
    expect(literal.getAttribute('data-type')).toBe('literal');
  });

  it('names a segment by its unit and the name of the field', () => {
    render(<Day />);
    expect(screen.getByRole('group', { name: 'Day' })).toBe(group());
    expect(segment('month').getAttribute('aria-label')).toBe('month, Day');
  });

  it('shows the value and the month name in the value text', () => {
    render(<Day defaultValue={new Date(2026, 11, 5)} />);
    expect(shown()).toEqual(['12', '5', '2026']);
    expect(segment('month').getAttribute('aria-valuetext')).toBe('12, December');
    expect(segment('year').getAttribute('aria-valuenow')).toBe('2026');
    expect(segment('month').hasAttribute('data-placeholder')).toBe(false);
  });
});

describe('DateField typing', () => {
  it('types a whole date and emits from the first digit of the last unit', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Day onValueChange={onValueChange} />);
    await user.click(segment('month'));
    await user.keyboard('12052026');
    expect(shown()).toEqual(['12', '5', '2026']);
    // The year emits at each digit once the field is complete.
    expect(onValueChange).toHaveBeenCalledTimes(4);
    const [value, details] = onValueChange.mock.calls.at(-1) as [Date, { reason: string }];
    expect(ymd(value)).toBe('2026-12-05');
    expect(value.getHours()).toBe(0);
    expect(details.reason).toBe('user');
  });

  it('moves focus to the next segment when no further digit fits', async () => {
    const user = userEvent.setup();
    render(<Day />);
    await user.click(segment('month'));
    await user.keyboard('2');
    expect(document.activeElement).toBe(segment('day'));
    // The month is February here, so the day ends at 29: a 3 cannot take a second digit.
    await user.keyboard('3');
    expect(document.activeElement).toBe(segment('year'));
    expect(shown()).toEqual(['2', '3', 'yyyy']);
  });

  it('keeps a typed leading zero until the next digit', async () => {
    const user = userEvent.setup();
    render(<Day />);
    await user.click(segment('month'));
    await user.keyboard('0');
    expect(shown()[0]).toBe('0');
    await user.keyboard('4');
    expect(shown()[0]).toBe('4');
    expect(document.activeElement).toBe(segment('day'));
  });

  it('keeps a year below 100 as that year', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Day defaultValue={new Date(2026, 11, 5)} onValueChange={onValueChange} />);
    await user.click(segment('year'));
    await user.keyboard('20');
    const last = onValueChange.mock.calls.at(-1)?.[0] as Date;
    expect(last.getFullYear()).toBe(20);
  });

  it('clips the day to the length of the month in the same change', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Day defaultValue={new Date(2026, 0, 31)} onValueChange={onValueChange} />);
    await user.click(segment('month'));
    await user.keyboard('2');
    expect(ymd(onValueChange.mock.calls.at(-1)?.[0] as Date)).toBe('2026-02-28');
    expect(shown()).toEqual(['2', '28', '2026']);
  });

  it('accepts the digits of the locale', async () => {
    const user = userEvent.setup();
    render(<Day locale="fa-IR" />);
    await user.click(spinbuttons()[0] ?? document.body);
    await user.keyboard('۱۴۰۵');
    expect(shown()[0]).toBe('۱۴۰۵');
  });

  it('ignores letters and cancels the native edit', async () => {
    const user = userEvent.setup();
    render(<Day />);
    await user.click(segment('month'));
    await user.keyboard('x');
    expect(shown()[0]).toBe('mm');
  });
});

describe('DateField keys', () => {
  it('steps with the arrows, wraps inside the unit and seeds an empty unit with today', async () => {
    const user = userEvent.setup();
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 5, 15) });
    render(<Day />);
    await user.click(segment('month'));
    await user.keyboard('{ArrowUp}');
    expect(shown()[0]).toBe('6');
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(shown()[0]).toBe('4');
    await user.keyboard('{Home}');
    expect(shown()[0]).toBe('1');
    await user.keyboard('{ArrowDown}');
    expect(shown()[0]).toBe('12');
    await user.keyboard('{End}');
    expect(shown()[0]).toBe('12');
    vi.useRealTimers();
  });

  it('takes the larger step of Page Up and Page Down', async () => {
    const user = userEvent.setup();
    render(<Day defaultValue={new Date(2026, 5, 10)} />);
    await user.click(segment('day'));
    await user.keyboard('{PageUp}');
    expect(shown()[1]).toBe('17');
    await user.keyboard('{PageDown}{PageDown}');
    expect(shown()[1]).toBe('3');
  });

  it('moves between segments with Left and Right and stays at the ends', async () => {
    const user = userEvent.setup();
    render(<Day />);
    await user.click(segment('month'));
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(segment('month'));
    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');
    expect(document.activeElement).toBe(segment('year'));
  });

  it('removes the last digit with Backspace and moves back from an empty segment', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Day defaultValue={new Date(2026, 11, 5)} onValueChange={onValueChange} />);
    await user.click(segment('year'));
    await user.keyboard('{Backspace}');
    expect(shown()[2]).toBe('202');
    await user.keyboard('{Backspace}{Backspace}{Backspace}');
    expect(shown()[2]).toBe('yyyy');
    await user.keyboard('{Backspace}');
    expect(document.activeElement).toBe(segment('day'));
  });

  it('prevents Enter so no line break is typed', async () => {
    const user = userEvent.setup();
    render(<Day />);
    await user.click(segment('month'));
    const prevented = vi.fn();
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') prevented(event.defaultPrevented);
    });
    await user.keyboard('{Enter}');
    expect(prevented).toHaveBeenCalledWith(true);
  });

  it('lets Tab through to the browser', async () => {
    const user = userEvent.setup();
    render(<Day />);
    await user.click(segment('month'));
    await user.tab();
    expect(document.activeElement).toBe(segment('day'));
  });
});

describe('DateField value', () => {
  it('keeps the time of the value and builds from null at 00:00', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Day defaultValue={new Date(2026, 11, 5, 14, 35, 20)} onValueChange={onValueChange} />);
    await user.click(segment('day'));
    await user.keyboard('7');
    const value = onValueChange.mock.calls.at(-1)?.[0] as Date;
    expect([value.getDate(), value.getHours(), value.getMinutes(), value.getSeconds()]).toEqual([7, 14, 35, 20]);
  });

  it('emits a new object, never the one passed in', async () => {
    const user = userEvent.setup();
    const given = new Date(2026, 11, 5);
    const onValueChange = vi.fn();
    render(<Day value={given} onValueChange={onValueChange} />);
    await user.click(segment('day'));
    await user.keyboard('{ArrowUp}');
    expect(onValueChange.mock.calls[0]?.[0]).not.toBe(given);
    expect(given.getDate()).toBe(5);
  });

  it('reads an ISO text for value and defaultValue', () => {
    const { rerender } = render(<Day defaultValue="2026-12-05" />);
    expect(shown()).toEqual(['12', '5', '2026']);
    rerender(<Day value="2027-01-02" />);
    expect(shown()).toEqual(['1', '2', '2027']);
  });

  it('shows a change at once over a value the parent keeps', async () => {
    const user = userEvent.setup();
    render(<Day value={new Date(2026, 11, 5)} onValueChange={() => undefined} />);
    await user.click(segment('day'));
    await user.keyboard('{ArrowUp}');
    expect(shown()).toEqual(['12', '6', '2026']);
  });

  it('emits nothing for a value written from outside, and shows it', () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Day value={new Date(2026, 11, 5)} onValueChange={onValueChange} />);
    rerender(<Day value={null} onValueChange={onValueChange} />);
    expect(shown()).toEqual(['mm', 'dd', 'yyyy']);
    rerender(<Day value={new Date(2020, 0, 1)} onValueChange={onValueChange} />);
    expect(shown()).toEqual(['1', '1', '2020']);
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe('DateField half-filled field', () => {
  it('keeps value null while some units are filled, then emits when the last is', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Day onValueChange={onValueChange} />);
    await user.click(segment('month'));
    await user.keyboard('12');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(group().hasAttribute('data-filled')).toBe(false);
    await user.keyboard('05');
    expect(onValueChange).not.toHaveBeenCalled();
    await user.keyboard('2');
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(group().hasAttribute('data-filled')).toBe(true);
  });

  it('keeps the typed segments when focus leaves a half-filled empty field', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Day />
        <button type="button">out</button>
      </>,
    );
    await user.click(segment('month'));
    await user.keyboard('12');
    await user.click(screen.getByRole('button'));
    expect(shown()).toEqual(['12', 'dd', 'yyyy']);
  });

  it('keeps the value while a segment is emptied and shows it again on leaving', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <>
        <Day defaultValue={new Date(2026, 11, 5)} onValueChange={onValueChange} />
        <button type="button">out</button>
      </>,
    );
    await user.click(segment('day'));
    await user.keyboard('{Backspace}');
    expect(shown()).toEqual(['12', 'dd', '2026']);
    expect(onValueChange).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button'));
    expect(shown()).toEqual(['12', '5', '2026']);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('emits a new value when the emptied unit gets a value, and null when all are emptied', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Day defaultValue={new Date(2026, 11, 5)} onValueChange={onValueChange} />);
    await user.click(segment('day'));
    await user.keyboard('{Backspace}9');
    expect(ymd(onValueChange.mock.calls.at(-1)?.[0] as Date)).toBe('2026-12-09');
    onValueChange.mockClear();
    for (const name of ['year', 'day', 'month']) {
      await user.click(segment(name));
      await user.keyboard('{Backspace}{Backspace}{Backspace}{Backspace}');
    }
    expect(onValueChange.mock.calls.at(-1)?.[0]).toBeNull();
    expect(group().hasAttribute('data-filled')).toBe(false);
  });
});

describe('DateField facts', () => {
  it('renders the ten facts on the root', () => {
    render(<Day disabled readOnly required invalid pending touched dirty submitted defaultValue="2026-12-05" />);
    for (const fact of [
      'disabled',
      'readonly',
      'required',
      'invalid',
      'pending',
      'touched',
      'dirty',
      'submitted',
      'filled',
    ]) {
      expect(group().hasAttribute(`data-${fact}`)).toBe(true);
    }
    expect(group().hasAttribute('data-focused')).toBe(false);
  });

  it('sets data-focused while focus is inside, and touched when it leaves the field only', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Day />
        <button type="button">out</button>
      </>,
    );
    await user.click(segment('month'));
    expect(group().hasAttribute('data-focused')).toBe(true);
    await user.keyboard('{ArrowRight}');
    expect(group().hasAttribute('data-touched')).toBe(false);
    await user.click(screen.getByRole('button'));
    expect(group().hasAttribute('data-focused')).toBe(false);
    expect(group().hasAttribute('data-touched')).toBe(true);
  });

  it('calls onFocus and onBlur only when focus enters or leaves the field', async () => {
    const user = userEvent.setup();
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    render(
      <>
        <Day onFocus={onFocus} onBlur={onBlur} />
        <button type="button">out</button>
      </>,
    );
    await user.click(segment('month'));
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onBlur).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button'));
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it('shows the invalid look only after touch, and counts a value outside min and max as invalid', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <>
        <Day defaultValue={new Date(2026, 11, 5)} min="2026-12-10" onValueChange={onValueChange} />
        <button type="button">out</button>
      </>,
    );
    expect(group().hasAttribute('data-invalid')).toBe(false);
    await user.click(segment('day'));
    await user.keyboard('{ArrowUp}');
    expect(onValueChange).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button'));
    expect(group().hasAttribute('data-invalid')).toBe(true);
    expect(segment('day').getAttribute('aria-invalid')).toBe('true');
  });
});

describe('DateField disabled and read-only', () => {
  it('makes no segment focusable when disabled', () => {
    render(<Day disabled defaultValue="2026-12-05" />);
    for (const element of spinbuttons()) {
      expect(element.hasAttribute('tabindex')).toBe(false);
      expect(element.getAttribute('aria-disabled')).toBe('true');
      expect(element.getAttribute('contenteditable')).toBeNull();
    }
    expect(group().getAttribute('aria-disabled')).toBe('true');
  });

  it('keeps read-only segments focusable but not editable', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Day readOnly defaultValue="2026-12-05" onValueChange={onValueChange} />);
    await user.click(segment('day'));
    expect(document.activeElement).toBe(segment('day'));
    await user.keyboard('{ArrowUp}9');
    expect(shown()).toEqual(['12', '5', '2026']);
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(segment('year'));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(segment('day').getAttribute('aria-readonly')).toBe('true');
  });
});

describe('DateField parts', () => {
  it('renders a custom children function and a render element on the root', () => {
    render(
      <DateField.Root aria-label="Day" locale="en-US" data-testid="root" render={<section />} defaultValue="2026-12-05">
        {(segment) => <DateField.Segment segment={segment} className="mine" data-extra={segment.type} />}
      </DateField.Root>,
    );
    const root = screen.getByTestId('root');
    expect(root.tagName).toBe('SECTION');
    expect(root.getAttribute('role')).toBe('group');
    expect(root.querySelectorAll('.mine.cck-date-field__segment')).toHaveLength(5);
    expect(root.querySelector('[data-extra="year"]')?.textContent).toBe('2026');
  });

  it('types the segment the children function gets', () => {
    render(
      <DateField.Root aria-label="Day" locale="en-US" defaultValue="2026-12-05">
        {(segment) => {
          // @ts-expect-error a segment has no field `nope`
          expect(segment.nope).toBeUndefined();
          return segment.text;
        }}
      </DateField.Root>,
    );
    expect(group().textContent).toBe('12/5/2026');
  });

  it('always renders a span for a segment: a render prop is a type error', () => {
    render(
      <DateField.Root aria-label="Day" locale="en-US" defaultValue="2026-12-05">
        {(segment) => (
          // @ts-expect-error The segment element is fixed, so `render` is not a prop of `DateField.Segment`.
          <DateField.Segment segment={segment} render={<b />} />
        )}
      </DateField.Root>,
    );
    expect(screen.getByRole('spinbutton', { name: /^day/i }).tagName).toBe('SPAN');
    expect(document.querySelector('.cck-date-field b')).toBeNull();
  });

  it('throws a named error for a Segment outside a Root', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() =>
      render(
        <DateField.Segment segment={{ id: 'x', type: 'year', text: '1', isPlaceholder: false, isEditable: true }} />,
      ),
    ).toThrow('CocoKits: <DateField.Segment> must be placed within <DateField.Root>.');
  });

  it('gives the ref the element with focus() and reset()', () => {
    const ref = createRef<DateFieldElement>();
    render(<Day ref={ref} />);
    expect(ref.current).toBe(group());
    act(() => {
      ref.current?.focus();
    });
    expect(document.activeElement).toBe(segment('month'));
    expect(typeof ref.current?.reset).toBe('function');
  });

  it('uses the labels for names and placeholders', () => {
    render(<Day labels={{ month: 'Mois', monthPlaceholder: 'MM', empty: 'Vide' }} />);
    expect(screen.getByRole('spinbutton', { name: /^Mois/ }).textContent).toBe('MM');
    expect(screen.getByRole('spinbutton', { name: /^Mois/ }).getAttribute('aria-valuetext')).toBe('Vide');
  });
});
