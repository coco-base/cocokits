// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { FocusEvent, ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { DatePicker, type DatePickerContentProps } from '../index';
import {
  content,
  dayButton,
  frames,
  hiddenInputs,
  must,
  Picker,
  RangeParts,
  RangePicker,
  root,
  segment,
  spinbuttons,
  stubTopLayer,
  trigger,
} from './fixtures';

beforeEach(() => {
  stubTopLayer();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('DatePicker disabled and read-only', () => {
  it.each([
    ['normal', {}, { tabindex: true, triggerDisabled: false, opens: true, inputDisabled: false }],
    ['readonly', { readOnly: true }, { tabindex: true, triggerDisabled: true, opens: false, inputDisabled: false }],
    ['disabled', { disabled: true }, { tabindex: false, triggerDisabled: true, opens: false, inputDisabled: true }],
  ])('%s', async (_name, props, expected) => {
    const user = userEvent.setup();
    render(<Picker defaultValue="2026-12-05" name="visit" {...props} />);
    expect(spinbuttons().every((element) => element.hasAttribute('tabindex') === expected.tabindex)).toBe(true);
    expect(trigger().hasAttribute('disabled')).toBe(expected.triggerDisabled);
    expect(hiddenInputs()[0]?.disabled).toBe(expected.inputDisabled);
    await user.click(trigger());
    segment('day').focus();
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await frames();
    expect(content() !== null).toBe(expected.opens);
  });

  it('lets a read-only range picker cross between the fields with the two arrows only', async () => {
    const user = userEvent.setup();
    render(<RangePicker readOnly defaultValue={{ start: '2026-12-05', end: '2026-12-12' }} />);
    segment('year', 'Start date').focus();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(segment('month', 'End date'));
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(segment('year', 'Start date'));
  });
});

describe.each([
  ['DatePicker', Picker],
  ['DateRangePicker', RangePicker],
] as const)('%s in a read-only or disabled FormField', (_name, Root) => {
  const inField = (facts: { readonly readOnly?: boolean; readonly disabled?: boolean }, picker: ReactElement) => (
    <FormField {...facts}>
      <Label>Visit</Label>
      {picker}
    </FormField>
  );

  it('never opens and reports nothing when read-only', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(inField({ readOnly: true }, <Root onOpenChange={onOpenChange} />));
    must(spinbuttons()[0]).focus();
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await frames();
    expect(content()).toBeNull();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it.each([
    ['read-only, defaultOpen', { readOnly: true }, { defaultOpen: true }],
    ['disabled, defaultOpen', { disabled: true }, { defaultOpen: true }],
    ['read-only, open', { readOnly: true }, { open: true }],
  ])('shows nothing: %s', async (_case, facts, props) => {
    const onOpenChange = vi.fn();
    render(inField(facts, <Root {...props} onOpenChange={onOpenChange} />));
    await frames();
    expect(content()).toBeNull();
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});

describe.each([
  ['DatePicker', Picker],
  ['DateRangePicker', RangePicker],
] as const)('%s after a lock is removed', (_name, Root) => {
  interface Facts {
    readonly readOnly?: boolean;
    readonly disabled?: boolean;
  }
  interface OpenProps {
    readonly open?: boolean;
    readonly defaultOpen?: boolean;
  }
  const locks = [
    ['the picker', 'read-only', { readOnly: true }],
    ['the picker', 'disabled', { disabled: true }],
    ['the FormField', 'read-only', { readOnly: true }],
    ['the FormField', 'disabled', { disabled: true }],
  ] as const;
  const onOpenChange = vi.fn<(open: boolean) => void>();
  const view = (source: (typeof locks)[number][0], facts: Facts, props: OpenProps = {}) => {
    const picker = <Root {...props} {...(source === 'the picker' ? facts : {})} onOpenChange={onOpenChange} />;
    return (
      <FormField {...(source === 'the FormField' ? facts : {})}>
        <Label>Visit</Label>
        {picker}
      </FormField>
    );
  };
  const reports = () => onOpenChange.mock.calls.map(([open]) => open);

  beforeEach(() => {
    onOpenChange.mockClear();
  });

  it.each(locks)('stays closed until a press on the trigger: %s was %s', async (source, _lock, facts) => {
    const user = userEvent.setup();
    const { rerender } = render(view(source, {}));
    await user.click(trigger());
    await frames();
    expect(content()).not.toBeNull();
    onOpenChange.mockClear();
    rerender(view(source, facts));
    await frames();
    expect(content()).toBeNull();
    rerender(view(source, {}));
    await frames();
    expect(content()).toBeNull();
    expect(reports()).toEqual([]);
    await user.click(trigger());
    await frames();
    expect(content()).not.toBeNull();
    expect(reports()).toEqual([true]);
  });

  it.each(locks)('shows a bound open again without a report: %s was %s', async (source, _lock, facts) => {
    const { rerender } = render(view(source, {}, { open: true }));
    await frames();
    expect(content()).not.toBeNull();
    rerender(view(source, facts, { open: true }));
    await frames();
    expect(content()).toBeNull();
    rerender(view(source, {}, { open: true }));
    await frames();
    expect(content()).not.toBeNull();
    expect(reports()).toEqual([]);
  });

  it.each(locks)('keeps a defaultOpen closed once enabled: %s was %s', async (source, _lock, facts) => {
    const { rerender } = render(view(source, facts, { defaultOpen: true }));
    await frames();
    expect(content()).toBeNull();
    rerender(view(source, {}, { defaultOpen: true }));
    await frames();
    expect(content()).toBeNull();
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(reports()).toEqual([]);
  });
});

describe('DatePicker touched', () => {
  it('is not set by moving from a segment to the trigger or into the popup, and is set by leaving all', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Picker defaultValue="2026-12-05" />
        <button>after</button>
      </>,
    );
    segment('day').focus();
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(trigger());
    expect(root().hasAttribute('data-touched')).toBe(false);
    await user.keyboard('{Enter}');
    await frames();
    expect(root().hasAttribute('data-touched')).toBe(false);
    await user.keyboard('{Escape}');
    await frames();
    expect(root().hasAttribute('data-touched')).toBe(false);
    await user.tab();
    await act(async () => {
      await Promise.resolve();
    });
    expect(root().hasAttribute('data-touched')).toBe(true);
  });

  it('tracks data-focused while a segment has focus', async () => {
    const user = userEvent.setup();
    render(<Picker defaultValue="2026-12-05" />);
    expect(root().hasAttribute('data-focused')).toBe(false);
    await user.click(segment('day'));
    expect(root().hasAttribute('data-focused')).toBe(true);
    await user.tab();
    await user.tab();
    expect(root().hasAttribute('data-focused')).toBe(false);
  });
});

describe.each([
  { name: 'DatePicker', Root: Picker, fields: <DatePicker.Field /> },
  { name: 'DateRangePicker', Root: RangePicker, fields: <RangeParts /> },
])('the focus visits of $name', ({ Root, fields }) => {
  const onFocus = vi.fn();
  const onBlur = vi.fn();
  type Props = Partial<Record<'open' | 'disabled' | 'readOnly' | 'required' | 'closeOnSelect', boolean>>;
  const page = (props: Props = {}, onCloseAutoFocus?: DatePickerContentProps['onCloseAutoFocus']): ReactElement => (
    <>
      <Root onFocus={onFocus} onBlur={onBlur} {...props}>
        {fields}
        <DatePicker.Trigger />
        <DatePicker.Content onCloseAutoFocus={onCloseAutoFocus} />
      </Root>
      <button type="button">after</button>
    </>
  );
  const after = (): HTMLElement => screen.getByText('after');
  const first = (): HTMLElement => must(spinbuttons()[0]);
  const focusOn = async (target: HTMLElement): Promise<void> => {
    act(() => {
      target.focus();
    });
    await frames(1);
  };
  const expectVisits = (focus: number, blur: number): void => {
    expect([onFocus.mock.calls.length, onBlur.mock.calls.length]).toEqual([focus, blur]);
    expect(root().hasAttribute('data-touched')).toBe(blur > 0);
  };

  beforeEach(() => {
    onFocus.mockReset();
    onBlur.mockReset();
  });

  it.each([
    { by: 'a press on the trigger', open: async (user: UserEvent) => user.click(trigger()) },
    {
      by: 'Enter on the trigger',
      open: async (user: UserEvent) => {
        await focusOn(trigger());
        await user.keyboard('{Enter}');
      },
    },
    { by: 'Alt+ArrowDown', open: async (user: UserEvent) => user.keyboard('{Alt>}{ArrowDown}{/Alt}') },
  ])('stays one visit through the popup opened by $by, Tab around it and Escape', async ({ open }) => {
    const user = userEvent.setup();
    render(page({ required: true }));
    await focusOn(first());
    await open(user);
    await frames();
    const popup = must(content());
    expect(popup.contains(document.activeElement)).toBe(true);
    // What a browser sends when the page around the popup becomes inert, or WebKit blurs.
    fireEvent.focusOut(first());
    // More tabs than the popup has stops, both ways round.
    for (const shift of [false, true]) {
      for (let count = 0; count < 6; count += 1) await user.tab({ shift });
      expect(popup.contains(document.activeElement)).toBe(true);
    }
    expectVisits(1, 0);
    expect(root().hasAttribute('data-invalid')).toBe(false);
    await user.keyboard('{Escape}');
    await frames();
    expect(document.activeElement).toBe(trigger());
    expectVisits(1, 0);
    await user.click(after());
    await frames(1);
    expectVisits(1, 1);
    await focusOn(first());
    expect(onFocus).toHaveBeenCalledTimes(2);
  });

  it('starts one visit when the app opens the popup, and ends it on leaving', async () => {
    const user = userEvent.setup();
    const { rerender } = render(page({ open: false }));
    rerender(page({ open: true }));
    await frames();
    expectVisits(1, 0);
    rerender(page({ open: false }));
    await frames();
    expect(document.activeElement).toBe(trigger());
    expectVisits(1, 0);
    await user.click(after());
    await frames(1);
    expectVisits(1, 1);
  });

  it.each([{ lock: { disabled: true } }, { lock: { readOnly: true } }])(
    'ends the visit when a lock closes the popup: $lock',
    async ({ lock }) => {
      const user = userEvent.setup();
      const { rerender } = render(page());
      await user.click(trigger());
      await frames();
      expectVisits(1, 0);
      rerender(page(lock));
      await frames();
      expect(content()).toBeNull();
      expectVisits(1, 1);
      rerender(page());
      await focusOn(first());
      expectVisits(2, 1);
    },
  );

  it.each([{ to: 'another control' }, { to: 'nothing' }])(
    'ends the visit from the root when the app prevents the close focus and focuses $to',
    async ({ to }) => {
      const user = userEvent.setup();
      const seen: (EventTarget | null)[] = [];
      onBlur.mockImplementationOnce((event: FocusEvent<HTMLElement>) => {
        seen.push(event.target, event.relatedTarget);
      });
      render(
        page({}, (event) => {
          event.preventDefault();
          if (to === 'another control') after().focus();
        }),
      );
      await user.click(trigger());
      await frames();
      await user.keyboard('{Escape}');
      await frames();
      expect(document.activeElement).toBe(to === 'nothing' ? document.body : after());
      expectVisits(1, 1);
      expect(seen).toEqual([root(), to === 'nothing' ? null : after()]);
      await focusOn(first());
      expectVisits(2, 1);
    },
  );

  it('gives the blur handler the root as currentTarget with a new element, else null', async () => {
    const seen: (EventTarget | null)[] = [];
    onBlur.mockImplementation((event: FocusEvent<HTMLElement>) => {
      seen.push(event.currentTarget, event.target);
    });
    render(page());
    await focusOn(first());
    fireEvent.focusOut(first(), { relatedTarget: after() });
    expect(seen).toEqual([root(), first()]);
    seen.length = 0;
    await act(async () => {
      first().blur();
      await Promise.resolve();
    });
    expect(seen).toEqual([null, first()]);
    onBlur.mockReset();
  });

  it('keeps the visit over a focusout that keeps the focus', async () => {
    render(page());
    await focusOn(first());
    await act(async () => {
      fireEvent.focusOut(first());
      await Promise.resolve();
    });
    fireEvent.focusIn(first());
    expectVisits(1, 0);
  });
});

describe('DateRangePicker with a half-typed side', () => {
  const end = (unit: string): HTMLElement => segment(unit, 'End date');

  it('keeps the side through a focusout that keeps the focus and an opened popup, and drops it on leaving', async () => {
    const user = userEvent.setup();
    render(
      <>
        <RangePicker defaultValue={{ start: '2026-12-05', end: '2026-12-09' }} />
        <button type="button">after</button>
      </>,
    );
    // One press per digit of 12/9/2026: one more would move to the segment before.
    for (const [unit, digits] of Object.entries({ month: 2, day: 1, year: 4 })) {
      await user.click(end(unit));
      await user.keyboard('{Backspace}'.repeat(digits));
    }
    const isEmpty = (): boolean =>
      ['month', 'day', 'year'].every((unit) => end(unit).dataset.placeholder !== undefined);
    expect(isEmpty()).toBe(true);
    await act(async () => {
      fireEvent.focusOut(end('year'));
      await Promise.resolve();
    });
    expect(isEmpty()).toBe(true);
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await frames();
    expect(content()).not.toBeNull();
    await user.keyboard('{Escape}');
    await frames();
    expect(isEmpty()).toBe(true);
    expect(root().hasAttribute('data-touched')).toBe(false);
    await user.click(screen.getByText('after'));
    await frames(1);
    expect(isEmpty()).toBe(false);
  });
});

it('ends no visit of a DatePicker with a pick', async () => {
  const user = userEvent.setup();
  const onBlur = vi.fn();
  const onFocus = vi.fn();
  render(<Picker defaultValue="2026-12-05" onFocus={onFocus} onBlur={onBlur} />);
  await user.click(trigger());
  await frames();
  await user.click(dayButton('2026-12-10'));
  await frames();
  expect(document.activeElement).toBe(trigger());
  expect(onFocus).toHaveBeenCalledOnce();
  expect(onBlur).not.toHaveBeenCalled();
});
