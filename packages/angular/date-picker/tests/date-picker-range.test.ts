import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckDatePickerImports, type DateRange } from '../index';
import { content, dayButton, frames, root, segment, shown, stubOverlayApis, trigger, ymd } from './fixtures';

const imports = [...CckDatePickerImports];
const day = (iso: string) => new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8)));
const trip = { start: day('2026-12-05'), end: day('2026-12-12') };

beforeEach(() => {
  stubOverlayApis();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('DateRangePicker between the two fields', () => {
  it('moves focus to the first end segment when a digit fills the last start segment', async () => {
    const user = userEvent.setup();
    await render(`<cck-date-range-picker aria-label="Trip" locale="en-US" />`, { imports });
    segment('year', 'Start date').focus();
    await user.keyboard('2026');
    expect(document.activeElement).toBe(segment('month', 'End date'));
  });

  it('moves with ArrowRight on the last start segment and ArrowLeft on the first end segment', async () => {
    const user = userEvent.setup();
    await render(`<cck-date-range-picker aria-label="Trip" locale="en-US" [value]="v" />`, {
      imports,
      componentProperties: { v: trip },
    });
    segment('year', 'Start date').focus();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(segment('month', 'End date'));
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(segment('year', 'Start date'));
  });

  it('moves with Backspace on the empty first end segment', async () => {
    const user = userEvent.setup();
    await render(`<cck-date-range-picker aria-label="Trip" locale="en-US" />`, { imports });
    segment('month', 'End date').focus();
    await user.keyboard('{Backspace}');
    expect(document.activeElement).toBe(segment('year', 'Start date'));
  });

  it('keeps focus at the two outer edges', async () => {
    const user = userEvent.setup();
    await render(`<cck-date-range-picker aria-label="Trip" locale="en-US" [value]="v" />`, {
      imports,
      componentProperties: { v: trip },
    });
    segment('month', 'Start date').focus();
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(segment('month', 'Start date'));
    segment('year', 'End date').focus();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(segment('year', 'End date'));
  });

  it('keeps focus at the ends of a Date picker', async () => {
    const user = userEvent.setup();
    await render(`<cck-date-picker aria-label="Visit" locale="en-US" [value]="v" />`, {
      imports,
      componentProperties: { v: day('2026-12-05') },
    });
    segment('year').focus();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(segment('year'));
    segment('month').focus();
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(segment('month'));
  });

  it('lets a read-only range picker cross between the fields with the two arrows only', async () => {
    const user = userEvent.setup();
    await render(`<cck-date-range-picker aria-label="Trip" locale="en-US" readonly [value]="v" />`, {
      imports,
      componentProperties: { v: trip },
    });
    segment('year', 'Start date').focus();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(segment('month', 'End date'));
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(segment('year', 'Start date'));
  });
});

describe('DateRangePicker calendar', () => {
  it('has data-range on the root of its calendar', async () => {
    await render(`<cck-date-range-picker aria-label="Trip" locale="en-US" />`, { imports });
    await userEvent.setup().click(trigger());
    await frames();
    expect(content()?.querySelector('.cck-calendar')?.getAttribute('data-range')).toBe('');
  });
});

describe('DateRangePicker value', () => {
  const typed = async (user: ReturnType<typeof userEvent.setup>, side: string, text: string) => {
    segment('month', side).focus();
    await user.keyboard(text);
  };

  it('reports the range once both fields are complete, as typed', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    await render(`<cck-date-range-picker aria-label="Trip" locale="en-US" (valueChangeDetails)="onChange($event)" />`, {
      imports,
      componentProperties: { onChange },
    });
    await typed(user, 'Start date', '12052026');
    expect(onChange).not.toHaveBeenCalled();
    await typed(user, 'End date', '12122026');
    const { value, reason } = onChange.mock.calls.at(-1)?.[0] as { value: DateRange; reason: string };
    expect([ymd(value.start), ymd(value.end), reason]).toEqual(['2026-12-05', '2026-12-12', 'user']);
  });

  it('keeps a reversed range and marks the picker invalid after leaving it', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    await render(
      `<cck-date-range-picker aria-label="Trip" locale="en-US" (valueChangeDetails)="onChange($event)" /><button type="button">out</button>`,
      { imports, componentProperties: { onChange } },
    );
    await typed(user, 'Start date', '12122026');
    await typed(user, 'End date', '12052026');
    const { value } = onChange.mock.calls.at(-1)?.[0] as { value: DateRange };
    expect([ymd(value.start), ymd(value.end)]).toEqual(['2026-12-12', '2026-12-05']);
    await user.click(screen.getByRole('button', { name: 'out' }));
    expect(document.querySelector('.cck-date-picker')?.hasAttribute('data-invalid')).toBe(true);
  });

  it('reports null when both sides are emptied, and keeps the value when one side is emptied', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    await render(
      `<cck-date-range-picker aria-label="Trip" locale="en-US" [value]="v" (valueChangeDetails)="onChange($event)" />`,
      {
        imports,
        componentProperties: { v: trip, onChange },
      },
    );
    const empty = async (side: string) => {
      for (const [name, presses] of [
        ['month', 2],
        ['day', 2],
        ['year', 4],
      ] as const) {
        segment(name, side).focus();
        await user.keyboard('{Backspace}'.repeat(presses));
      }
    };
    await empty('End date');
    expect(shown().slice(3)).toEqual(['mm', 'dd', 'yyyy']);
    expect(onChange.mock.calls.at(-1)?.[0]).not.toMatchObject({ value: null });
    await empty('Start date');
    expect(onChange.mock.calls.at(-1)?.[0]).toMatchObject({ value: null, reason: 'user' });
  });

  it('shows the value again in both fields when focus leaves a half-typed picker', async () => {
    const user = userEvent.setup();
    await render(
      `<cck-date-range-picker aria-label="Trip" locale="en-US" [value]="v" /><button type="button">out</button>`,
      {
        imports,
        componentProperties: { v: trip },
      },
    );
    segment('day', 'End date').focus();
    await user.keyboard('{Backspace}{Backspace}');
    expect(segment('day', 'End date').textContent).toBe('dd');
    await user.click(document.querySelectorAll('button')[1]);
    expect(shown()).toEqual(['12', '5', '2026', '12', '1', '2026']);
  });

  it('picks the first and the second day in the calendar, then reports the ordered range and closes', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    await render(
      `<cck-date-range-picker aria-label="Trip" locale="en-US" [value]="v" (valueChangeDetails)="onChange($event)" />`,
      {
        imports,
        componentProperties: { v: trip, onChange },
      },
    );
    await user.click(trigger());
    await frames();
    await user.click(dayButton('2026-12-20'));
    expect(onChange).not.toHaveBeenCalled();
    expect(content()).not.toBeNull();
    await user.click(dayButton('2026-12-15'));
    await frames();
    expect(onChange).toHaveBeenCalledTimes(1);
    const { value } = onChange.mock.calls[0]?.[0] as { value: DateRange };
    expect([ymd(value.start), ymd(value.end)]).toEqual(['2026-12-15', '2026-12-20']);
    expect(shown()).toEqual(['12', '15', '2026', '12', '20', '2026']);
    expect(content()).toBeNull();
  });

  it('drops the first pick with the first Escape and closes with the next', async () => {
    const user = userEvent.setup();
    await render(`<cck-date-range-picker aria-label="Trip" locale="en-US" [value]="v" />`, {
      imports,
      componentProperties: { v: trip },
    });
    await user.click(trigger());
    await frames();
    await user.click(dayButton('2026-12-20'));
    await user.keyboard('{Escape}');
    await frames();
    expect(content()).not.toBeNull();
    await user.keyboard('{Escape}');
    await frames();
    expect(content()).toBeNull();
  });
});

