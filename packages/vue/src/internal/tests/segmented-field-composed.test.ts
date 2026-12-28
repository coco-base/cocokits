// @vitest-environment jsdom
import { userEvent } from '@testing-library/user-event';
import { cleanup } from '@testing-library/vue';
import { h, nextTick, shallowRef, type Component, type VNode } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FieldSegment } from '@cocokits/machines/date-field';
import { DateFieldInput, DateFieldRoot } from '../../date-field';
import type { DateRange } from '../../date-picker';
import { after, before, commit, compose, composition, textNode, writeBehind } from './composition-events';
import { dateTimeControls, type DateTimeControl } from './date-time-controls';
import { mountView, pick } from './mount-helpers';
import { stubOverlayBrowser } from './stub-overlay-browser';

type Value = Date | DateRange | null;
type Slot = (scope: { readonly segments: readonly FieldSegment[] }) => VNode[];

/** A mounted control, and what an input method does to one of its segments. */
interface Host {
  /** The day and the time of each change that the control reported. */
  readonly reports: (string | null)[];
  readonly element: HTMLElement;
  /** The text nodes that the framework made for the segment. */
  readonly nodes: readonly ChildNode[];
  readonly text: () => string | null;
  /** The unit that has the focus. */
  readonly focused: () => string | undefined;
  readonly set: (props: Record<string, unknown>) => Promise<void>;
}

const at = (day: number, hours = 9): Date => new Date(2026, 11, day, hours, 30);
/** The day and the time of a value; of a range the start. */
const stamp = (value: Value): string | null => {
  const date = value instanceof Date ? value : (value?.start ?? null);
  return date === null ? null : `${String(date.getDate())} ${String(date.getHours())}:${String(date.getMinutes())}`;
};

/** Mounts a control that holds 4 December 2026, 9:30, and focuses one of its segments. */
async function mount(
  component: Component,
  unit = 'day',
  slot?: Slot,
  first: Value = at(4),
  start: Record<string, unknown> = {},
): Promise<Host> {
  const reports: (string | null)[] = [];
  const value = shallowRef(first);
  const props = shallowRef(start);
  const { container } = mountView(() => [
    props.value.gone === true
      ? h('i')
      : h(
          component,
          {
            'aria-label': 'Visit',
            locale: 'en-US',
            modelValue: value.value,
            'onUpdate:modelValue': (next: Value) => {
              reports.push(stamp(next));
              value.value = next;
            },
            ...props.value,
          },
          slot as (() => VNode[]) | undefined,
        ),
    h('button', { type: 'button' }, 'Outside'),
  ]);
  await nextTick();
  const element = pick(container, `[role="spinbutton"][data-type="${unit}"]`);
  element.focus();
  await nextTick();
  return {
    reports,
    element,
    nodes: [...element.childNodes],
    text: () => element.textContent,
    focused: () => (document.activeElement as HTMLElement).dataset.type,
    set: async ({ modelValue, ...next }) => {
      if (modelValue !== undefined) value.value = modelValue as Date;
      props.value = next;
      await nextTick();
      await nextTick();
    },
  };
}

/** Lets the timer of the composed text and the renders after it run. */
async function settle(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 5));
  await nextTick();
}

const DateField = DateFieldRoot as Component;
const controlOf = (name: string): DateTimeControl => {
  const control = dateTimeControls.find((entry) => entry.name === name);
  if (!control) throw new Error(`No control has the name ${name}.`);
  return control;
};

