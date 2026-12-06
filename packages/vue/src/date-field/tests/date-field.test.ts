// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { h, nextTick, ref, type VNode } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mountView } from '../../internal/tests/mount-helpers';
import { DateFieldInput, DateFieldRoot } from '../index';
import { day, group, must, segment, segments, shown, spinbuttons, texts, ymd } from './fixtures';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** A field plus a button outside it, so a test can move focus out. */
const withButton =
  (field: VNode): (() => VNode[]) =>
  () => [field, h('button', { type: 'button' }, 'out')];

describe('DateField segments', () => {
  it('follows the locale: en-US month/day/year, de-DE day.month.year', async () => {
    const locale = ref('en-US');
    mountView(() => day({ locale: locale.value }));
    expect(texts()).toEqual(['mm', '/', 'dd', '/', 'yyyy']);
    expect(spinbuttons().map((element) => element.dataset.type)).toEqual(['month', 'day', 'year']);
    locale.value = 'de-DE';
    await nextTick();
    expect(spinbuttons().map((element) => element.dataset.type)).toEqual(['day', 'month', 'year']);
    expect(must(group().children[1]).textContent).toBe('.');
  });

  it('shows the Persian calendar and digits for fa-IR', () => {
    mountView(() => day({ locale: 'fa-IR', defaultValue: '2026-12-05' }));
    expect(shown().join('')).toMatch(/^[\u06F0-\u06F9]+$/);
    expect(shown()[0]).toBe('۱۴۰۵');
  });

  it('gives every segment a unique id and the literals a counter', () => {
    mountView(() => day({ id: 'd' }));
    expect(segments().map((child) => child.id)).toEqual(['d-month', 'd-literal-1', 'd-day', 'd-literal-2', 'd-year']);
    expect(group().id).toBe('d');
  });

  it('sets the roles, the placeholders and the hidden literals', () => {
    mountView(() => day());
    const month = segment('month');
    expect(month.getAttribute('data-placeholder')).toBe('');
    expect(month.getAttribute('contenteditable')).toBe('true');
    expect(month.getAttribute('inputmode')).toBe('numeric');
    expect(month.getAttribute('spellcheck')).toBe('false');
    expect(month.getAttribute('tabindex')).toBe('0');
    expect(month.getAttribute('aria-valuemin')).toBe('1');
    expect(month.getAttribute('aria-valuemax')).toBe('12');
    expect(month.getAttribute('aria-valuenow')).toBeNull();
    expect(month.getAttribute('aria-valuetext')).toBe('Empty');
    const literal = must(group().children[1]);
    expect(literal.getAttribute('aria-hidden')).toBe('true');
    expect(literal.getAttribute('role')).toBeNull();
    expect(literal.getAttribute('data-type')).toBe('literal');
  });

  it('names a segment by its unit and the name of the field', () => {
    mountView(() => day());
    expect(screen.getByRole('group', { name: 'Day' })).toBe(group());
    expect(segment('month').getAttribute('aria-label')).toBe('month, Day');
  });

  it('shows the value and the month name in the value text', () => {
    mountView(() => day({ defaultValue: new Date(2026, 11, 5) }));
    expect(shown()).toEqual(['12', '5', '2026']);
    expect(segment('month').getAttribute('aria-valuetext')).toBe('12, December');
    expect(segment('year').getAttribute('aria-valuenow')).toBe('2026');
    expect(segment('month').hasAttribute('data-placeholder')).toBe(false);
  });

  it('uses the labels for names and placeholders', () => {
    mountView(() => day({ labels: { month: 'Mois', monthPlaceholder: 'MM', empty: 'Vide' } }));
    const month = screen.getByRole('spinbutton', { name: /^Mois/ });
    expect(month.textContent).toBe('MM');
    expect(month.getAttribute('aria-valuetext')).toBe('Vide');
  });
});

