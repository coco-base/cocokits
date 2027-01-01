import { ChangeDetectionStrategy, Component, Renderer2, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckAutocompleteImports } from '@cocokits/angular/autocomplete';
import { CckChipListImports } from '@cocokits/angular/chip-list';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckSelectImports } from '@cocokits/angular/select';
import { CckTooltipImports } from '@cocokits/angular/tooltip';
import { dateTimeImports } from './date-time-controls';
import { stubOverlayApis } from './overlay-stubs';

beforeEach(() => {
  stubOverlayApis();
});
afterEach(() => {
  vi.restoreAllMocks();
});

type Lock = 'disabled' | 'readonly' | 'field disabled' | 'field readonly' | 'fieldset' | 'nothing to show';
interface Row {
  readonly name: string;
  /** The control, with its open bindings or what refuses a close. */
  readonly template: (attrs: string) => string;
  /** The input and the output of the open state; none when only methods open the overlay. */
  readonly open?: readonly [input: string, output: string];
  readonly opener: () => HTMLElement;
  /** The overlay. */
  readonly content: string;
  /** Opens with the focus of the keyboard, not with a click. */
  readonly byFocus?: boolean;
  /** What refuses every close that can be refused. */
  readonly refusal?: string;
  readonly locks: readonly Lock[];
}

const LOCKS = ['disabled', 'readonly', 'field disabled', 'field readonly', 'fieldset'] as const;
const OWN = `[disabled]="lock() === 'disabled'" [readonly]="lock() === 'readonly'"`;
const combobox = (): HTMLElement => screen.getByRole('combobox');
const button = (name: string) => (): HTMLElement => screen.getByRole('button', { name });
const REFUSE = `disableClose [closePredicate]="refuse"`;
const PANEL = `<cck-autocomplete #panel (opened)="report(true)" (closed)="report(false)">
  <cck-autocomplete-option value="a">a</cck-autocomplete-option></cck-autocomplete>`;

const rows: readonly Row[] = [
  {
    name: 'Select',
    template: (attrs) => `<cck-select aria-label="When" ${OWN} ${attrs} (openedChange)="report($event)">
      <cck-select-option value="a">a</cck-select-option></cck-select>`,
    opener: combobox,
    content: '[role="listbox"]',
    refusal: REFUSE,
    locks: LOCKS,
  },
  {
    name: 'Autocomplete',
    template: () => `<input aria-label="When" ${OWN} [cckAutocomplete]="panel" />${PANEL}`,
    opener: combobox,
    content: '[role="listbox"]',
    locks: LOCKS,
  },
  {
    name: 'Autocomplete in a Chip list',
    template: () => `<cck-chip-list aria-label="When" ${OWN} [cckAutocomplete]="panel" />${PANEL}`,
    opener: combobox,
    content: '[role="listbox"]',
    locks: LOCKS,
  },
  {
    name: 'Date picker',
    template: (attrs) => `<cck-date-picker aria-label="When" ${OWN} ${attrs} />`,
    open: ['opened', 'openedChange'],
    opener: button('Open calendar'),
    content: '.cck-date-picker__content',
    refusal: REFUSE,
    locks: LOCKS,
  },
  {
    name: 'Date range picker',
    template: (attrs) => `<cck-date-range-picker aria-label="When" ${OWN} ${attrs} />`,
    open: ['opened', 'openedChange'],
    opener: button('Open calendar'),
    content: '.cck-date-picker__content',
    refusal: REFUSE,
    locks: LOCKS,
  },
  {
    name: 'Time picker',
    template: (attrs) =>
      `<cck-time-picker aria-label="When" ${OWN} [options]="lock() === 'nothing to show' ? [] : undefined" ${attrs} />`,
    open: ['opened', 'openedChange'],
    opener: combobox,
    content: '[role="listbox"]',
    refusal: REFUSE,
    locks: [...LOCKS, 'nothing to show'],
  },
  {
    name: 'Tooltip',
    template: (attrs) =>
      `<button type="button" [cckTooltip]="lock() === 'nothing to show' ? '' : 'Copy the link'"
        [cckTooltipDisabled]="lock() === 'disabled'" ${attrs}>Copy</button>`,
    open: ['cckTooltipOpen', 'cckTooltipOpenChange'],
    refusal: 'cckTooltipDisableClose',
    opener: button('Copy'),
    content: '.cck-tooltip__content',
    byFocus: true,
    locks: ['disabled', 'nothing to show'],
  },
];

const table = rows.flatMap((row) => row.locks.map((lock) => ({ ...row, lock })));
type Case = (typeof table)[number];

