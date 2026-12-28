// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DateField, type DateFieldRootProps } from '../../date-field';
import { DatePicker, DateRangePicker } from '../../date-picker';
import { TimeField, type TimeFieldRootProps } from '../../time-field';
import { TimePicker } from '../../time-picker';
import { must, nextTask, strict } from './choice-fixtures';

const onValueChange = vi.fn<(value: Date | null) => void>();
const consoleError = vi.spyOn(console, 'error');

afterEach(() => {
  cleanup();
  expect(consoleError).not.toHaveBeenCalled();
  vi.clearAllMocks();
});

const names = { 'aria-label': 'When', locale: 'en-US', onValueChange } as const;
const dateField = (props: Partial<DateFieldRootProps> = {}): ReactElement =>
  strict(<DateField.Root {...names} defaultValue="2026-12-04" {...props} />);
const timeField = (props: Partial<TimeFieldRootProps> = {}): ReactElement =>
  strict(<TimeField.Root {...names} defaultValue="2026-12-04T09:30" {...props} />);

const rangeProps = {
  ...names,
  defaultValue: { start: new Date(2026, 11, 4), end: new Date(2026, 11, 9) },
  onValueChange: () => {
    onValueChange(null);
  },
} as const;

const part = (unit: string): HTMLElement => must(document.querySelector<HTMLElement>(`[data-type="${unit}"]`));
const shown = (): string[] => screen.getAllByRole('spinbutton').map((element) => element.textContent);
const focusOn = (unit: string): HTMLElement => {
  act(() => {
    part(unit).focus();
  });
  return part(unit);
};
const blur = (element: HTMLElement): void => {
  act(() => {
    element.blur();
  });
};
/** The dates that the field reported, as year-month-day. */
const days = (): string[] => onValueChange.mock.calls.map(([value]) => must(value).toLocaleDateString('sv'));
const hours = (): number[] => onValueChange.mock.calls.map(([value]) => must(value).getHours());

const send = (target: HTMLElement, event: Event): boolean => {
  let isAllowed = true;
  act(() => {
    isAllowed = target.dispatchEvent(event);
  });
  return isAllowed;
};
const start = (target: HTMLElement): boolean =>
  send(target, new CompositionEvent('compositionstart', { bubbles: true, data: '' }));
const end = (target: HTMLElement, data: string): boolean =>
  send(target, new CompositionEvent('compositionend', { bubbles: true, data }));
const input = (
  target: HTMLElement,
  type: 'beforeinput' | 'input',
  inputType: string,
  data: string | null,
  isComposing: boolean,
): boolean => {
  // Chromium and Firefox do not let a page cancel the text of a composition.
  const cancelable = type === 'beforeinput' && inputType !== 'insertCompositionText';
  return send(target, new InputEvent(type, { inputType, data, isComposing, bubbles: true, cancelable }));
};

/** What the browser does to the segment: it writes behind the text that is there, into the same text node. */
const append =
  (data: string) =>
  (target: HTMLElement): void => {
    const node = must(document.createTreeWalker(target, NodeFilter.SHOW_TEXT).nextNode()) as Text;
    node.data += data;
  };
/** The browser replaces the text node by its own nodes. */
const replace =
  (data: string) =>
  (target: HTMLElement): void => {
    target.replaceChildren(data, document.createElement('br'));
  };

/** One step of a composition: the browser writes between the two events, unless the page cancels the first one. */
function edit(
  target: HTMLElement,
  data: string | null,
  write: (target: HTMLElement) => void,
  { inputType = 'insertCompositionText', isComposing = true } = {},
): void {
  if (!input(target, 'beforeinput', inputType, data, isComposing)) return;
  write(target);
  input(target, 'input', inputType, data, isComposing);
}

/** A whole composition in the order of Chromium, up to its end. */
function compose(target: HTMLElement, data: string, write = append(data)): void {
  start(target);
  edit(target, data, write);
  end(target, data);
}

/** The next task, where the field takes the composed text. */
const settle = (): Promise<void> => act(nextTask);