describe('DateField typing', () => {
  it('types a whole date and emits at each digit once the field is complete', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    mountView(() => day({ 'onUpdate:modelValue': onUpdate }));
    await user.click(segment('month'));
    await user.keyboard('12052026');
    expect(shown()).toEqual(['12', '5', '2026']);
    expect(onUpdate).toHaveBeenCalledTimes(4);
    const value = onUpdate.mock.calls.at(-1)?.[0] as Date;
    expect(ymd(value)).toBe('2026-12-05');
    expect(value.getHours()).toBe(0);
  });

  it('moves focus to the next segment when no further digit fits', async () => {
    const user = userEvent.setup();
    mountView(() => day());
    await user.click(segment('month'));
    await user.keyboard('2');
    expect(document.activeElement).toBe(segment('day'));
    await user.keyboard('3');
    expect(document.activeElement).toBe(segment('year'));
    expect(shown()).toEqual(['2', '3', 'yyyy']);
  });

  it('keeps a typed leading zero until the next digit', async () => {
    const user = userEvent.setup();
    mountView(() => day());
    await user.click(segment('month'));
    await user.keyboard('0');
    expect(shown()[0]).toBe('0');
    await user.keyboard('4');
    expect(shown()[0]).toBe('4');
    expect(document.activeElement).toBe(segment('day'));
  });

  it('keeps a year below 100 as that year', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    mountView(() => day({ defaultValue: new Date(2026, 11, 5), 'onUpdate:modelValue': onUpdate }));
    await user.click(segment('year'));
    await user.keyboard('20');
    expect((onUpdate.mock.calls.at(-1)?.[0] as Date).getFullYear()).toBe(20);
  });

  it('clips the day to the length of the month in the same change', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    mountView(() => day({ defaultValue: new Date(2026, 0, 31), 'onUpdate:modelValue': onUpdate }));
    await user.click(segment('month'));
    await user.keyboard('2');
    expect(ymd(onUpdate.mock.calls.at(-1)?.[0] as Date)).toBe('2026-02-28');
    expect(shown()).toEqual(['2', '28', '2026']);
  });

  it('accepts the digits of the locale', async () => {
    const user = userEvent.setup();
    mountView(() => day({ locale: 'fa-IR' }));
    await user.click(must(spinbuttons()[0]));
    await user.keyboard('۱۴۰۵');
    expect(shown()[0]).toBe('۱۴۰۵');
  });

  it('ignores letters and cancels the native edit', async () => {
    const user = userEvent.setup();
    mountView(() => day());
    await user.click(segment('month'));
    await user.keyboard('x');
    expect(shown()[0]).toBe('mm');
  });
});

describe('DateField keys', () => {
  it('steps with the arrows, wraps inside the unit and seeds an empty unit with today', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 5, 15) });
    const user = userEvent.setup({ advanceTimers: () => undefined });
    mountView(() => day());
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
  });

  it('takes the larger step of Page Up and Page Down', async () => {
    const user = userEvent.setup();
    mountView(() => day({ defaultValue: new Date(2026, 5, 10) }));
    await user.click(segment('day'));
    await user.keyboard('{PageUp}');
    expect(shown()[1]).toBe('17');
    await user.keyboard('{PageDown}{PageDown}');
    expect(shown()[1]).toBe('3');
  });

  it('moves between segments with Left and Right and stays at the ends', async () => {
    const user = userEvent.setup();
    mountView(() => day());
    await user.click(segment('month'));
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(segment('month'));
    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');
    expect(document.activeElement).toBe(segment('year'));
  });

  it('removes the last digit with Backspace and moves back from an empty segment', async () => {
    const user = userEvent.setup();
    mountView(() => day({ defaultValue: new Date(2026, 11, 5) }));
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
    mountView(() => day());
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
    mountView(() => day());
    await user.click(segment('month'));
    await user.tab();
    expect(document.activeElement).toBe(segment('day'));
  });
});

