import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CckDateFieldImports, type DateFieldChangeDetails } from '../index';
import { must, segment, texts } from './fixtures';

const imports = [...CckDateFieldImports];
const root = (container: Element): HTMLElement => must(container.querySelector<HTMLElement>('cck-date-field'));

describe('Date field structure and ARIA', () => {
  it('renders a named group of spinbuttons in the order of the locale', async () => {
    const { container } = await render(`<cck-date-field aria-label="Birthday" locale="en-US" />`, { imports });
    const group = screen.getByRole('group', { name: 'Birthday' });
    expect(group).toBe(root(container));
    expect(group.className).toContain('cck-date-field');
    expect(texts(group)).toEqual(['mm', '/', 'dd', '/', 'yyyy']);
    expect(screen.getAllByRole('spinbutton').map((s) => s.dataset.type)).toEqual(['month', 'day', 'year']);
    const [first, slash] = Array.from(group.children);
    expect(must(first).className).toBe('cck-date-field__segment');
    expect(must(slash).getAttribute('aria-hidden')).toBe('true');
    expect(must(slash).getAttribute('data-type')).toBe('literal');
    expect(must(slash).hasAttribute('role')).toBe(false);
  });

  it('follows the locale: de-DE writes day, month, year with dots', async () => {
    const { container } = await render(`<cck-date-field aria-label="x" locale="de-DE" [value]="v" />`, {
      imports,
      componentProperties: { v: new Date(2026, 11, 5) },
    });
    expect(texts(root(container))).toEqual(['5', '.', '12', '.', '2026']);
  });

  it('names a segment by its unit and the field, and sets the value attributes', async () => {
    await render(`<cck-date-field aria-label="Birthday" locale="en-US" [value]="v" />`, {
      imports,
      componentProperties: { v: new Date(2026, 11, 5) },
    });
    const month = screen.getByRole('spinbutton', { name: 'month, Birthday' });
    expect(month.getAttribute('aria-valuenow')).toBe('12');
    expect(month.getAttribute('aria-valuemin')).toBe('1');
    expect(month.getAttribute('aria-valuemax')).toBe('12');
    expect(month.getAttribute('aria-valuetext')).toBe('12, December');
    expect(month.getAttribute('tabindex')).toBe('0');
    expect(month.getAttribute('contenteditable')).toBe('true');
    expect(month.getAttribute('inputmode')).toBe('numeric');
    expect(month.hasAttribute('data-placeholder')).toBe(false);
  });

  it('marks an empty segment with data-placeholder and no value now', async () => {
    await render(`<cck-date-field aria-label="Birthday" locale="en-US" />`, { imports });
    const year = segment('year');
    expect(year.hasAttribute('data-placeholder')).toBe(true);
    expect(year.hasAttribute('aria-valuenow')).toBe(false);
    expect(year.getAttribute('aria-valuetext')).toBe('Empty');
  });

  it('disables the segments: no tab stop, aria-disabled on root and segments, no edit', async () => {
    const onChange = vi.fn();
    const { container } = await render(
      `<cck-date-field aria-label="x" locale="en-US" disabled (valueChangeDetails)="onChange($event)" />`,
      { imports, componentProperties: { onChange } },
    );
    expect(root(container).getAttribute('aria-disabled')).toBe('true');
    expect(root(container).hasAttribute('disabled')).toBe(false);
    expect(root(container).hasAttribute('data-disabled')).toBe(true);
    const month = segment('month');
    expect(month.hasAttribute('tabindex')).toBe(false);
    expect(month.getAttribute('aria-disabled')).toBe('true');
    await userEvent.type(month, '12');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps read-only segments focusable but not editable', async () => {
    const onChange = vi.fn();
    const { container } = await render(
      `<cck-date-field aria-label="x" locale="en-US" readonly [value]="v" (valueChangeDetails)="onChange($event)" />`,
      { imports, componentProperties: { v: new Date(2026, 11, 5), onChange } },
    );
    expect(root(container).hasAttribute('data-readonly')).toBe(true);
    const month = segment('month');
    expect(month.getAttribute('tabindex')).toBe('0');
    expect(month.hasAttribute('contenteditable')).toBe(false);
    expect(month.getAttribute('aria-readonly')).toBe('true');
    month.focus();
    await userEvent.keyboard('{ArrowUp}');
    expect(onChange).not.toHaveBeenCalled();
    await userEvent.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(segment('day'));
  });

  it('sets the facts of the root: required, filled, focused', async () => {
    const { container } = await render(`<cck-date-field aria-label="x" locale="en-US" required [value]="v" />`, {
      imports,
      componentProperties: { v: new Date(2026, 11, 5) },
    });
    const group = root(container);
    expect(group.hasAttribute('data-required')).toBe(true);
    expect(group.hasAttribute('data-filled')).toBe(true);
    expect(group.hasAttribute('data-focused')).toBe(false);
    expect(segment('month').getAttribute('aria-required')).toBe('true');
    segment('month').focus();
    await vi.waitFor(() => {
      expect(group.hasAttribute('data-focused')).toBe(true);
    });
  });

  it('never keeps an input as an attribute on the host', async () => {
    const { container } = await render(
      `<cck-date-field aria-label="x" name="n" form="f" locale="en-US" labels="x" min="2026-01-01" max="2026-12-31" disabled readonly required value="x" />`,
      { imports },
    );
    for (const name of [
      'name',
      'form',
      'locale',
      'labels',
      'min',
      'max',
      'disabled',
      'readonly',
      'required',
      'value',
    ]) {
      expect(root(container).hasAttribute(name), name).toBe(false);
    }
  });
});