interface Options {
  readonly isLocked?: boolean;
  /** What the parent passes at first; `undefined` leaves the overlay unbound. */
  readonly open?: boolean;
  readonly attrs?: string;
  /** What the parent does with a report. */
  readonly answer?: (open: boolean, set: (open: boolean) => void) => void;
}

/** Renders the control in a Form field and a fieldset, and writes each report of the open state into a list. */
async function setup(row: Case, { isLocked = false, open, answer, attrs = '' }: Options = {}) {
  const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const reports: boolean[] = [];
  const lock = signal<Lock | ''>(isLocked ? row.lock : '');
  const isOpen = signal(open === true);
  const report = (next: boolean): void => {
    reports.push(next);
    answer?.(next, (value) => {
      isOpen.set(value);
    });
  };
  const [input, output] = row.open ?? [];
  const refuse = vi.fn(() => false);
  const bindings = [
    attrs,
    input !== undefined && open !== undefined && `[${input}]="isOpen()"`,
    output !== undefined && `(${output})="report($event)"`,
  ];
  const { fixture } = await render(
    `<fieldset [disabled]="lock() === 'fieldset'">
      <cck-form-field [disabled]="lock() === 'field disabled'" [readonly]="lock() === 'field readonly'">
        ${row.template(bindings.filter(Boolean).join(' '))}
      </cck-form-field>
    </fieldset>
    <button type="button">Outside</button>`,
    {
      imports: [
        ...CckAutocompleteImports,
        ...CckChipListImports,
        ...CckFormFieldImports,
        ...CckSelectImports,
        ...CckTooltipImports,
        ...dateTimeImports,
      ],
      componentProperties: { lock, isOpen, report, refuse },
    },
  );
  /** The control hears of its `fieldset` from a mutation observer, and a popup closes in the next frames. */
  const settle = async (): Promise<void> => {
    await fixture.whenStable();
    for (let frame = 0; frame < 3; frame += 1) await new Promise((resolve) => requestAnimationFrame(resolve));
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  };
  await settle();
  return {
    reports,
    refuse,
    setLocked: async (next: boolean): Promise<void> => {
      lock.set(next ? row.lock : '');
      await settle();
    },
    setOpen: async (next: boolean): Promise<void> => {
      isOpen.set(next);
      await settle();
    },
    isShown: () => document.querySelector(row.content) !== null,
    openByUser: async (): Promise<void> => {
      const user = userEvent.setup();
      if (row.byFocus) {
        (document.activeElement as HTMLElement).blur();
        reports.length = 0;
        await user.tab();
      } else await user.click(row.opener());
      await settle();
    },
    /** What a browser does to a focused element that is disabled: the focus goes to the page, and two events tell it. */
    loseFocus: async (): Promise<void> => {
      const lost = document.activeElement;
      const renderer = fixture.debugElement.injector.get(Renderer2);
      const stops = ['focus', 'blur', 'focusin', 'focusout'].map((type) =>
        renderer.listen(
          'window',
          type,
          (event: Event) => {
            event.stopImmediatePropagation();
          },
          { capture: true },
        ),
      );
      const outside = button('Outside')();
      outside.focus();
      outside.blur();
      for (const stop of stops) stop();
      lost?.dispatchEvent(new FocusEvent('blur', { composed: true }));
      lost?.dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true }));
      await settle();
    },
    /** The errors of Angular, such as a value that changed after it was checked. */
    angularErrors: () =>
      logged.mock.calls.map((call) => call.map(String).join(' ')).filter((text) => text.includes('NG0')),
  };
}

describe.each(table)('a lock that closes an overlay: $name, $lock', (row) => {
  it('reports once, and only the user opens it again', async () => {
    const { reports, isShown, openByUser, setLocked, loseFocus, angularErrors } = await setup(row);
    await openByUser();
    expect(isShown()).toBe(true);
    expect(reports).toEqual([true]);
    reports.length = 0;
    await setLocked(true);
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false]);
    // The blur that a browser sends for the locked element adds nothing.
    await loseFocus();
    expect(reports).toEqual([false]);
    await setLocked(false);
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false]);
    reports.length = 0;
    await openByUser();
    expect(isShown()).toBe(true);
    expect(reports).toEqual([true]);
    expect(angularErrors()).toEqual([]);
  });

  it.runIf(row.refusal)('closes also when every close is refused, without asking', async () => {
    const { reports, isShown, openByUser, setLocked, refuse } = await setup(row, { attrs: row.refusal });
    await openByUser();
    expect(isShown()).toBe(true);
    reports.length = 0;
    await setLocked(true);
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false]);
    expect(refuse).not.toHaveBeenCalled();
  });

  it('reports nothing when it was closed already', async () => {
    const { reports, isShown, setLocked } = await setup(row);
    await setLocked(true);
    await setLocked(false);
    expect(isShown()).toBe(false);
    expect(reports).toEqual([]);
  });
});

