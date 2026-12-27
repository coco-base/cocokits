// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { h, nextTick, ref, type Ref, type VNode } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FormField } from '../../form-field';
import { DatePickerContent, DatePickerField, DatePickerTrigger } from '../index';
import {
  content,
  dayButton,
  hiddenInputs,
  mountView,
  picker,
  rangePicker,
  root,
  segment,
  settle,
  spinbuttons,
  stubTopLayer,
  trigger,
} from './fixtures';

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('DatePicker disabled and read-only', () => {
  it.each([
    ['normal', {}, { tabindex: true, triggerDisabled: false, opens: true, inputDisabled: false }],
    ['readonly', { readonly: true }, { tabindex: true, triggerDisabled: true, opens: false, inputDisabled: false }],
    ['disabled', { disabled: true }, { tabindex: false, triggerDisabled: true, opens: false, inputDisabled: true }],
  ])('%s', async (_name, props, expected) => {
    const user = userEvent.setup();
    mountView(() => picker({ defaultValue: '2026-12-05', name: 'visit', ...props }));
    expect(spinbuttons().every((element) => element.hasAttribute('tabindex') === expected.tabindex)).toBe(true);
    expect(trigger().hasAttribute('disabled')).toBe(expected.triggerDisabled);
    expect(hiddenInputs()[0]?.disabled).toBe(expected.inputDisabled);
    await user.click(trigger());
    segment('day').focus();
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await settle();
    expect(content() !== null).toBe(expected.opens);
  });

  it('lets a read-only range picker cross between the fields with the two arrows only', async () => {
    const user = userEvent.setup();
    mountView(() => rangePicker({ readonly: true, defaultValue: { start: '2026-12-05', end: '2026-12-12' } }));
    segment('year', 'Start date').focus();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(segment('month', 'End date'));
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(segment('year', 'Start date'));
  });

  it.each([
    ['DatePicker', picker],
    ['DateRangePicker', rangePicker],
  ])('%s in a read-only or disabled FormField never opens and reports nothing', async (_name, control) => {
    const user = userEvent.setup();
    for (const [facts, props] of [
      [{ readonly: true }, {}],
      [{ readonly: true }, { defaultOpen: true }],
      [{ disabled: true }, { defaultOpen: true }],
    ] as const) {
      const onOpen = vi.fn();
      mountView(() => h(FormField, facts, { default: () => control({ ...props, 'onUpdate:open': onOpen }) }));
      await settle();
      spinbuttons()[0]?.focus();
      await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
      await settle();
      expect(content(), JSON.stringify([facts, props])).toBeNull();
      expect(onOpen).not.toHaveBeenCalled();
      cleanup();
    }
  });

  it.each(['readonly', 'disabled'] as const)(
    'closes an open popup without a report when the FormField becomes %s',
    async (fact) => {
      const on = ref(false);
      const onOpen = vi.fn();
      const onValue = vi.fn();
      mountView(() =>
        h(
          FormField,
          { [fact]: on.value },
          { default: () => picker({ defaultOpen: true, 'onUpdate:open': onOpen, 'onUpdate:modelValue': onValue }) },
        ),
      );
      await settle();
      expect(content()).not.toBeNull();
      on.value = true;
      await settle();
      expect(content()).toBeNull();
      expect(onOpen).not.toHaveBeenCalled();
      expect(onValue).not.toHaveBeenCalled();
    },
  );

  it('is disabled by a disabled fieldset: segments, trigger and inputs', async () => {
    mountView(() => h('fieldset', { disabled: true }, [picker({ name: 'visit', defaultValue: '2026-12-05' })]));
    await settle();
    expect(root().hasAttribute('data-disabled')).toBe(true);
    expect(hiddenInputs()[0]?.disabled).toBe(true);
    expect(segment('day').hasAttribute('tabindex')).toBe(false);
    expect(trigger().hasAttribute('disabled')).toBe(true);
  });
});