describe('DatePicker locale', () => {
  it('shows Persian segments and a Persian calendar, and reports a Gregorian Date', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    await render(
      `<cck-date-picker aria-label="Visit" locale="fa-IR" [value]="v" (valueChangeDetails)="onChange($event)" />`,
      {
        imports,
        componentProperties: { v: day('2026-12-05'), onChange },
      },
    );
    expect(shown()).toContain('۱۴۰۵');
    await user.click(trigger());
    await frames();
    expect(document.querySelector('.cck-calendar__heading')?.textContent ?? '').toMatch(/۱۴۰۵/);
    const cells = [...document.querySelectorAll<HTMLElement>('.cck-calendar__cell-trigger')];
    const cell = cells.find((element) => element.dataset.outside === undefined && element.textContent.trim() === '۱۸');
    await user.click(cell ?? cells[20]);
    const { value } = onChange.mock.calls[0]?.[0] as { value: Date };
    expect(value.getFullYear()).toBe(2026);
  });
});

describe('DateRangePicker with a blocked day in the range', () => {
  it.each([
    { name: 'refuses the range', attribute: '', reported: [], invalid: true },
    {
      name: 'takes the range with allowNonContiguousRanges',
      attribute: 'allowNonContiguousRanges',
      reported: [['2026-12-09', '2026-12-13']],
      invalid: false,
    },
  ])('$name', async ({ attribute, reported, invalid }) => {
    const user = userEvent.setup();
    const ranges: (string | null)[][] = [];
    const { fixture } = await render(
      `<cck-date-range-picker aria-label="Trip" locale="en-US" touched [value]="v" [isDateUnavailable]="isEleventh" ${attribute}
        (valueChange)="onChange($event)" />`,
      {
        imports,
        componentProperties: {
          v: { start: day('2026-12-10'), end: day('2026-12-12') },
          isEleventh: (date: Date) => date.getDate() === 11,
          onChange: (range: DateRange | null) => ranges.push([ymd(range?.start), ymd(range?.end)]),
        },
      },
    );
    await fixture.whenStable();
    expect(root().hasAttribute('data-invalid')).toBe(invalid);
    await user.click(trigger());
    await frames();
    await user.click(dayButton('2026-12-09'));
    await user.click(dayButton('2026-12-13'));
    expect(ranges).toEqual(reported);
  });
});
