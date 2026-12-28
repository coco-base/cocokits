// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup } from '@testing-library/vue';
import { h, type VNode } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { DatePickerContent, DatePickerField, DatePickerSeparator, DatePickerTrigger } from '../index';
import { mountView, must, picker, rangePicker, root, segment, settle, stubTopLayer, trigger } from './fixtures';

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const page = (control: VNode, inField: boolean): VNode[] => [
  inField ? h(FormField, null, { label: () => h(Label, null, () => 'Visit'), default: () => control }) : control,
  h('p', 'Empty page area'),
];

const places = [
  { place: 'standalone', inField: false },
  { place: 'in a FormField', inField: true },
];
const element = (selector: string): HTMLElement => must(document.querySelector<HTMLElement>(selector));
const LITERAL = '.cck-date-picker__field > :not([role="spinbutton"])';
const range = { start: '2026-12-05', end: '2026-12-09' };

describe.each(places)('a press on the box of a picker, $place', ({ inField }) => {
  it.each([
    { kind: 'a Date picker', isRange: false, side: undefined, boxes: ['.cck-date-picker', LITERAL] },
    {
      kind: 'a range picker',
      isRange: true,
      side: 'Start date',
      boxes: ['.cck-date-picker', LITERAL, '.cck-date-picker__separator'],
    },
  ])('does not leave $kind', async ({ isRange, side, boxes }) => {
    const user = userEvent.setup();
    const onBlur = vi.fn();
    const onFocus = vi.fn();
    const control = isRange
      ? (): VNode => rangePicker({ defaultValue: range, onBlur, onFocus })
      : (): VNode => picker({ defaultValue: '2026-12-05', onBlur, onFocus });
    mountView(() => page(control(), inField));
    await settle();
    await user.click(segment('day', side));
    await user.keyboard('{Delete}');
    expect(segment('day', side).textContent).toBe('dd');
    for (const box of boxes) {
      await user.click(segment('day', side));
      await user.click(element(box));
      await settle();
      expect(document.activeElement, box).toBe(segment('month', side));
      expect(root().hasAttribute('data-touched'), box).toBe(false);
      expect(segment('day', side).textContent, box).toBe('dd');
    }
    expect(onBlur).not.toHaveBeenCalled();
    expect(onFocus).toHaveBeenCalledOnce();
    await user.click(element('p'));
    await settle();
    expect(root().hasAttribute('data-touched')).toBe(true);
    expect(onBlur).toHaveBeenCalledOnce();
  });

  it('keeps an emptied end side of a range', async () => {
    const user = userEvent.setup();
    const onBlur = vi.fn();
    mountView(() => page(rangePicker({ defaultValue: range, onBlur }), inField));
    await settle();
    // One press per digit of 12/9/2026: one more would move to the segment before.
    for (const [unit, digits] of [
      ['month', 2],
      ['day', 1],
      ['year', 4],
    ] as const) {
      await user.click(segment(unit, 'End date'));
      await user.keyboard('{Backspace}'.repeat(digits));
    }
    const empty = ['mm', 'dd', 'yyyy'];
    const endTexts = (): string[] => ['month', 'day', 'year'].map((unit) => segment(unit, 'End date').textContent);
    expect(endTexts()).toEqual(empty);
    await user.click(element('.cck-date-picker__separator'));
    await settle();
    expect(document.activeElement).toBe(segment('month', 'Start date'));
    expect(endTexts()).toEqual(empty);
    expect(root().hasAttribute('data-touched')).toBe(false);
    expect(onBlur).not.toHaveBeenCalled();
  });
});

/** Sends a press as the browser does before it moves the focus. A dispatched press moves no focus by itself. */
function press(target: HTMLElement): MouseEvent {
  const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true, composed: true });
  target.dispatchEvent(event);
  return event;
}