beforeEach(() => {
  stubOverlayBrowser();
  // The field of a picker has no name of its own, and the warning about it is not the subject here.
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('composed text in a Date field', () => {
  it('compose one digit', async () => {
    const { element, nodes, reports, text, focused } = await mount(DateField);
    compose(element, '6');
    expect(text()).toBe('46');
    commit(element, '6');
    expect(text()).toBe('4');
    expect([...element.childNodes]).toEqual(nodes);
    await settle();
    expect(reports).toEqual(['6 9:30']);
    expect(text()).toBe('6');
    expect(focused()).toBe('year');
  });

  it('"12"', async () => {
    const { element, reports, text, focused } = await mount(DateField);
    compose(element, '12');
    commit(element, '12');
    await settle();
    expect(reports.at(-1)).toBe('12 9:30');
    expect(text()).toBe('12');
    expect(focused()).toBe('year');
  });

  it('"12" and a digit for the next unit', async () => {
    const { element, reports, text, focused } = await mount(DateField, 'month');
    compose(element, '117');
    commit(element, '117');
    await settle();
    expect(reports).toEqual(['7 9:30']);
    expect(text()).toBe('11');
    expect(focused()).toBe('year');
  });

  it.each(['６', '٦'])('full-width digit, or one of another script: %s', async (digit) => {
    const { element, reports, text } = await mount(DateField);
    compose(element, digit);
    commit(element, digit);
    await settle();
    expect(reports).toEqual(['6 9:30']);
    expect(text()).toBe('6');
  });

  it('Android insertCompositionText', async () => {
    const { element, reports, text } = await mount(DateField);
    const write = writeBehind(element, '6');
    before(element, 'insertCompositionText', '6');
    write();
    after(element, 'insertCompositionText', '6');
    expect(text()).toBe('4');
    await settle();
    expect(reports).toEqual(['6 9:30']);
    expect(text()).toBe('6');
  });

  it('WebKit order', async () => {
    const { element, reports, text, focused } = await mount(DateField);
    const write = writeBehind(element, '6');
    compose(element, '6');
    before(element, 'deleteCompositionText', null, true);
    textNode(element).data = '4';
    after(element, 'deleteCompositionText', null, true);
    before(element, 'insertFromComposition', '6', true);
    write();
    after(element, 'insertFromComposition', '6', true);
    commit(element, '6');
    element.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', keyCode: 229, bubbles: true }));
    await settle();
    expect(reports).toEqual(['6 9:30']);
    expect(text()).toBe('6');
    expect(focused()).toBe('year');
  });

  it('Firefox order (input after compositionend)', async () => {
    const { element, reports, text } = await mount(DateField);
    const write = writeBehind(element, '6');
    composition(element, 'compositionstart', '');
    before(element, 'insertCompositionText', '6', true);
    write();
    commit(element, '6');
    after(element, 'insertCompositionText', '6');
    expect(text()).toBe('4');
    await settle();
    expect(reports).toEqual(['6 9:30']);
    expect(text()).toBe('6');
  });

  it.each(['insertText', 'insertFromComposition'])(
    'insertText after compositionend enters nothing twice: %s',
    async (type) => {
      const { element, reports, text } = await mount(DateField);
      compose(element, '1');
      commit(element, '1');
      expect(before(element, type, '1')).toBe(false);
      await settle();
      expect(reports).toEqual(['1 9:30']);
      expect(text()).toBe('1');
    },
  );

  it('cancelled composition', async () => {
    const { element, nodes, reports, text, focused } = await mount(DateField);
    compose(element, '6');
    commit(element, '');
    await settle();
    expect(reports).toEqual([]);
    expect(text()).toBe('4');
    expect([...element.childNodes]).toEqual(nodes);
    expect(focused()).toBe('day');
  });

  it.each(['before', 'after'])('focus leaves during it: the composition ends %s the blur', async (order) => {
    const { element, reports, text } = await mount(DateField);
    compose(element, '6');
    if (order === 'before') commit(element, '6');
    pick(document.body, 'button').focus();
    if (order === 'after') commit(element, '6');
    await settle();
    expect(reports).toEqual([]);
    expect(text()).toBe('4');
  });

  it.each(['disabled', 'readonly'])('%s during it', async (lock) => {
    const { element, reports, text, set } = await mount(DateField);
    compose(element, '6');
    await set({ [lock]: true });
    commit(element, '6');
    await settle();
    expect(reports).toEqual([]);
    expect(text()).toBe('4');
  });

  it('a value from the parent during it', async () => {
    const { element, nodes, reports, text, set } = await mount(DateField);
    compose(element, '6');
    await set({ modelValue: at(9) });
    commit(element, '6');
    expect(text()).toBe('9');
    expect([...element.childNodes]).toEqual(nodes);
    await settle();
    expect(reports).toEqual(['6 9:30']);
    expect(text()).toBe('6');
  });

  it('the browser replaced the text node and the next render still shows the right text once', async () => {
    const { element, nodes, reports, text, set } = await mount(DateField);
    compose(element, '6', () => {
      element.replaceChildren('46', document.createElement('br'));
    });
    commit(element, '6');
    expect(text()).toBe('4');
    expect([...element.childNodes]).toEqual(nodes);
    await settle();
    expect(reports).toEqual(['6 9:30']);
    expect(text()).toBe('6');
    await set({ modelValue: at(20) });
    expect(text()).toBe('20');
    expect([...element.childNodes]).toEqual(nodes);
  });

  it('typing normally after it', async () => {
    const user = userEvent.setup();
    const { element, reports, text } = await mount(DateField);
    compose(element, '1');
    commit(element, '1');
    await settle();
    await user.keyboard('2');
    await settle();
    expect(reports).toEqual(['1 9:30', '12 9:30']);
    expect(text()).toBe('12');
  });

  it('a render between the write of the browser and the end still shows the right text once', async () => {
    const { element, nodes, text, set } = await mount(DateField);
    compose(element, '6', () => {
      element.replaceChildren('46', document.createElement('br'));
    });
    await set({ modelValue: at(25) });
    commit(element, '');
    await settle();
    expect(text()).toBe('25');
    expect([...element.childNodes]).toEqual(nodes);
    await set({ modelValue: at(7) });
    expect(text()).toBe('7');
  });

  it('Backspace during it changes only the composed text', async () => {
    const { element, reports, text } = await mount(DateField);
    compose(element, '12');
    before(element, 'deleteContentBackward', null, true);
    textNode(element).data = '41';
    after(element, 'deleteContentBackward', null, true);
    commit(element, '1');
    await settle();
    expect(reports).toEqual(['1 9:30']);
    expect(text()).toBe('1');
  });

  it('a key during it does not act', async () => {
    const { element, reports, text, focused } = await mount(DateField);
    compose(element, '6');
    for (const key of ['Backspace', 'ArrowUp', 'ArrowRight', 'Enter']) {
      const press = new KeyboardEvent('keydown', { key, isComposing: true, bubbles: true, cancelable: true });
      expect(element.dispatchEvent(press)).toBe(true);
    }
    commit(element, '');
    await settle();
    expect(reports).toEqual([]);
    expect(text()).toBe('4');
    expect(focused()).toBe('day');
  });

  it('a delete without a key empties the segment', async () => {
    const { element, text } = await mount(DateField);
    expect(before(element, 'deleteContentBackward', null)).toBe(false);
    await settle();
    expect(text()).toBe('dd');
  });

  it.each([
    ['before compositionend', false],
    ['right after compositionend', true],
  ])('the segment is removed during it, %s', async (_, isEnded) => {
    const { element, reports, set } = await mount(DateField);
    compose(element, '6');
    if (isEnded) commit(element, '6');
    await set({ gone: true });
    if (!isEnded) commit(element, '6');
    await settle();
    expect(reports).toEqual([]);
    expect(element.isConnected).toBe(false);
  });
});

describe('composed text and the default slot of a segment', () => {
  it('keeps the own element of the app', async () => {
    const { element, nodes, reports, set } = await mount(DateField, 'day', ({ segments }) =>
      segments.map((segment) => h(DateFieldInput, { key: segment.id, segment }, () => h('b', `(${segment.text})`))),
    );
    compose(element, '6', () => {
      element.replaceChildren('6');
    });
    commit(element, '6');
    expect(element.innerHTML).toContain('<b>(4)</b>');
    expect([...element.childNodes]).toEqual(nodes);
    await settle();
    expect(reports).toEqual(['6 9:30']);
    expect(element.textContent).toBe('(6)');
    await set({ modelValue: at(20) });
    expect(element.textContent).toBe('(20)');
  });

  it('drops the text when the element gets another unit', async () => {
    // The keys are the places, so German order makes the day segment out of the month one.
    const { element, reports, set } = await mount(DateField, 'month', ({ segments }) =>
      segments.map((segment, index) => h(DateFieldInput, { key: index, segment })),
    );
    compose(element, '6');
    await set({ locale: 'de-DE' });
    expect(element.dataset.type).toBe('day');
    commit(element, '6');
    await settle();
    expect(reports).toEqual([]);
    expect(element.textContent).toBe('4');
    compose(element, '7');
    commit(element, '7');
    await settle();
    expect(reports).toEqual(['7 9:30']);
  });
});

describe('composed text in the other fields', () => {
  it.each([
    ['Time field', 'TimeField', 'hour', '4 6:30', 'minute'],
    ['Date picker', 'DatePicker', 'day', '6 9:30', 'year'],
    ['Date range picker', 'DateRangePicker', 'day', '6 9:30', 'year'],
    ['Time picker', 'TimePicker', 'hour', '4 6:30', 'minute'],
  ])('compose one digit: %s', async (_, name, unit, wanted, next) => {
    const control = controlOf(name);
    const range = name === 'DateRangePicker' ? { start: at(4), end: at(9) } : undefined;
    const { element, reports, text, focused } = await mount(control.component, unit, undefined, range);
    const start = text();
    compose(element, '6');
    commit(element, '6');
    expect(text()).toBe(start);
    await settle();
    expect(reports).toEqual([wanted]);
    expect(text()).toBe('6');
    expect(focused()).toBe(next);
  });

  it.each(['PM', 'ｐ'])('day period: %s', async (typed) => {
    const control = controlOf('TimeField');
    const { element, reports, text } = await mount(control.component, 'dayPeriod');
    compose(element, typed);
    commit(element, typed);
    expect(text()).toBe('AM');
    await settle();
    expect(reports).toEqual(['4 21:30']);
    expect(text()).toBe('PM');
  });

  it('day period while the composition stays open', async () => {
    const { element, reports, text } = await mount(controlOf('TimeField').component, 'dayPeriod');
    compose(element, 'p');
    await settle();
    expect(text()).toBe('PM');
    expect(reports).toEqual(['4 21:30']);
    const write = writeBehind(element, 'm');
    before(element, 'insertCompositionText', 'pm', true);
    write();
    after(element, 'insertCompositionText', 'pm', true);
    await settle();
    expect(text()).toBe('PM');
    pick(document.body, 'button').focus();
    commit(element, 'pm');
    await settle();
    expect(text()).toBe('PM');
    expect(reports).toEqual(['4 21:30']);
  });

  it('a Time field that loses the segment during it', async () => {
    const field = controlOf('TimeField').component;
    const { element, reports, set } = await mount(field, 'second', undefined, at(4), { granularity: 'second' });
    compose(element, '5');
    await set({ granularity: 'minute' });
    commit(element, '5');
    await settle();
    expect(element.isConnected).toBe(false);
    expect(reports).toEqual([]);
  });

  it.each([
    ['date-picker', { isComposing: true }],
    ['time-picker', { isComposing: true }],
    ['date-picker', { keyCode: 229 }],
    ['time-picker', { keyCode: 229 }],
  ])('a key of the input method does not open the popup: %s %o', async (name, facts) => {
    const control = controlOf(name === 'date-picker' ? 'DatePicker' : 'TimePicker');
    const opened = vi.fn();
    const { element, set } = await mount(control.component, control.unit);
    await set({ 'onUpdate:open': opened });
    const key = { key: 'ArrowDown', altKey: true, bubbles: true, cancelable: true, ...facts };
    expect(element.dispatchEvent(new KeyboardEvent('keydown', key))).toBe(true);
    expect(opened).not.toHaveBeenCalled();
  });
});
