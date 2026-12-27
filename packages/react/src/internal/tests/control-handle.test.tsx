// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, type ReactElement, type RefObject } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChipList, type ChipListElement } from '../../chip-list';
import { DateField, type DateFieldElement } from '../../date-field';
import { Input, type InputElement } from '../../input';
import { NumberField, type NumberFieldElement } from '../../number-field';
import { Slider, type SliderElement } from '../../slider';
import { Textarea, type TextareaElement } from '../../textarea';
import { TimeField, type TimeFieldElement } from '../../time-field';
import { TimePicker, type TimePickerElement } from '../../time-picker';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

type ResetRef = RefObject<{ reset: () => void } | null>;

/** One row per control whose `reset()` clears `submitted`; a new control is one appended row. */
const submittedControls: [string, (ref: ResetRef) => ReactElement][] = [
  ['Input', (ref) => <Input ref={ref as RefObject<InputElement | null>} aria-label="Name" />],
  ['Textarea', (ref) => <Textarea ref={ref as RefObject<TextareaElement | null>} aria-label="Name" />],
  ['ChipList', (ref) => <ChipList ref={ref as RefObject<ChipListElement | null>} aria-label="Name" />],
  ['DateField', (ref) => <DateField.Root ref={ref as RefObject<DateFieldElement | null>} aria-label="Name" />],
  ['TimeField', (ref) => <TimeField.Root ref={ref as RefObject<TimeFieldElement | null>} aria-label="Name" />],
  ['TimePicker', (ref) => <TimePicker.Root ref={ref as RefObject<TimePickerElement | null>} aria-label="Name" />],
  [
    'NumberField',
    (ref) => (
      <NumberField.Root ref={ref as RefObject<NumberFieldElement | null>}>
        <NumberField.Input aria-label="Name" />
      </NumberField.Root>
    ),
  ],
  [
    'Slider',
    (ref) => (
      <Slider.Root ref={ref as RefObject<SliderElement | null>} aria-label="Name">
        <Slider.Track>
          <Slider.Thumb />
        </Slider.Track>
      </Slider.Root>
    ),
  ],
];

/** One row per control whose `focus()` moves the focus inside its root. */
const focusedInside = submittedControls.filter(([name]) => !['Input', 'Textarea'].includes(name));

describe('focus(options) through the ref', () => {
  it.each(focusedInside)('%s: passes the options on to the element that takes the focus', (_name, renderControl) => {
    const ref = createRef<HTMLElement & { reset: () => void }>();
    render(renderControl(ref));
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    act(() => {
      ref.current?.focus({ preventScroll: true });
    });
    expect(document.activeElement).not.toBe(document.body);
    expect(focus.mock.calls).toEqual([[{ preventScroll: true }]]);
  });
});