describe('Date field editing', () => {
  const setup = async (template: string, value: Date | null = null) => {
    const onChange = vi.fn<(details: DateFieldChangeDetails) => void>();
    const rendered = await render(template, { imports, componentProperties: { value, onChange } });
    return { ...rendered, onChange };
  };
  const base = `<cck-date-field aria-label="Day" locale="en-US" [value]="value" (valueChangeDetails)="onChange($event)" />`;

  it('emits once the last empty unit gets a value, as a new Date at 00:00', async () => {
    const { onChange } = await setup(base);
    await userEvent.click(segment('month'));
    await userEvent.keyboard('12');
    await userEvent.keyboard('05');
    expect(onChange).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(segment('year'));
    await userEvent.keyboard('2026');
    expect(onChange).toHaveBeenCalledTimes(4);
    const last = onChange.mock.calls.at(-1)?.[0];
    expect(last?.reason).toBe('user');
    expect(last?.value).toEqual(new Date(2026, 11, 5, 0, 0, 0, 0));
    const yearTwo = new Date(2026, 11, 5);
    yearTwo.setFullYear(2);
    expect(onChange.mock.calls.at(0)?.[0].value).toEqual(yearTwo);
  });

  it('keeps the time of the value when a unit changes, and never emits the input object', async () => {
    const start = new Date(2026, 11, 5, 14, 35, 20);
    const { onChange } = await setup(base, start);
    segment('day').focus();
    await userEvent.keyboard('{ArrowUp}');
    expect(onChange).toHaveBeenCalledTimes(1);
    const details = must(onChange.mock.calls[0]?.[0]);
    expect(details.value).toEqual(new Date(2026, 11, 6, 14, 35, 20));
    expect(details.value).not.toBe(start);
    expect(start).toEqual(new Date(2026, 11, 5, 14, 35, 20));
  });

  it('steps with the arrows, Page, Home and End, wrapping inside the unit', async () => {
    const { onChange } = await setup(base, new Date(2026, 0, 31));
    const month = segment('month');
    month.focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(month.textContent).toBe('12');
    await userEvent.keyboard('{Home}');
    expect(month.textContent).toBe('1');
    await userEvent.keyboard('{End}');
    expect(month.textContent).toBe('12');
    await userEvent.keyboard('{PageDown}');
    expect(month.textContent).toBe('10');
    expect(onChange).toHaveBeenCalledTimes(4);
  });

  it('moves the day to the last day of a shorter month', async () => {
    const { onChange } = await setup(base, new Date(2026, 0, 31));
    segment('month').focus();
    await userEvent.keyboard('{ArrowUp}');
    expect(onChange.mock.calls[0]?.[0].value).toEqual(new Date(2026, 1, 28));
    expect(segment('day').textContent).toBe('28');
  });

  it('moves focus with Left and Right and stays on the ends', async () => {
    await setup(base, new Date(2026, 0, 31));
    segment('month').focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(segment('month'));
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');
    expect(document.activeElement).toBe(segment('year'));
  });

  it('keeps the value while a unit is emptied, emits null when every unit is empty', async () => {
    const { onChange, container } = await setup(base, new Date(2026, 11, 5));
    const month = segment('month');
    month.focus();
    await userEvent.keyboard('{Backspace}');
    expect(month.textContent).toBe('1');
    expect(onChange).toHaveBeenCalledTimes(1);
    await userEvent.keyboard('{Backspace}');
    expect(month.textContent).toBe('mm');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(root(container).hasAttribute('data-filled')).toBe(true);
    segment('day').focus();
    await userEvent.keyboard('{Backspace}');
    expect(segment('day').textContent).toBe('dd');
    segment('year').focus();
    await userEvent.keyboard('{Backspace}{Backspace}{Backspace}{Backspace}');
    expect(onChange.mock.calls.at(-1)?.[0].value).toBeNull();
    expect(root(container).hasAttribute('data-filled')).toBe(false);
    expect(texts(root(container))).toEqual(['mm', '/', 'dd', '/', 'yyyy']);
  });

  it('shows the value again when focus leaves a half-emptied field', async () => {
    const { container } = await setup(`${base}<button>after</button>`, new Date(2026, 11, 5));
    segment('month').focus();
    await userEvent.keyboard('{Backspace}{Backspace}');
    expect(segment('month').textContent).toBe('mm');
    expect(segment('day').textContent).toBe('5');
    await userEvent.click(screen.getByText('after'));
    expect(segment('month').textContent).toBe('1');
    expect(root(container).hasAttribute('data-touched')).toBe(true);
  });

  it('shows a value written from outside and emits nothing', async () => {
    const { onChange, rerender } = await setup(base, new Date(2026, 11, 5));
    await rerender({ componentProperties: { value: new Date(2027, 0, 2), onChange } });
    expect(segment('year').textContent).toBe('2027');
    await rerender({ componentProperties: { value: null, onChange } });
    expect(segment('year').textContent).toBe('yyyy');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('accepts an ISO text as the value', async () => {
    await render(`<cck-date-field aria-label="x" locale="en-US" value="2026-12-05" />`, { imports });
    expect(segment('day').textContent).toBe('5');
  });

  it('cancels the native edit and ignores Enter', async () => {
    await setup(base, new Date(2026, 11, 5));
    const day = segment('day');
    day.focus();
    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    day.dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(true);
    const input = new InputEvent('beforeinput', {
      inputType: 'insertText',
      data: 'a',
      bubbles: true,
      cancelable: true,
    });
    day.dispatchEvent(input);
    expect(input.defaultPrevented).toBe(true);
    expect(day.textContent).toBe('5');
  });

  // WebKit leaves the caret in the segment when a press, a key or the app moves the focus out, and sends the text there.
  it('ignores text for a segment that has lost the focus', async () => {
    const { onChange } = await setup(`${base}<button>after</button>`, new Date(2026, 11, 5));
    const day = segment('day');
    day.focus();
    screen.getByText('after').focus();
    const input = new InputEvent('beforeinput', {
      inputType: 'insertText',
      data: '7',
      bubbles: true,
      cancelable: true,
    });
    day.dispatchEvent(input);
    expect(input.defaultPrevented).toBe(true);
    expect(segment('day').textContent).toBe('5');
    expect(document.activeElement).toBe(screen.getByText('after'));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('types a Persian digit on a fa-IR field', async () => {
    const { onChange, container } = await setup(
      `<cck-date-field aria-label="x" locale="fa-IR" [value]="value" (valueChangeDetails)="onChange($event)" />`,
      new Date(2026, 11, 5),
    );
    const year = must(container.querySelector('[data-type="year"]'));
    expect(year.textContent).toMatch(/[۰-۹]/);
    must(container.querySelector<HTMLElement>('[data-type="day"]')).focus();
    await userEvent.keyboard('۱۵');
    expect(onChange).toHaveBeenCalled();
  });

  it('marks the field invalid after touch when the value is out of range', async () => {
    const { container } = await setup(
      `<cck-date-field aria-label="x" locale="en-US" [value]="value" min="2026-01-01" max="2026-12-31" />
       <button>after</button>`,
      new Date(2027, 0, 5),
    );
    expect(root(container).hasAttribute('data-invalid')).toBe(false);
    segment('day').focus();
    await userEvent.click(screen.getByText('after'));
    expect(root(container).hasAttribute('data-invalid')).toBe(true);
    expect(segment('day').getAttribute('aria-invalid')).toBe('true');
  });
});

describe('Date field name warning', () => {
  it('warns in development when nothing names the field', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await render(`<cck-date-field locale="en-US" />`, { imports });
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('no accessible name'));
    warn.mockRestore();
  });

  it('does not warn when aria-label names it', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await render(`<cck-date-field aria-label="x" locale="en-US" />`, { imports });
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});
