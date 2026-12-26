import { fireEvent, render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckDatePickerImports } from '../index';
import { content, frames, hiddenInputs, must, root, segment, spinbuttons, stubOverlayApis, trigger } from './fixtures';

const imports = [...CckDatePickerImports, ...CckFormFieldImports];
const value = new Date(2026, 11, 5);

beforeEach(() => {
  stubOverlayApis();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('DatePicker disabled and read-only', () => {
  it.each([
    ['normal', '', { tabindex: true, triggerDisabled: false, opens: true, inputDisabled: false }],
    ['readonly', 'readonly', { tabindex: true, triggerDisabled: true, opens: false, inputDisabled: false }],
    ['disabled', 'disabled', { tabindex: false, triggerDisabled: true, opens: false, inputDisabled: true }],
  ])('%s', async (_name, attrs, expected) => {
    const user = userEvent.setup();
    await render(`<cck-date-picker aria-label="Visit" locale="en-US" name="visit" [value]="v" ${attrs} />`, {
      imports,
      componentProperties: { v: value },
    });
    expect(spinbuttons().every((element) => element.hasAttribute('tabindex') === expected.tabindex)).toBe(true);
    expect(trigger().hasAttribute('disabled')).toBe(expected.triggerDisabled);
    expect(hiddenInputs()[0]?.disabled).toBe(expected.inputDisabled);
    await user.click(trigger());
    segment('day').focus();
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await frames();
    expect(content() !== null).toBe(expected.opens);
  });
});

describe('DatePicker touched and focused', () => {
  it('is not touched by moving from a segment to the trigger or into the popup, and is touched by leaving all', async () => {
    const user = userEvent.setup();
    await render(
      `<cck-date-picker aria-label="Visit" locale="en-US" [value]="v" /><button type="button">after</button>`,
      {
        imports,
        componentProperties: { v: value },
      },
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
    await frames();
    expect(root().hasAttribute('data-touched')).toBe(true);
  });

  it('tracks data-focused while a segment has focus', async () => {
    const user = userEvent.setup();
    await render(`<cck-date-picker aria-label="Visit" locale="en-US" [value]="v" />`, {
      imports,
      componentProperties: { v: value },
    });
    expect(root().hasAttribute('data-focused')).toBe(false);
    await user.click(segment('day'));
    expect(root().hasAttribute('data-focused')).toBe(true);
    await user.tab();
    await user.tab();
    expect(root().hasAttribute('data-focused')).toBe(false);
  });
});

describe('DatePicker naming', () => {
  it('warns once in development when nothing names the picker', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await render(`<cck-date-picker locale="en-US" />`, { imports });
    await frames();
    expect(warn.mock.calls.filter(([message]) => String(message).includes('has no accessible name'))).toHaveLength(1);
  });
});

const pickers = [
  ['date', 'cck-date-picker'],
  ['range', 'cck-date-range-picker'],
] as const;
const range = { start: new Date(2026, 11, 5), end: new Date(2026, 11, 9) };
const inField = (markup: string, attrs = ''): string => `<cck-form-field ${attrs}>${markup}</cck-form-field>`;
const bare = (markup: string): string => markup;

describe('DatePicker press on its own box', () => {
  const cases = pickers.flatMap(([kind, tag]) => [
    [`${kind}, standalone`, kind, tag, bare] as const,
    [`${kind} in a form field`, kind, tag, (markup: string) => inField(markup)] as const,
  ]);

  it.each(cases)('%s: is not leaving, and ends in the first segment', async (_name, kind, tag, wrap) => {
    const user = userEvent.setup();
    const touch = vi.fn();
    const isRange = kind === 'range';
    await render(
      `${wrap(`<${tag} aria-label="Visit" locale="en-US" [value]="v" (touch)="touch()" />`)}
      <p>outside</p>`,
      { imports, componentProperties: { v: isRange ? range : value, touch } },
    );
    const side = isRange ? 'start' : undefined;
    const boxes = [
      root(),
      must(root().querySelector<HTMLElement>('.cck-date-picker__field > :not([role="spinbutton"])')),
      ...(isRange ? [must(root().querySelector<HTMLElement>('.cck-date-picker__separator'))] : []),
    ];
    segment('day', side).focus();
    await user.keyboard('{Delete}');
    expect(segment('day', side).textContent).toBe('dd');
    for (const box of boxes) {
      segment('day', side).focus();
      await user.click(box);
      await frames();
      expect(document.activeElement).toBe(segment('month', side));
      expect(root().hasAttribute('data-touched')).toBe(false);
      expect(touch).not.toHaveBeenCalled();
      expect(segment('day', side).textContent).toBe('dd');
    }
    await user.click(must(document.querySelector('p')));
    await frames();
    expect(root().hasAttribute('data-touched')).toBe(true);
    expect(touch).toHaveBeenCalledOnce();
  });

  it.each([
    ['standalone', bare],
    ['in a form field', (markup: string) => inField(markup)],
  ])('keeps an emptied end side of a range, %s', async (_name, wrap) => {
    const user = userEvent.setup();
    await render(wrap(`<cck-date-range-picker aria-label="Visit" locale="en-US" [value]="v" />`), {
      imports,
      componentProperties: { v: range },
    });
    // One press per digit of 12/9/2026: one more would move to the segment before.
    for (const [unit, digits] of [
      ['month', 2],
      ['day', 1],
      ['year', 4],
    ] as const) {
      segment(unit, 'end').focus();
      await user.keyboard('{Backspace}'.repeat(digits));
    }
    const texts = (): string[] => ['month', 'day', 'year'].map((unit) => segment(unit, 'end').textContent);
    expect(texts()).toEqual(['mm', 'dd', 'yyyy']);
    segment('year', 'end').focus();
    await user.click(root());
    await frames();
    expect(document.activeElement).toBe(segment('month', 'start'));
    expect(texts()).toEqual(['mm', 'dd', 'yyyy']);
    expect(root().hasAttribute('data-touched')).toBe(false);
  });

  it.each([
    ['normal', false, ''],
    ['read-only', false, 'readonly'],
    ['disabled', true, 'disabled'],
    ['disabled by its form field', true, ''],
  ])('%s: the press keeps its default: %s', async (name, keeps, attrs) => {
    const picker = `<cck-date-picker aria-label="Visit" ${attrs} />`;
    await render(name.endsWith('form field') ? inField(picker, 'disabled') : picker, { imports });
    expect(fireEvent.mouseDown(root())).toBe(keeps);
  });
});

describe('DatePicker opening is not leaving', () => {
  const places = [
    ['standalone', bare],
    ['in a form field', (markup: string) => inField(markup)],
  ] as const;
  const cases = pickers.flatMap(([kind, tag]) =>
    places.map(([place, wrap]) => [`${kind}, ${place}`, kind, tag, wrap] as const),
  );

  async function setup(markup: string, componentProperties: Record<string, unknown>) {
    const touch = vi.fn();
    await render(`${markup}<p>outside</p>`, {
      imports: [...imports, ReactiveFormsModule],
      componentProperties: { ...componentProperties, touch },
    });
    return { user: userEvent.setup(), touch };
  }

  /** What a browser sends when the page becomes inert: the focus is on the page, and no new element is named. */
  async function blurToPage(from: HTMLElement): Promise<void> {
    const focused = must(document.activeElement as HTMLElement | null);
    focused.blur();
    fireEvent.focusOut(from, { relatedTarget: null });
    await frames();
    focused.focus();
  }

  const leave = async (user: ReturnType<typeof userEvent.setup>): Promise<void> => {
    await user.click(must(document.querySelector('p')));
    await frames();
  };

  it.each(cases)('%s: a required empty picker stays valid while it opens', async (_name, kind, tag, wrap) => {
    const { user, touch } = await setup(
      wrap(`<${tag} ngNoCva [formControl]="control" aria-label="Visit" locale="en-US" (touch)="touch()" />`),
      { control: new FormControl(null, (c) => Validators.required(c)) },
    );
    const side = kind === 'range' ? 'start' : undefined;
    const untouched = (): void => {
      expect(root().hasAttribute('data-touched')).toBe(false);
      expect(root().hasAttribute('data-invalid')).toBe(false);
      expect(touch).not.toHaveBeenCalled();
    };
    await user.click(trigger());
    await frames();
    expect(content()).not.toBeNull();
    await blurToPage(trigger());
    await blurToPage(segment('day', side));
    untouched();
    await user.keyboard('{Escape}');
    await frames();
    expect(content()).toBeNull();
    untouched();
    await leave(user);
    expect(root().hasAttribute('data-touched')).toBe(true);
    expect(root().hasAttribute('data-invalid')).toBe(true);
    expect(touch).toHaveBeenCalledOnce();
  });

  it.each(places)('keeps a half-typed range side while it opens, %s', async (_name, wrap) => {
    const { user, touch } = await setup(
      wrap(`<cck-date-range-picker aria-label="Visit" locale="en-US" [value]="v" (touch)="touch()" />`),
      { v: range },
    );
    // Every segment of the end side emptied: that side of the draft is empty, and only leaving puts it back.
    // The day goes first, so the side is incomplete before the month loses a digit and no new value is reported.
    for (const [unit, digits] of [
      ['day', 1],
      ['month', 2],
      ['year', 4],
    ] as const) {
      segment(unit, 'end').focus();
      await user.keyboard('{Backspace}'.repeat(digits));
    }
    const texts = (): string[] => ['month', 'day', 'year'].map((unit) => segment(unit, 'end').textContent);
    await user.click(trigger());
    await frames();
    await blurToPage(segment('day', 'end'));
    await blurToPage(trigger());
    expect(texts()).toEqual(['mm', 'dd', 'yyyy']);
    await user.keyboard('{Escape}');
    await frames();
    expect(texts()).toEqual(['mm', 'dd', 'yyyy']);
    expect(root().hasAttribute('data-touched')).toBe(false);
    expect(touch).not.toHaveBeenCalled();
    await leave(user);
    expect(texts()).toEqual(['12', '9', '2026']);
    expect(root().hasAttribute('data-touched')).toBe(true);
    expect(touch).toHaveBeenCalledOnce();
  });

  it.each(cases)(
    '%s: a focusout that keeps the focus in the segment is not leaving',
    async (_name, kind, tag, wrap) => {
      const { user, touch } = await setup(wrap(`<${tag} aria-label="Visit" locale="en-US" (touch)="touch()" />`), {});
      const day = segment('day', kind === 'range' ? 'start' : undefined);
      day.focus();
      fireEvent.focusOut(day, { relatedTarget: null });
      await frames();
      expect(root().hasAttribute('data-touched')).toBe(false);
      expect(touch).not.toHaveBeenCalled();
      await leave(user);
      expect(touch).toHaveBeenCalledOnce();
    },
  );
});

describe('DatePicker in a read-only or disabled form field', () => {
  const cases = pickers.flatMap(([kind, tag]) =>
    ['readonly', 'disabled'].map((fact) => [`${fact} ${kind}`, fact, tag] as const),
  );

  it.each(cases)('%s: never opens and reports nothing', async (_name, fact, tag) => {
    const user = userEvent.setup();
    const openedChange = vi.fn();
    await render(
      `${inField(`<${tag} #picker aria-label="Visit" locale="en-US" (openedChange)="openedChange($event)" />`, fact)}
      <button type="button" (click)="picker.open()">method</button>`,
      { imports, componentProperties: { openedChange } },
    );
    await user.click(must(document.querySelector<HTMLElement>('cck-form-field ~ button')));
    await frames();
    expect(content()).toBeNull();
    if (fact === 'readonly') {
      must(spinbuttons()[0]).focus();
      await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
      await frames();
      expect(content()).toBeNull();
    }
    expect(openedChange).not.toHaveBeenCalled();
  });

  it.each(cases)('%s: stays closed when the parent sets opened', async (_name, fact, tag) => {
    const view = await render(inField(`<${tag} aria-label="Visit" [opened]="o" />`, fact), {
      imports,
      componentProperties: { o: false },
    });
    view.fixture.componentInstance['o' as never] = true as never;
    view.fixture.detectChanges();
    await frames();
    expect(content()).toBeNull();
  });

  it.each(['readonly', 'disabled'])('closes an open popup when the form field becomes %s', async (fact) => {
    const change = vi.fn();
    const view = await render(
      `<cck-form-field [readonly]="ro" [disabled]="off">
        <cck-date-picker aria-label="Visit" [opened]="true" [value]="v" (valueChange)="change($event)" />
      </cck-form-field>`,
      { imports, componentProperties: { ro: false, off: false, v: value, change } },
    );
    await frames();
    expect(content()).not.toBeNull();
    await view.rerender({
      componentProperties: { ro: fact === 'readonly', off: fact === 'disabled', v: value, change },
    });
    await frames();
    expect(content()).toBeNull();
    expect(change).not.toHaveBeenCalled();
  });
  it('leaves the value on ArrowUp and Backspace when read only', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    const picker = `<cck-date-picker aria-label="Visit" locale="en-US" [value]="v" (valueChange)="change($event)" />`;
    await render(inField(picker, 'readonly'), { imports, componentProperties: { v: value, change } });
    segment('day').focus();
    await user.keyboard('{ArrowUp}{Backspace}{Backspace}');
    expect(segment('day').textContent).toBe('5');
    expect(change).not.toHaveBeenCalled();
  });
});

describe('DatePicker closed by disabled or read-only', () => {
  const cases = pickers.flatMap(([kind, tag]) =>
    ['readonly', 'disabled'].flatMap((fact) =>
      ['picker', 'form field'].map((place) => [`${fact} ${kind}, set on the ${place}`, fact, tag, place] as const),
    ),
  );

  it.each(cases)('%s: stays closed when the fact goes away', async (_name, fact, tag, place) => {
    const openedChange = vi.fn();
    const facts = '[readonly]="ro" [disabled]="off"';
    const picker = (attrs: string): string =>
      `<${tag} aria-label="Visit" ${attrs} [opened]="true" (openedChange)="openedChange($event)" />`;
    const componentProperties = { ro: false, off: false, openedChange };
    const view = await render(place === 'picker' ? picker(facts) : inField(picker(''), facts), {
      imports,
      componentProperties,
    });
    await frames();
    expect(content()).not.toBeNull();
    await view.rerender({
      componentProperties: { ...componentProperties, ro: fact === 'readonly', off: fact === 'disabled' },
    });
    await frames();
    expect(content()).toBeNull();
    await view.rerender({ componentProperties });
    await frames();
    expect(trigger().hasAttribute('disabled')).toBe(false);
    expect(content()).toBeNull();
    expect(openedChange).not.toHaveBeenCalled();
  });
});