describe('composed text in a Date field', () => {
  it('compose one digit', async () => {
    render(dateField());
    const day = focusOn('day');
    const node = day.firstChild;
    start(day);
    edit(day, '6', append('6'));
    // The browser wrote it, so the test shows what a user sees without the field.
    expect(day.textContent).toBe('46');
    end(day, '6');
    expect(day.textContent).toBe('4');
    expect([...day.childNodes]).toEqual([node]);
    expect(onValueChange).not.toHaveBeenCalled();
    await settle();
    expect(shown()).toEqual(['12', '6', '2026']);
    expect([...day.childNodes]).toEqual([node]);
    expect(days()).toEqual(['2026-12-06']);
    expect(document.activeElement).toBe(part('year'));
  });

  it('"12"', async () => {
    render(dateField());
    compose(focusOn('day'), '12');
    await settle();
    expect(shown()).toEqual(['12', '12', '2026']);
    expect(days()).toEqual(['2026-12-12']);
    expect(document.activeElement).toBe(part('year'));
  });

  it('"12" and a digit for the next unit', async () => {
    render(dateField());
    compose(focusOn('month'), '117');
    await settle();
    expect(shown()).toEqual(['11', '7', '2026']);
    expect(days()).toEqual(['2026-11-07']);
    expect(document.activeElement).toBe(part('year'));
  });

  it.each(['６', '٦'])('full-width digit, or one of another script: %s', async (digit) => {
    render(dateField());
    compose(focusOn('day'), digit);
    await settle();
    expect(shown()).toEqual(['12', '6', '2026']);
    expect(days()).toEqual(['2026-12-06']);
  });

  it('Android insertCompositionText', async () => {
    render(dateField());
    const day = focusOn('day');
    send(day, new KeyboardEvent('keydown', { key: 'Unidentified', keyCode: 229, bubbles: true }));
    edit(day, '6', append('6'), { isComposing: false });
    expect(day.textContent).toBe('4');
    await settle();
    expect(shown()).toEqual(['12', '6', '2026']);
    expect(days()).toEqual(['2026-12-06']);
  });

  it('WebKit order', async () => {
    render(dateField());
    const day = focusOn('day');
    start(day);
    edit(day, '6', append('6'));
    const remove = (target: HTMLElement): void => {
      (target.firstChild as Text).data = '4';
    };
    edit(day, null, remove, { inputType: 'deleteCompositionText' });
    edit(day, '6', append('6'), { inputType: 'insertFromComposition' });
    end(day, '6');
    send(day, new KeyboardEvent('keydown', { key: '6', keyCode: 229, bubbles: true }));
    await settle();
    expect(shown()).toEqual(['12', '6', '2026']);
    expect(days()).toEqual(['2026-12-06']);
  });

  it('Firefox order (input after compositionend)', async () => {
    render(dateField());
    const day = focusOn('day');
    start(day);
    input(day, 'beforeinput', 'insertCompositionText', '6', true);
    append('6')(day);
    end(day, '6');
    input(day, 'input', 'insertCompositionText', '6', false);
    expect(day.textContent).toBe('4');
    await settle();
    expect(shown()).toEqual(['12', '6', '2026']);
    expect(days()).toEqual(['2026-12-06']);
  });

  it.each(['insertText', 'insertFromComposition'])(
    'insertText after compositionend enters nothing twice: %s',
    async (inputType) => {
      render(dateField());
      const day = focusOn('day');
      // The day stays the focused segment after a 1, so a second 1 would make 11.
      compose(day, '1');
      edit(day, '1', append('1'), { inputType, isComposing: false });
      await settle();
      expect(shown()).toEqual(['12', '1', '2026']);
      expect(days()).toEqual(['2026-12-01']);
      expect(document.activeElement).toBe(day);
    },
  );

  it('cancelled composition', async () => {
    render(dateField());
    const day = focusOn('day');
    start(day);
    edit(day, '6', append('6'));
    edit(day, '', (target) => {
      (target.firstChild as Text).data = '';
    });
    end(day, '');
    await settle();
    expect(shown()).toEqual(['12', '4', '2026']);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(day);
  });

  it.each(['before', 'after'])('focus leaves during it: the composition ends %s the blur', async (order) => {
    render(dateField());
    const day = focusOn('day');
    start(day);
    edit(day, '6', append('6'));
    if (order === 'before') end(day, '6');
    blur(day);
    if (order === 'after') end(day, '6');
    await settle();
    expect(shown()).toEqual(['12', '4', '2026']);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(document.body);
  });

  it.each([
    ['disabled', { disabled: true }],
    ['readonly', { readOnly: true }],
  ])('%s during it', async (_, lock) => {
    const { rerender } = render(dateField());
    const day = focusOn('day');
    start(day);
    edit(day, '6', append('6'));
    rerender(dateField(lock));
    end(day, '6');
    await settle();
    expect(shown()).toEqual(['12', '4', '2026']);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('a value from the parent during it', async () => {
    const { rerender } = render(dateField({ value: '2026-12-04' }));
    const day = focusOn('day');
    start(day);
    edit(day, '1', append('1'));
    rerender(dateField({ value: '2027-03-25' }));
    edit(day, '16', append('6'));
    end(day, '16');
    expect(shown()).toEqual(['3', '25', '2027']);
    await settle();
    // The parent keeps its value, so the field shows it again.
    expect(days()).toEqual(['2027-03-16']);
    expect(shown()).toEqual(['3', '25', '2027']);
    rerender(dateField({ value: '2027-03-16' }));
    expect(shown()).toEqual(['3', '16', '2027']);
  });

  it('the browser replaced the text node and the next render still shows the right text once', async () => {
    const { rerender } = render(dateField({ value: '2026-12-04' }));
    const day = focusOn('day');
    const node = day.firstChild;
    compose(day, '6', replace('6'));
    expect([...day.childNodes]).toEqual([node]);
    // The parent refuses the 6: React sees no change of the text and writes nothing.
    await settle();
    expect(shown()).toEqual(['12', '4', '2026']);
    rerender(dateField({ value: '2026-12-07' }));
    expect(shown()).toEqual(['12', '7', '2026']);
    expect([...day.childNodes]).toEqual([node]);
  });

  it('a render between the write of the browser and the end still shows the right text once', async () => {
    const { rerender } = render(dateField({ value: '2026-12-04' }));
    const day = focusOn('day');
    start(day);
    edit(day, '6', replace('6'));
    rerender(dateField({ value: '2026-12-25' }));
    end(day, '');
    await settle();
    expect(shown()).toEqual(['12', '25', '2026']);
    rerender(dateField({ value: '2026-12-07' }));
    expect(shown()).toEqual(['12', '7', '2026']);
  });

  it('two values from the parent with a new text node of the browser between them', async () => {
    const { rerender } = render(dateField({ value: '2026-12-04' }));
    const day = focusOn('day');
    start(day);
    edit(day, '6', append('6'));
    rerender(dateField({ value: '2026-12-25' }));
    edit(day, '61', (target) => {
      target.replaceChildren('61');
    });
    rerender(dateField({ value: '2026-12-07' }));
    end(day, '');
    await settle();
    expect(shown()).toEqual(['12', '7', '2026']);
  });

  it('a custom child of the segment', async () => {
    const custom = (value: string): ReactElement =>
      dateField({
        value,
        children: (segment) => (
          // The type names no children, but the segment passes them on.
          <DateField.Segment
            segment={segment}
            {...(segment.type === 'day' && { children: <b>{`day ${segment.text}`}</b> })}
          />
        ),
      });
    const { rerender } = render(custom('2026-12-04'));
    const day = focusOn('day');
    const bold = day.firstChild;
    compose(day, '6', replace('6'));
    expect(day.innerHTML).toBe('<b>day 4</b>');
    await settle();
    expect(days()).toEqual(['2026-12-06']);
    rerender(custom('2026-12-06'));
    expect(day.innerHTML).toBe('<b>day 6</b>');
    expect([...day.childNodes]).toEqual([bold]);
  });

  it('typing normally after it', async () => {
    const user = userEvent.setup();
    render(dateField());
    await user.click(part('day'));
    compose(part('day'), '1');
    await settle();
    await user.keyboard('5');
    expect(shown()).toEqual(['12', '15', '2026']);
    expect(document.activeElement).toBe(part('year'));
    await user.keyboard('{ArrowLeft}{ArrowUp}');
    expect(days()).toEqual(['2026-12-01', '2026-12-15', '2026-12-16']);
  });

  it('Backspace during it changes only the composed text', async () => {
    render(dateField());
    const day = focusOn('day');
    start(day);
    edit(day, '12', append('12'));
    send(day, new KeyboardEvent('keydown', { key: 'Backspace', isComposing: true, bubbles: true }));
    edit(
      day,
      null,
      (target) => {
        (target.firstChild as Text).data = '41';
      },
      { inputType: 'deleteContentBackward' },
    );
    end(day, '1');
    await settle();
    expect(shown()).toEqual(['12', '1', '2026']);
    expect(days()).toEqual(['2026-12-01']);
  });

  it('a key during it does not act', async () => {
    render(dateField());
    const day = focusOn('day');
    start(day);
    edit(day, '6', append('6'));
    for (const key of ['Backspace', 'ArrowUp', 'ArrowRight', 'Enter']) {
      const press = new KeyboardEvent('keydown', { key, isComposing: true, bubbles: true, cancelable: true });
      expect(send(day, press)).toBe(true);
    }
    end(day, '');
    await settle();
    expect(shown()).toEqual(['12', '4', '2026']);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(day);
  });

  it('a delete without a key empties the segment', () => {
    render(dateField());
    const day = focusOn('day');
    expect(input(day, 'beforeinput', 'deleteContentBackward', null, false)).toBe(false);
    expect(shown()).toEqual(['12', 'dd', '2026']);
  });

  it.each([
    ['before compositionend', false],
    ['right after compositionend', true],
  ])('the segment is removed during it, %s', async (_, isEnded) => {
    const { unmount } = render(dateField());
    const day = focusOn('day');
    start(day);
    edit(day, '6', append('6'));
    if (isEnded) end(day, '6');
    unmount();
    if (!isEnded) end(day, '6');
    await settle();
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe('composed text in the other fields', () => {
  it.each(['PM', 'ｐ'])('day period: %s', async (text) => {
    render(timeField());
    compose(focusOn('dayPeriod'), text);
    expect(part('dayPeriod').textContent).toBe('AM');
    await settle();
    expect(shown()).toEqual(['9', '30', 'PM']);
    expect(hours()).toEqual([21]);
  });

  it('day period while the composition stays open', async () => {
    render(timeField());
    const period = focusOn('dayPeriod');
    start(period);
    edit(period, 'p', append('p'));
    await settle();
    expect(shown()).toEqual(['9', '30', 'PM']);
    expect(hours()).toEqual([21]);
    edit(period, 'pm', append('m'));
    await settle();
    expect(shown()).toEqual(['9', '30', 'PM']);
    blur(period);
    end(period, 'pm');
    await settle();
    expect(shown()).toEqual(['9', '30', 'PM']);
    expect(hours()).toEqual([21]);
  });

  it('a Time field that loses the segment during it', async () => {
    const { rerender } = render(timeField({ granularity: 'second' }));
    const second = focusOn('second');
    start(second);
    edit(second, '5', append('5'));
    rerender(timeField({ granularity: 'minute' }));
    end(second, '5');
    await settle();
    expect(shown()).toEqual(['9', '30', 'AM']);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it.each([
    ['Time field', 'hour', '9', 'minute', timeField()],
    ['Date picker', 'day', '4', 'year', <DatePicker.Root {...names} defaultValue="2026-12-04" />],
    ['Date range picker', 'day', '4', 'year', <DateRangePicker.Root {...rangeProps} />],
    ['Time picker', 'hour', '9', 'minute', <TimePicker.Root {...names} defaultValue="2026-12-04T09:30" />],
  ])('compose one digit: %s', async (_, unit, before, next, ui) => {
    render(strict(ui));
    const element = focusOn(unit);
    compose(element, '6');
    expect(element.textContent).toBe(before);
    expect(onValueChange).not.toHaveBeenCalled();
    await settle();
    expect(element.textContent).toBe('6');
    expect(onValueChange).toHaveBeenCalledOnce();
    expect(document.activeElement).toBe(part(next));
  });

  it.each([
    ['date-picker', { isComposing: true }, <DatePicker.Root {...names} />],
    ['time-picker', { isComposing: true }, <TimePicker.Root {...names} />],
    ['date-picker', { keyCode: 229 }, <DatePicker.Root {...names} />],
    ['time-picker', { keyCode: 229 }, <TimePicker.Root {...names} />],
  ])('a key of the input method does not open the popup: %s %o', (_, facts, ui) => {
    const onOpenChange = vi.fn();
    const Block = ui.type as (props: object) => ReactElement;
    render(strict(<Block {...ui.props} open={false} onOpenChange={onOpenChange} />));
    const first = must(screen.getAllByRole('spinbutton')[0]);
    act(() => {
      first.focus();
    });
    const key = { key: 'ArrowDown', altKey: true };
    fireEvent.keyDown(first, { ...key, ...facts });
    expect(onOpenChange).not.toHaveBeenCalled();
    fireEvent.keyDown(first, key);
    expect(onOpenChange).toHaveBeenCalledOnce();
  });
});
