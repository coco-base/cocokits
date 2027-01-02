import { afterRenderEffect, Directive, effect, inject, input, Renderer2, signal, type DoCheck } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, vi, type Mock } from 'vitest';
import { CckAutocompleteImports } from '@cocokits/angular/autocomplete';
import { CckChipListImports } from '@cocokits/angular/chip-list';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckSelectImports } from '@cocokits/angular/select';
import { CckTooltipImports } from '@cocokits/angular/tooltip';
import { dateTimeImports } from './date-time-controls';
import { stubOverlayApis } from './overlay-stubs';

/** What each test file of the lock cases needs before and after a test. */
export function stubLockEnvironment(): void {
  beforeEach(() => {
    stubOverlayApis();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });
}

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

/** Every overlay with each of its locks. */
export const table = rows.flatMap((row) => row.locks.map((lock) => ({ ...row, lock })));
/** One overlay with one lock. */
export type Case = (typeof table)[number];

/** What the parent does with a report. */
export type Answer = (open: boolean, set: (open: boolean) => void) => void;
/** Takes each report over, as a two-way binding does. */
export const takesIt: Answer = (open, set) => {
  set(open);
};
/** Passes `true` after every report. */
export const answersTrue: Answer = (_open, set) => {
  set(true);
};

/** How {@link setup} starts and what its parent does. */
export interface Options {
  readonly isLocked?: boolean;
  /** What the parent passes at first; `undefined` leaves the overlay unbound. */
  readonly open?: boolean;
  readonly attrs?: string;
  /** What the parent does with a report. When not set, it ignores the report. */
  readonly answer?: Answer | undefined;
  /** The parent opens the overlay again in an effect, before or after its render. */
  readonly reopens?: 'before its render' | 'after its render';
  /** The browser takes the focus while the lock is rendered, before the control follows it. */
  readonly hasBlurInRender?: boolean;
}

/** What the parent passes next, in one render. */
interface Next {
  readonly open?: boolean;
  readonly locked?: boolean;
}

/** What a test does with the rendered overlay. */
export interface Rendered {
  readonly reports: boolean[];
  /** The function that refuses each close, for the cases that give it. */
  readonly refuse: Mock;
  /** What the parent holds now. */
  readonly held: () => boolean;
  readonly set: (next: Next) => Promise<void>;
  readonly isShown: () => boolean;
  readonly openByUser: () => Promise<void>;
  readonly loseFocus: () => Promise<void>;
  /** Waits until the lock is known and a closed overlay has left the page. */
  readonly settle: () => Promise<void>;
  /** The errors of Angular, such as a value that changed after it was checked. */
  readonly angularErrors: () => readonly string[];
}

/** Calls `onRender` while the template of the parent updates: after the inputs of the control, before its effects. */
@Directive({ selector: '[cckTestOnRender]' })
class OnRender implements DoCheck {
  readonly onRender = input.required<(renderer: Renderer2) => void>();
  private readonly renderer = inject(Renderer2);
  ngDoCheck(): void {
    this.onRender()(this.renderer);
  }
}

/** What a browser does to a focused element that is disabled: the focus goes to the page, and two events tell it. */
function blurToPage(renderer: Renderer2): void {
  const lost = document.activeElement;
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
}

/** Renders the control in a Form field and a fieldset, and writes each report of the open state into a list. */
export async function setup(row: Case, options: Options = {}): Promise<Rendered> {
  const { isLocked = false, open, answer, attrs = '', reopens, hasBlurInRender = false } = options;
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
  const [openInput, openOutput] = row.open ?? [];
  const refuse = vi.fn(() => false);
  const bindings = [
    attrs,
    openInput !== undefined && open !== undefined && `[${openInput}]="isOpen()"`,
    openOutput !== undefined && `(${openOutput})="report($event)"`,
  ];
  let wasLocked = isLocked;
  const onRender = (renderer: Renderer2): void => {
    const isLockedNow = lock() !== '';
    if (hasBlurInRender && isLockedNow && !wasLocked) blurToPage(renderer);
    wasLocked = isLockedNow;
  };
  const { fixture } = await render(
    `<fieldset [disabled]="lock() === 'fieldset'">
      <cck-form-field [disabled]="lock() === 'field disabled'" [readonly]="lock() === 'field readonly'">
        ${row.template(bindings.filter(Boolean).join(' '))}
      </cck-form-field>
    </fieldset>
    <i cckTestOnRender [onRender]="onRender"></i>
    <button type="button">Outside</button>`,
    {
      imports: [
        ...CckAutocompleteImports,
        ...CckChipListImports,
        ...CckFormFieldImports,
        ...CckSelectImports,
        ...CckTooltipImports,
        ...dateTimeImports,
        OnRender,
      ],
      componentProperties: { lock, isOpen, report, refuse, onRender },
    },
  );
  const { injector } = fixture.debugElement;
  const renderer = injector.get(Renderer2);
  const openAgain = (): void => {
    if (!isOpen()) isOpen.set(true);
  };
  if (reopens === 'before its render') effect(openAgain, { injector });
  if (reopens === 'after its render') afterRenderEffect({ write: openAgain }, { injector });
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
    settle,
    held: () => isOpen(),
    set: async (next) => {
      if (next.locked !== undefined) lock.set(next.locked ? row.lock : '');
      if (next.open !== undefined) isOpen.set(next.open);
      await settle();
    },
    isShown: () => document.querySelector(row.content) !== null,
    openByUser: async () => {
      const user = userEvent.setup();
      if (row.byFocus) {
        (document.activeElement as HTMLElement).blur();
        reports.length = 0;
        await user.tab();
      } else await user.click(row.opener());
      await settle();
    },
    loseFocus: async () => {
      blurToPage(renderer);
      await settle();
    },
    angularErrors: () =>
      logged.mock.calls.map((call) => call.map(String).join(' ')).filter((text) => text.includes('NG0')),
  };
}