const byId = (id: string) => (): HTMLElement => element(`#${id}`);
/** The parts of a picker, and elements an author can put beside them. */
const parts = (isRange: boolean): VNode[] => [
  h(DatePickerField, { position: 'start' }),
  ...(isRange ? [h(DatePickerSeparator), h(DatePickerField, { position: 'end' })] : []),
  h(DatePickerTrigger),
  h(DatePickerContent),
  h('button', { id: 'today', type: 'button' }, 'Today'),
  h('button', { id: 'locked', type: 'button', disabled: true }, 'Locked'),
  h('a', { id: 'link', href: '#help' }, 'Help'),
  h('input', { id: 'check', type: 'checkbox' }),
];
const kinds = [
  { kind: 'a Date picker', isRange: false, side: undefined },
  { kind: 'a range picker', isRange: true, side: 'Start date' },
];
const cases = places.flatMap((place) => kinds.map((kind) => ({ ...place, ...kind })));

describe.each(cases)('a dispatched press in $kind, $place', ({ inField, isRange, side }) => {
  const mount = async (props: Record<string, unknown> = {}, around: Record<string, unknown> = {}): Promise<void> => {
    const control = isRange ? rangePicker : picker;
    mountView(() =>
      h(
        'div',
        around,
        page(
          control(props, () => parts(isRange)),
          inField,
        ),
      ),
    );
    await settle();
  };
  const first = (): HTMLElement => segment('month', side);

  it.each([
    { name: 'the trigger, as WebKit gives a pressed button no focus', target: trigger, focused: trigger },
    { name: 'a button of the author', target: byId('today'), focused: byId('today') },
    { name: 'the padding', target: root, focused: first },
    { name: 'a literal', target: () => element(LITERAL), focused: first },
  ])('gives the focus on $name', async ({ target, focused }) => {
    const events = { onFocus: vi.fn(), onBlur: vi.fn() };
    await mount(events);
    for (const from of [undefined, 'day']) {
      if (from !== undefined) segment(from, side).focus();
      expect(press(target()).defaultPrevented, from).toBe(true);
      expect(document.activeElement, from).toBe(focused());
    }
    await settle();
    expect(root().hasAttribute('data-touched')).toBe(false);
    expect(events.onFocus).toHaveBeenCalledTimes(1);
    expect(events.onBlur).not.toHaveBeenCalled();
  });

  it.each([
    { name: 'a disabled button', target: byId('locked') },
    { name: 'a link', target: byId('link') },
    { name: 'a checkbox', target: byId('check') },
    { name: 'the padding of a disabled picker', target: root, props: { disabled: true } },
    { name: 'the trigger of a read-only picker', target: trigger, props: { readonly: true } },
    { name: 'the padding of a picker that can be dragged', target: root, around: { draggable: 'true' } },
  ])('leaves $name to the browser', async ({ target, props, around }) => {
    await mount(props, around);
    expect(press(target()).defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(document.body);
  });

  it('focuses a pressed segment and does not prevent the press', async () => {
    await mount();
    expect(press(segment('day', side)).defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(segment('day', side));
  });

  it('leaves a press that the author prevented alone', async () => {
    await mount({
      onMousedown: (event: Event) => {
        event.preventDefault();
      },
    });
    press(root());
    press(trigger());
    expect(document.activeElement).toBe(document.body);
  });

  it('focuses the first segment and the trigger also when a parent stops the press', async () => {
    await mount(
      {},
      {
        onMousedown: (event: Event) => {
          event.stopPropagation();
        },
      },
    );
    segment('day', side).focus();
    press(root());
    expect(document.activeElement).toBe(first());
    press(trigger());
    expect(document.activeElement).toBe(trigger());
  });
});

describe.each(places)('a press on a literal of the end date, $place', ({ inField }) => {
  it('focuses the first segment of the start date', async () => {
    const user = userEvent.setup();
    mountView(() => page(rangePicker({ defaultValue: range }), inField));
    await settle();
    await user.click(segment('day', 'End date'));
    await user.click(must(segment('day', 'End date').nextElementSibling));
    expect(document.activeElement).toBe(segment('month', 'Start date'));
  });
});