describe('DateField value', () => {
  it('keeps the time of the value', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    mountView(() => day({ defaultValue: new Date(2026, 11, 5, 14, 35, 20), 'onUpdate:modelValue': onUpdate }));
    await user.click(segment('day'));
    await user.keyboard('7');
    const value = onUpdate.mock.calls.at(-1)?.[0] as Date;
    expect([value.getDate(), value.getHours(), value.getMinutes(), value.getSeconds()]).toEqual([7, 14, 35, 20]);
  });

  it('emits a new object, never the one passed in', async () => {
    const user = userEvent.setup();
    const given = new Date(2026, 11, 5);
    const onUpdate = vi.fn();
    mountView(() => day({ modelValue: given, 'onUpdate:modelValue': onUpdate }));
    await user.click(segment('day'));
    await user.keyboard('{ArrowUp}');
    expect(onUpdate.mock.calls[0]?.[0]).not.toBe(given);
    expect(given.getDate()).toBe(5);
  });

  it('reads an ISO text for modelValue and defaultValue', async () => {
    const value = ref<string>('2027-01-02');
    mountView(() => [day({ defaultValue: '2026-12-05' }), day({ modelValue: value.value, 'aria-label': 'Other' })]);
    expect(shown()).toEqual(['12', '5', '2026', '1', '2', '2027']);
    value.value = '2030-03-04';
    await nextTick();
    expect(shown().slice(3)).toEqual(['3', '4', '2030']);
  });

  it('stays at the old value when a controlled parent keeps it', async () => {
    const user = userEvent.setup();
    mountView(() => day({ modelValue: new Date(2026, 11, 5), 'onUpdate:modelValue': () => undefined }));
    await user.click(segment('day'));
    await user.keyboard('{ArrowUp}');
    expect(shown()).toEqual(['12', '5', '2026']);
  });

  it('follows a parent that accepts the change (v-model)', async () => {
    const user = userEvent.setup();
    const value = ref<Date | null>(new Date(2026, 11, 5));
    mountView(() =>
      day({
        modelValue: value.value,
        'onUpdate:modelValue': (next: Date | null) => {
          value.value = next;
        },
      }),
    );
    await user.click(segment('day'));
    await user.keyboard('{ArrowUp}');
    expect(shown()).toEqual(['12', '6', '2026']);
    expect(ymd(value.value)).toBe('2026-12-06');
  });

  it('emits nothing for a value written from outside, and shows it', async () => {
    const onUpdate = vi.fn();
    const value = ref<Date | null>(new Date(2026, 11, 5));
    mountView(() => day({ modelValue: value.value, 'onUpdate:modelValue': onUpdate }));
    value.value = null;
    await nextTick();
    expect(shown()).toEqual(['mm', 'dd', 'yyyy']);
    value.value = new Date(2020, 0, 1);
    await nextTick();
    expect(shown()).toEqual(['1', '1', '2020']);
    expect(onUpdate).not.toHaveBeenCalled();
  });
});

describe('DateField half-filled field', () => {
  it('keeps the value null while some units are filled, then emits when the last is', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    mountView(() => day({ 'onUpdate:modelValue': onUpdate }));
    await user.click(segment('month'));
    await user.keyboard('12');
    expect(onUpdate).not.toHaveBeenCalled();
    expect(group().hasAttribute('data-filled')).toBe(false);
    await user.keyboard('05');
    expect(onUpdate).not.toHaveBeenCalled();
    await user.keyboard('2');
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(group().hasAttribute('data-filled')).toBe(true);
  });

  it('keeps the typed segments when focus leaves a half-filled empty field', async () => {
    const user = userEvent.setup();
    mountView(withButton(day()));
    await user.click(segment('month'));
    await user.keyboard('12');
    await user.click(screen.getByRole('button'));
    expect(shown()).toEqual(['12', 'dd', 'yyyy']);
  });

  it('keeps the value while a segment is emptied and shows it again on leaving', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    mountView(withButton(day({ defaultValue: new Date(2026, 11, 5), 'onUpdate:modelValue': onUpdate })));
    await user.click(segment('day'));
    await user.keyboard('{Backspace}');
    expect(shown()).toEqual(['12', 'dd', '2026']);
    expect(onUpdate).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button'));
    expect(shown()).toEqual(['12', '5', '2026']);
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it('emits a new value when the emptied unit gets a value, and null when all are emptied', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    mountView(() => day({ defaultValue: new Date(2026, 11, 5), 'onUpdate:modelValue': onUpdate }));
    await user.click(segment('day'));
    await user.keyboard('{Backspace}9');
    expect(ymd(onUpdate.mock.calls.at(-1)?.[0] as Date)).toBe('2026-12-09');
    onUpdate.mockClear();
    for (const name of ['year', 'day', 'month']) {
      await user.click(segment(name));
      await user.keyboard('{Backspace}{Backspace}{Backspace}{Backspace}');
    }
    expect(onUpdate.mock.calls.at(-1)?.[0]).toBeNull();
    expect(group().hasAttribute('data-filled')).toBe(false);
  });
});