describe.each(table.filter(({ open }) => open))('a lock and the parent: $name, $lock', (row) => {
  it('reports to a parent that takes the close', async () => {
    const { reports, isShown, setLocked, setOpen, angularErrors } = await setup(row, {
      open: true,
      answer: (open, set) => {
        set(open);
      },
    });
    expect(isShown()).toBe(true);
    await setLocked(true);
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false]);
    await setLocked(false);
    expect(isShown()).toBe(false);
    await setOpen(true);
    expect(isShown()).toBe(true);
    expect(reports).toEqual([false]);
    expect(angularErrors()).toEqual([]);
  });

  it.each([
    { how: 'ignores the report', answer: undefined },
    {
      how: 'always answers true',
      answer: (_open: boolean, set: (open: boolean) => void) => {
        set(true);
      },
    },
  ])('stays closed for a parent that $how, until it passes a changed value', async ({ answer }) => {
    const { reports, isShown, setLocked, setOpen, angularErrors } = await setup(row, { open: true, answer });
    expect(isShown()).toBe(true);
    await setLocked(true);
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false]);
    await setLocked(false);
    expect(isShown()).toBe(false);
    await setOpen(false);
    await setOpen(true);
    expect(isShown()).toBe(true);
    expect(reports).toEqual([false]);
    expect(angularErrors()).toEqual([]);
  });

  it('closes one that the user opened over a false of the parent', async () => {
    const { reports, isShown, openByUser, setLocked } = await setup(row, { open: false });
    await openByUser();
    expect(isShown()).toBe(true);
    reports.length = 0;
    await setLocked(true);
    await setLocked(false);
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false]);
  });

  it('reports once when the parent opens it during the lock', async () => {
    const { reports, isShown, setLocked, setOpen, angularErrors } = await setup(row, { open: false, isLocked: true });
    await setOpen(true);
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false]);
    await setLocked(false);
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false]);
    expect(angularErrors()).toEqual([]);
  });

  it('reports nothing for a lock of the first render, and only the user opens it after that', async () => {
    const { reports, isShown, openByUser, setLocked, setOpen } = await setup(row, { open: true, isLocked: true });
    expect(isShown()).toBe(false);
    await setLocked(false);
    expect(isShown()).toBe(false);
    expect(reports).toEqual([]);
    // The parent still says true, but the overlay was closed: the opening is news for the parent.
    await openByUser();
    expect(isShown()).toBe(true);
    expect(reports).toEqual([true]);
    await setOpen(false);
    await setOpen(true);
    expect(isShown()).toBe(true);
    expect(reports).toEqual([true]);
  });
});

// Firefox and WebKit take the focus before the control hears of its fieldset.
describe.each(table.filter(({ lock }) => lock === 'fieldset'))('the blur before the lock is known: $name', (row) => {
  it('reports the close once', async () => {
    const { reports, isShown, openByUser, loseFocus } = await setup(row);
    await openByUser();
    reports.length = 0;
    (document.querySelector('fieldset') ?? expect.fail('Expected a fieldset.')).disabled = true;
    await loseFocus();
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false]);
  });
});

// A plain field, read before the control: a write in the middle of a render would throw NG0100.
@Component({
  imports: [...dateTimeImports, ...CckTooltipImports],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<p>{{ date }} {{ time }} {{ tip }}</p>
    <cck-date-picker aria-label="Day" [(opened)]="date" [disabled]="locked()" />
    <cck-time-picker aria-label="Time" [(opened)]="time" [disabled]="locked()" />
    <button type="button" cckTooltip="Copy" [(cckTooltipOpen)]="tip" [cckTooltipDisabled]="locked()">Copy</button>`,
})
class PlainHost {
  readonly locked = signal(false);
  date = true;
  time = true;
  tip = true;
}

describe('a lock and a parent with plain fields', () => {
  it('writes false to each bound field and shows it, with no error', async () => {
    const logged = vi.spyOn(console, 'error');
    const { fixture } = await render(PlainHost);
    const text = (): string | undefined => document.querySelector('p')?.textContent;
    expect(text()).toBe('true true true');
    fixture.componentInstance.locked.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(text()).toBe('false false false');
    expect(logged).not.toHaveBeenCalled();
  });
});