describe('focus() and reset() through the ref', () => {
  it.each(['Input', 'Textarea'] as const)(
    '%s: the ref is the element, focus() focuses it, reset() keeps the text and tells nobody',
    async (name) => {
      const user = userEvent.setup();
      const input = createRef<InputElement>();
      const area = createRef<TextareaElement>();
      const onValueChange = vi.fn();
      render(
        name === 'Input' ? (
          <Input ref={input} aria-label="Name" defaultValue="Ana" onValueChange={onValueChange} />
        ) : (
          <Textarea ref={area} aria-label="Name" defaultValue="Ana" onValueChange={onValueChange} />
        ),
      );
      const handle = name === 'Input' ? input.current : area.current;
      const element = screen.getByRole<HTMLInputElement>('textbox');
      expect(handle).toBe(element);
      handle?.focus();
      expect(document.activeElement).toBe(element);
      await user.type(element, ' Lee');
      onValueChange.mockClear();
      act(() => {
        handle?.reset();
      });
      expect(element.value).toBe('Ana Lee');
      expect(onValueChange).not.toHaveBeenCalled();
    },
  );

  it('clears touched and dirty on reset', async () => {
    const user = userEvent.setup();
    const ref = createRef<InputElement>();
    render(<Input ref={ref} aria-label="Name" />);
    await user.type(screen.getByRole('textbox'), 'x');
    await user.tab();
    expect(document.querySelector('[data-touched]')).not.toBeNull();
    expect(document.querySelector('[data-dirty]')).not.toBeNull();
    act(() => {
      ref.current?.reset();
    });
    expect(document.querySelector('[data-touched]')).toBeNull();
    expect(document.querySelector('[data-dirty]')).toBeNull();
  });

  it.each(submittedControls)('%s: reset() clears submitted', (_name, renderControl) => {
    const ref = createRef<{ reset: () => void }>();
    const { container } = render(<form>{renderControl(ref)}</form>);
    const form = container.querySelector('form');
    form?.addEventListener('submit', (event) => {
      event.preventDefault();
    });
    act(() => {
      form?.requestSubmit();
    });
    expect(container.querySelector('[data-submitted]')).not.toBeNull();
    act(() => {
      ref.current?.reset();
    });
    expect(container.querySelector('[data-submitted]')).toBeNull();
  });

  it.each([
    [
      'DateField',
      'month',
      (ref: RefObject<DateFieldElement | null>, onValueChange: () => void) => (
        <DateField.Root
          ref={ref}
          aria-label="Day"
          locale="en-US"
          defaultValue="2026-06-15"
          onValueChange={onValueChange}
        />
      ),
    ],
    [
      'TimeField',
      'hour',
      (ref: RefObject<TimeFieldElement | null>, onValueChange: () => void) => (
        <TimeField.Root
          ref={ref}
          aria-label="Start"
          locale="en-US"
          defaultValue="2026-06-15T09:30"
          onValueChange={onValueChange}
        />
      ),
    ],
    [
      'TimePicker',
      'hour',
      (ref: RefObject<TimePickerElement | null>, onValueChange: () => void) => (
        <TimePicker.Root
          ref={ref}
          aria-label="Start"
          locale="en-US"
          defaultValue="2026-06-15T09:30"
          onValueChange={onValueChange}
        />
      ),
    ],
  ] as const)(
    '%s: focus() focuses the first segment and reset() keeps the value and tells nobody',
    async (_name, first, renderField) => {
      const user = userEvent.setup();
      const ref = createRef<{ focus: () => void; reset: () => void }>();
      const onValueChange = vi.fn();
      render(renderField(ref as never, onValueChange));
      act(() => {
        ref.current?.focus();
      });
      expect(document.activeElement).toBe(document.querySelector(`[data-type="${first}"]`));
      await user.keyboard('{ArrowUp}');
      const text = document.activeElement?.textContent;
      expect(onValueChange).toHaveBeenCalledTimes(1);
      onValueChange.mockClear();
      act(() => {
        ref.current?.reset();
      });
      expect(document.querySelector(`[data-type="${first}"]`)?.textContent).toBe(text);
      expect(onValueChange).not.toHaveBeenCalled();
    },
  );

  it('ChipList: focus() focuses the text box and reset() keeps values and text', async () => {
    const user = userEvent.setup();
    const ref = createRef<ChipListElement>();
    const onValueChange = vi.fn();
    render(<ChipList ref={ref} aria-label="Tags" defaultValue={['A']} onValueChange={onValueChange} />);
    ref.current?.focus();
    expect(document.activeElement).toBe(screen.getByRole('textbox'));
    await user.type(screen.getByRole('textbox'), 'B{Enter}C');
    onValueChange.mockClear();
    act(() => {
      ref.current?.reset();
    });
    expect(document.querySelectorAll('.cck-chip')).toHaveLength(2);
    expect(screen.getByRole<HTMLInputElement>('textbox').value).toBe('C');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('NumberField: focus() focuses the input and reset() keeps the number and the text', async () => {
    const user = userEvent.setup();
    const ref = createRef<NumberFieldElement>();
    const onValueChange = vi.fn();
    render(
      <NumberField.Root ref={ref} defaultValue={2} onValueChange={onValueChange}>
        <NumberField.Input aria-label="Quantity" />
      </NumberField.Root>,
    );
    ref.current?.focus();
    expect(document.activeElement).toBe(screen.getByRole('spinbutton'));
    await user.type(screen.getByRole('spinbutton'), '5');
    onValueChange.mockClear();
    act(() => {
      ref.current?.reset();
    });
    expect(screen.getByRole<HTMLInputElement>('spinbutton').value).toBe('25');
    expect(document.querySelector('[data-dirty]')).toBeNull();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('Slider: focus() focuses the first thumb and reset() keeps the value and tells nobody', async () => {
    const user = userEvent.setup();
    const ref = createRef<SliderElement>();
    const onValueChange = vi.fn();
    render(
      <Slider.Root ref={ref} aria-label="Volume" defaultValue={40} onValueChange={onValueChange}>
        <Slider.Track>
          <Slider.Thumb />
        </Slider.Track>
      </Slider.Root>,
    );
    ref.current?.focus();
    const input = screen.getByRole<HTMLInputElement>('slider');
    expect(document.activeElement).toBe(input);
    await user.keyboard('{ArrowRight}');
    onValueChange.mockClear();
    act(() => {
      ref.current?.reset();
    });
    expect(input.value).toBe('41');
    expect(onValueChange).not.toHaveBeenCalled();
  });
});