describe('DatePicker touched and focused', () => {
  it('is not touched by moving from a segment to the trigger or into the popup, and is touched by leaving all', async () => {
    const user = userEvent.setup();
    mountView(() => [picker({ defaultValue: '2026-12-05' }), h('button', null, 'after')]);
    segment('day').focus();
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(trigger());
    expect(root().hasAttribute('data-touched')).toBe(false);
    await user.keyboard('{Enter}');
    await settle();
    expect(root().hasAttribute('data-touched')).toBe(false);
    await user.keyboard('{Escape}');
    await settle();
    expect(root().hasAttribute('data-touched')).toBe(false);
    await user.tab();
    await settle();
    expect(root().hasAttribute('data-touched')).toBe(true);
  });

  it('emits focus and blur only when focus enters or leaves the whole picker', async () => {
    const user = userEvent.setup();
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    mountView(() => [picker({ defaultValue: '2026-12-05', onFocus, onBlur }), h('button', null, 'after')]);
    await user.click(segment('day'));
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(trigger());
    await user.keyboard('{Enter}');
    await settle();
    await user.keyboard('{Escape}');
    await settle();
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onBlur).not.toHaveBeenCalled();
    await user.tab();
    await settle();
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it('tracks data-focused while a segment has focus', async () => {
    const user = userEvent.setup();
    mountView(() => picker({ defaultValue: '2026-12-05' }));
    expect(root().hasAttribute('data-focused')).toBe(false);
    await user.click(segment('day'));
    expect(root().hasAttribute('data-focused')).toBe(true);
    await user.tab();
    await user.tab();
    expect(root().hasAttribute('data-focused')).toBe(false);
  });
});

describe('data-focused after a change of the segments', () => {
  const stop = (event: Event): void => {
    event.stopImmediatePropagation();
  };
  // A browser may send no focusout for a removed element.
  beforeEach(() => {
    window.addEventListener('focusout', stop, true);
  });
  afterEach(() => {
    window.removeEventListener('focusout', stop, true);
  });

  it.each([
    { name: 'goes when minView removes the focused day', unit: 'day', next: { minView: 'month' }, focused: false },
    { name: 'stays when minView removes another segment', unit: 'year', next: { minView: 'month' }, focused: true },
    { name: 'goes when the locale moves the focused segment', unit: 'day', next: { locale: 'en-GB' }, focused: false },
  ])('$name, without a blur or touched', async ({ unit, next, focused }) => {
    const props = ref<Record<string, unknown>>({});
    const onBlur = vi.fn();
    mountView(() => picker({ defaultValue: '2026-12-05', onBlur, ...props.value }));
    segment(unit).focus();
    await nextTick();
    expect(root().hasAttribute('data-focused')).toBe(true);
    props.value = next;
    await settle();
    expect(document.activeElement === document.body).toBe(!focused);
    expect(root().hasAttribute('data-focused')).toBe(focused);
    expect(root().hasAttribute('data-touched')).toBe(false);
    expect(onBlur).not.toHaveBeenCalled();
  });
});

const emptyEnd = ['mm', 'dd', 'yyyy'];
const range = { start: '2026-12-05', end: '2026-12-09' };
const endTexts = (): string[] => ['month', 'day', 'year'].map((unit) => segment(unit, 'End date').textContent);

const kinds = [
  { kind: 'a Date picker', control: picker, value: '2026-12-05', side: undefined },
  { kind: 'a range picker', control: rangePicker, value: range, side: 'Start date' },
];

describe.each(kinds)('the focus visit of $kind', ({ control, value, side }) => {
  /** What the blur handler reads. The event is read inside it: `currentTarget` is gone later. */
  interface BlurRead {
    readonly currentTarget: EventTarget | null;
    readonly target: EventTarget | null;
    readonly relatedTarget: EventTarget | null;
  }
  interface Page {
    readonly user: ReturnType<typeof userEvent.setup>;
    readonly onFocus: ReturnType<typeof vi.fn>;
    readonly blurs: BlurRead[];
    readonly props: Ref<Record<string, unknown>>;
    /** The report so far: focus events, blur events, touched. */
    readonly report: () => readonly [number, number, boolean];
  }
  const other = (): HTMLElement => screen.getByRole('textbox', { name: 'Other' });

  const mountPage = async (start: Record<string, unknown> = {}, slot?: () => VNode[]): Promise<Page> => {
    const props = ref(start);
    const blurs: BlurRead[] = [];
    const onFocus = vi.fn();
    const onBlur = ({ currentTarget, target, relatedTarget }: FocusEvent): void => {
      blurs.push({ currentTarget, target, relatedTarget });
    };
    mountView(() => [
      control({ defaultValue: value, onFocus, onBlur, ...props.value }, slot),
      h('input', { 'aria-label': 'Other' }),
    ]);
    await settle();
    return {
      user: userEvent.setup(),
      onFocus,
      blurs,
      props,
      report: () => [onFocus.mock.calls.length, blurs.length, root().hasAttribute('data-touched')],
    };
  };
  /** After every row the next visit reports one focus and one blur. */
  const expectNextVisit = async ({ report, user }: Page): Promise<void> => {
    const [focus, blur] = report();
    segment('day', side).focus();
    await user.click(other());
    await settle();
    expect(report()).toEqual([focus + 1, blur + 1, true]);
  };

  it.each<{ readonly way: string; readonly open: (shown: Page) => Promise<void> }>([
    {
      way: 'a press on the trigger',
      open: async ({ user }: Page) => {
        segment('day', side).focus();
        await user.click(trigger());
      },
    },
    {
      way: 'Enter on the trigger',
      open: async ({ user }: Page) => {
        trigger().focus();
        await user.keyboard('{Enter}');
      },
    },
    {
      way: 'Alt+ArrowDown in a segment',
      open: async ({ user }: Page) => {
        segment('day', side).focus();
        await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
      },
    },
    {
      way: 'the parent',
      open: ({ props }: Page) => {
        props.value = { open: true, 'onUpdate:open': (open: boolean) => (props.value = { ...props.value, open }) };
        return Promise.resolve();
      },
    },
  ])('goes on through the popup, opened by $way', async ({ open }) => {
    const shown = await mountPage();
    await open(shown);
    await settle();
    expect(content()).not.toBeNull();
    // What the browser sends when the page becomes inert.
    root().dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    await settle();
    expect(shown.report()).toEqual([1, 0, false]);
    for (const shift of [false, false, true, true, true]) await shown.user.tab({ shift });
    await settle();
    expect(shown.report()).toEqual([1, 0, false]);
    await shown.user.keyboard('{Escape}');
    await settle();
    expect(content()).toBeNull();
    expect(document.activeElement).toBe(trigger());
    expect(shown.report()).toEqual([1, 0, false]);
    await shown.user.click(other());
    await settle();
    expect(shown.report()).toEqual([1, 1, true]);
    await expectNextVisit(shown);
  });

  it('shows no invalid look when a required empty picker opens', async () => {
    const shown = await mountPage({ required: true, invalid: true, defaultValue: undefined });
    segment('day', side).focus();
    await shown.user.click(trigger());
    root().dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    await settle();
    expect(root().hasAttribute('data-invalid')).toBe(false);
  });

  it('goes on after a focusout that keeps the focus', async () => {
    const shown = await mountPage();
    segment('day', side).focus();
    segment('day', side).dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    await settle();
    segment('day', side).dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    await settle();
    expect(shown.report()).toEqual([1, 0, false]);
    await shown.user.click(other());
    await settle();
    expect(shown.report()).toEqual([1, 1, true]);
  });

  it.each(['disabled', 'readonly'])('ends once when the picker becomes %s while the popup is open', async (fact) => {
    const shown = await mountPage();
    segment('day', side).focus();
    await shown.user.click(trigger());
    await settle();
    shown.props.value = { [fact]: true };
    await settle();
    expect(content()).toBeNull();
    expect(shown.report()).toEqual([1, 1, true]);
    expect(shown.blurs[0]?.target).toBe(root());
    expect(shown.blurs[0]?.relatedTarget).toBeNull();
    shown.props.value = {};
    await settle();
    expect(shown.report()).toEqual([1, 1, true]);
    await expectNextVisit(shown);
  });

  it('ends once when the app prevents the close focus and focuses another input', async () => {
    const onCloseAutoFocus = (event: Event): void => {
      event.preventDefault();
      other().focus();
    };
    const shown = await mountPage({}, () => [
      h(DatePickerField),
      ...(side === undefined ? [] : [h(DatePickerField, { position: 'end' })]),
      h(DatePickerTrigger),
      h(DatePickerContent, { onCloseAutoFocus }),
    ]);
    await shown.user.click(trigger());
    await settle();
    await shown.user.click(dayButton('2026-12-10'));
    // The second day of a range.
    if (side !== undefined) await shown.user.click(dayButton('2026-12-11'));
    await settle();
    expect(content()).toBeNull();
    expect(document.activeElement).toBe(other());
    expect(shown.report()).toEqual([1, 1, true]);
    expect(shown.blurs[0]?.target).toBe(root());
    expect(shown.blurs[0]?.relatedTarget).toBe(other());
    await expectNextVisit(shown);
  });

  it('names the root in the blur event when a new element has the focus, and no currentTarget without one', async () => {
    const shown = await mountPage();
    segment('day', side).focus();
    other().focus();
    segment('day', side).focus();
    segment('day', side).blur();
    await settle();
    expect(shown.blurs.map((read) => [read.currentTarget, read.relatedTarget])).toEqual([
      [root(), other()],
      [null, null],
    ]);
  });
});

describe('a half-typed side of a range picker', () => {
  it('stays through the popup and a focusout that keeps the focus, and goes on leaving', async () => {
    const user = userEvent.setup();
    mountView(() => [rangePicker({ defaultValue: range }), h('button', null, 'after')]);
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
    expect(endTexts()).toEqual(emptyEnd);
    segment('year', 'End date').dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    await settle();
    expect(endTexts()).toEqual(emptyEnd);
    expect(root().hasAttribute('data-touched')).toBe(false);
    await user.click(trigger());
    root().dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    await settle();
    await user.keyboard('{Escape}');
    await settle();
    expect(document.activeElement).toBe(trigger());
    expect(endTexts()).toEqual(emptyEnd);
    await user.click(screen.getByText('after'));
    await settle();
    // The value again: the first Backspace made it January.
    expect(endTexts()).toEqual(['1', '9', '2026']);
  });
});

describe('DateRangePicker between the two fields', () => {
  it('moves focus to the first end segment when a digit fills the last start segment', async () => {
    const user = userEvent.setup();
    mountView(() => rangePicker());
    segment('year', 'Start date').focus();
    await user.keyboard('2026');
    expect(document.activeElement).toBe(segment('month', 'End date'));
  });

  it('moves with ArrowRight, ArrowLeft and Backspace, and keeps focus at the outer edges', async () => {
    const user = userEvent.setup();
    mountView(() => rangePicker({ defaultValue: { start: '2026-12-05', end: '2026-12-12' } }));
    segment('year', 'Start date').focus();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(segment('month', 'End date'));
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(segment('year', 'Start date'));
    segment('month', 'Start date').focus();
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(segment('month', 'Start date'));
    segment('year', 'End date').focus();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(segment('year', 'End date'));
    cleanup();
    mountView(() => rangePicker());
    segment('month', 'End date').focus();
    await user.keyboard('{Backspace}');
    expect(document.activeElement).toBe(segment('year', 'Start date'));
  });

  it('keeps focus at the ends of a Date picker', async () => {
    const user = userEvent.setup();
    mountView(() => picker({ defaultValue: '2026-12-05' }));
    segment('year').focus();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(segment('year'));
    segment('month').focus();
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(segment('month'));
  });
});