describe('DateField facts', () => {
  it('renders the facts on the root', () => {
    mountView(() =>
      day({
        disabled: true,
        readonly: true,
        required: true,
        invalid: true,
        pending: true,
        touched: true,
        dirty: true,
        submitted: true,
        defaultValue: '2026-12-05',
      }),
    );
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
      expect(group().hasAttribute(`data-${fact}`), fact).toBe(true);
    }
    expect(group().hasAttribute('data-focused')).toBe(false);
  });

  it('sets data-focused while focus is inside, and touched when it leaves the field only', async () => {
    const user = userEvent.setup();
    mountView(withButton(day()));
    await user.click(segment('month'));
    expect(group().hasAttribute('data-focused')).toBe(true);
    await user.keyboard('{ArrowRight}');
    expect(group().hasAttribute('data-touched')).toBe(false);
    await user.click(screen.getByRole('button'));
    expect(group().hasAttribute('data-focused')).toBe(false);
    expect(group().hasAttribute('data-touched')).toBe(true);
  });

  it('emits focus and blur only when focus enters or leaves the field', async () => {
    const user = userEvent.setup();
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    mountView(withButton(day({ onFocus, onBlur })));
    await user.click(segment('month'));
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onBlur).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button'));
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it('shows the invalid look only after touch, and counts a value outside min as invalid', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    mountView(
      withButton(day({ defaultValue: new Date(2026, 11, 5), min: '2026-12-10', 'onUpdate:modelValue': onUpdate })),
    );
    expect(group().hasAttribute('data-invalid')).toBe(false);
    await user.click(segment('day'));
    await user.keyboard('{ArrowUp}');
    expect(onUpdate).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button'));
    expect(group().hasAttribute('data-invalid')).toBe(true);
    expect(segment('day').getAttribute('aria-invalid')).toBe('true');
  });
});

describe('DateField disabled and read-only', () => {
  it('makes no segment focusable when disabled', () => {
    mountView(() => day({ disabled: true, defaultValue: '2026-12-05' }));
    for (const element of spinbuttons()) {
      expect(element.hasAttribute('tabindex')).toBe(false);
      expect(element.getAttribute('aria-disabled')).toBe('true');
      expect(element.getAttribute('contenteditable')).toBeNull();
    }
    expect(group().getAttribute('aria-disabled')).toBe('true');
  });

  it('keeps read-only segments focusable but not editable', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    mountView(() => day({ readonly: true, defaultValue: '2026-12-05', 'onUpdate:modelValue': onUpdate }));
    await user.click(segment('day'));
    expect(document.activeElement).toBe(segment('day'));
    await user.keyboard('{ArrowUp}9');
    expect(shown()).toEqual(['12', '5', '2026']);
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(segment('year'));
    expect(onUpdate).not.toHaveBeenCalled();
    expect(segment('day').getAttribute('aria-readonly')).toBe('true');
  });
});

describe('DateField parts', () => {
  it('renders the default slot with the inputs, and `as` on the root and a segment', () => {
    mountView(() =>
      h(
        DateFieldRoot,
        { 'aria-label': 'Day', locale: 'en-US', as: 'section', defaultValue: '2026-12-05', 'data-testid': 'root' },
        {
          default: ({ segments: items }: { segments: { part: 'year'; value: string; id: string }[] }) =>
            items.map((item) =>
              h(
                DateFieldInput,
                { key: item.id, part: item.part, segmentId: item.id, class: 'mine', 'data-extra': item.part },
                () => item.value,
              ),
            ),
        },
      ),
    );
    const root = screen.getByTestId('root');
    expect(root.tagName).toBe('SECTION');
    expect(root.getAttribute('role')).toBe('group');
    expect(root.querySelectorAll('.mine.cck-date-field__segment')).toHaveLength(5);
    expect(root.querySelector('[data-extra="year"]')?.textContent).toBe('2026');
    expect([...root.children].map((child) => child.id)).toContain(`${root.id}-literal-2`);
  });

  it('renders nothing for an input of a unit the field does not show', () => {
    mountView(() =>
      h(DateFieldRoot, { 'aria-label': 'Day' }, () => [
        h(DateFieldInput, { part: 'hour' }),
        h(DateFieldInput, { part: 'year' }),
      ]),
    );
    expect(segments()).toHaveLength(1);
  });

  it('throws a named error for an input outside a root', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(() => mountView(() => h(DateFieldInput, { part: 'year' }))).toThrow(
      'DateFieldInput must be used inside its field root.',
    );
  });

  it('exposes focus(), reset() and the root element', async () => {
    const field = ref<{ focus: () => void; reset: () => void; element: Element | null } | null>(null);
    mountView(() => day({ ref: field }));
    await nextTick();
    expect(field.value?.element).toBe(group());
    field.value?.focus();
    expect(document.activeElement).toBe(segment('month'));
    expect(typeof field.value?.reset).toBe('function');
  });
});
