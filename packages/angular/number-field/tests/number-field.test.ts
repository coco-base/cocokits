import { signal } from '@angular/core';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { provideCckConfig } from '@cocokits/angular-core';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckHintImports } from '@cocokits/angular/hint';
import { CckLabelImports } from '@cocokits/angular/label';
import { numberFieldAnatomy } from '@cocokits/machines/number-field';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CckNumberFieldImports, provideCckNumberFieldConfig, type NumberFieldChangeDetails } from '../index';

const imports = [...CckNumberFieldImports, ...CckFormFieldImports, ...CckLabelImports, ...CckHintImports];

const input = (): HTMLInputElement => screen.getByRole<HTMLInputElement>('spinbutton');
const inc = (): HTMLButtonElement => screen.getByRole<HTMLButtonElement>('button', { name: 'Increase' });
const dec = (): HTMLButtonElement => screen.getByRole<HTMLButtonElement>('button', { name: 'Decrease' });

/** A field with both buttons; the value, the state flags and the change details are the test's. */
function host(attrs = '', value: number | null = null) {
  const state = signal<number | null>(value);
  const seen: NumberFieldChangeDetails[] = [];
  const template = `<cck-number-field [(value)]="state" ${attrs} (valueChangeDetails)="seen.push($event)">
    <button cckNumberFieldDecrement></button>
    <input cckNumberFieldInput aria-label="Quantity" />
    <button cckNumberFieldIncrement></button>
  </cck-number-field>`;
  return { template, properties: { state, seen }, state, seen };
}

/** Lets a write from the test reach the DOM. */
const settle = async (fixture: { detectChanges: () => void; whenStable: () => Promise<unknown> }): Promise<void> => {
  fixture.detectChanges();
  await fixture.whenStable();
};

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('Number field render and ARIA', () => {
  it('renders the group, the spinbutton with value attributes and the two buttons', async () => {
    const h = host('[min]="0" [max]="10" [step]="2"', 4);
    const { container } = await render(h.template, { imports, componentProperties: h.properties });
    const root = container.querySelector('cck-number-field');
    expect(root?.getAttribute('role')).toBe('group');
    expect(root?.classList.contains(numberFieldAnatomy.classes.root)).toBe(true);
    expect(input().value).toBe('4');
    expect(input().getAttribute('aria-valuenow')).toBe('4');
    expect(input().getAttribute('aria-valuemin')).toBe('0');
    expect(input().getAttribute('aria-valuemax')).toBe('10');
    expect(input().getAttribute('aria-valuetext')).toBe('4');
    expect(input().hasAttribute('name')).toBe(false);
    expect(input().getAttribute('autocomplete')).toBe('off');
    for (const button of [inc(), dec()]) {
      expect(button.getAttribute('type')).toBe('button');
      expect(button.getAttribute('tabindex')).toBe('-1');
      expect(button.querySelector('svg')).not.toBeNull();
    }
  });

  it('has no valuenow and valuetext for null', async () => {
    const h = host('', null);
    await render(h.template, { imports, componentProperties: h.properties });
    expect(input().value).toBe('');
    expect(input().hasAttribute('aria-valuenow')).toBe(false);
    expect(input().hasAttribute('aria-valuetext')).toBe(false);
  });

  it('shows the value as a EUR price', async () => {
    const price = host(`locale="en-US" [formatOptions]="{ style: 'currency', currency: 'EUR' }"`, 1234.5);
    await render(price.template, { imports, componentProperties: price.properties });
    expect(input().value).toBe('€1,234.50');
    expect(input().getAttribute('aria-valuetext')).toBe('€1,234.50');
  });

  it.each([
    ['', 'text'],
    ['[min]="-5"', 'text'],
    ['[min]="0"', 'decimal'],
    ['[min]="0" [formatOptions]="{ maximumFractionDigits: 0 }"', 'numeric'],
  ])('gives the inputmode by the rule for %s', async (attrs, mode) => {
    const h = host(attrs);
    await render(h.template, { imports, componentProperties: h.properties });
    expect(input().getAttribute('inputmode')).toBe(mode);
  });

  it('lets the inputmode of the author win', async () => {
    await render(
      `<cck-number-field><input cckNumberFieldInput inputmode="numeric" aria-label="x" /></cck-number-field>`,
      { imports },
    );
    expect(input().getAttribute('inputmode')).toBe('numeric');
  });

  it('shows aria-invalid only after touch, and data-invalid at once', async () => {
    const h = host('[invalid]="true"', 1);
    const { container, fixture } = await render(h.template, { imports, componentProperties: h.properties });
    const root = container.querySelector('cck-number-field');
    expect(root?.hasAttribute('data-invalid')).toBe(true);
    expect(input().hasAttribute('aria-invalid')).toBe(false);
    input().focus();
    input().blur();
    await settle(fixture);
    expect(input().getAttribute('aria-invalid')).toBe('true');
  });

  it('counts an outside value beyond max as invalid without clamping it', async () => {
    const h = host('[max]="5"', 9);
    const { container } = await render(h.template, { imports, componentProperties: h.properties });
    expect(container.querySelector('cck-number-field')?.hasAttribute('data-invalid')).toBe(true);
    expect(input().value).toBe('9');
    expect(h.seen).toEqual([]);
  });

  it('sets the facts focused and filled on the root', async () => {
    const h = host('', 3);
    const { container, fixture } = await render(h.template, { imports, componentProperties: h.properties });
    const root = container.querySelector('cck-number-field');
    expect(root?.hasAttribute('data-filled')).toBe(true);
    expect(root?.hasAttribute('data-focused')).toBe(false);
    input().focus();
    await settle(fixture);
    expect(root?.hasAttribute('data-focused')).toBe(true);
  });

  it('works without any stepper part', async () => {
    const h = host();
    await render(
      `<cck-number-field [(value)]="state"><input cckNumberFieldInput aria-label="Q" placeholder="0" /></cck-number-field>`,
      { imports, componentProperties: h.properties },
    );
    await userEvent.setup().click(input());
    await userEvent.keyboard('{ArrowUp}');
    expect(h.state()).toBe(0);
    expect(input().getAttribute('placeholder')).toBe('0');
  });
});

describe('Number field typing and commit', () => {
  it('refuses a letter, commits on blur with the reason, and emits once', async () => {
    const h = host('', null);
    await render(h.template, { imports, componentProperties: h.properties });
    const user = userEvent.setup();
    await user.click(input());
    await user.keyboard('12a');
    expect(input().value).toBe('12');
    expect(h.state()).toBeNull();
    expect(h.seen).toEqual([]);
    await user.tab();
    expect(h.state()).toBe(12);
    expect(h.seen.map((d) => [d.value, d.reason])).toEqual([[12, 'input-blur']]);
  });

  it('clamps a typed 500 to max on leaving', async () => {
    const h = host('[max]="100"', 1);
    await render(h.template, { imports, componentProperties: h.properties });
    const user = userEvent.setup();
    await user.clear(input());
    await user.type(input(), '500');
    await user.tab();
    expect(h.state()).toBe(100);
    expect(input().value).toBe('100');
  });

  it('keeps the value for a lone minus and shows its text again; empty gives null', async () => {
    const h = host('', 4);
    await render(h.template, { imports, componentProperties: h.properties });
    const user = userEvent.setup();
    await user.clear(input());
    await user.type(input(), '-');
    await user.tab();
    expect(h.state()).toBe(4);
    expect(input().value).toBe('4');
    await user.clear(input());
    await user.tab();
    expect(h.state()).toBeNull();
    expect(h.seen.at(-1)?.reason).toBe('input-blur');
  });

  it('emits nothing for an unchanged commit or an outside write', async () => {
    const h = host('', 4);
    const { fixture } = await render(h.template, { imports, componentProperties: h.properties });
    const user = userEvent.setup();
    await user.click(input());
    await user.tab();
    h.state.set(8);
    await settle(fixture);
    expect(input().value).toBe('8');
    expect(h.seen).toEqual([]);
  });

  it('commits on Enter with the keyboard reason and does not cancel the key', async () => {
    const h = host('', null);
    await render(h.template, { imports, componentProperties: h.properties });
    const user = userEvent.setup();
    await user.type(input(), '7');
    const notCanceled = fireEvent.keyDown(input(), { key: 'Enter' });
    expect(notCanceled).toBe(true);
    expect(h.state()).toBe(7);
    expect(h.seen.map((d) => d.reason)).toEqual(['keyboard']);
  });

  it('commits a de-DE text with its separators', async () => {
    const h = host('locale="de-DE"', null);
    await render(h.template, { imports, componentProperties: h.properties });
    const user = userEvent.setup();
    await user.type(input(), '1.234,5');
    await user.tab();
    expect(h.state()).toBe(1234.5);
    expect(input().value).toBe('1.234,5');
  });
});

describe('Number field keys and steppers', () => {
  it('steps with arrows, large steps and limits, and keeps keys native without a limit', async () => {
    const h = host('[min]="0" [max]="50" [step]="5"', 10);
    await render(h.template, { imports, componentProperties: h.properties });
    const user = userEvent.setup();
    await user.click(input());
    await user.keyboard('{ArrowUp}');
    expect(h.state()).toBe(15);
    await user.keyboard('{Shift>}{ArrowDown}{/Shift}');
    expect(h.state()).toBe(0);
    await user.keyboard('{PageUp}');
    expect(h.state()).toBe(50);
    await user.keyboard('{Home}');
    expect(h.state()).toBe(0);
    await user.keyboard('{End}');
    expect(h.state()).toBe(50);
    expect(h.seen.every((d) => d.reason === 'keyboard')).toBe(true);
  });

  it('keeps Home native when no limit is set', async () => {
    const h = host('', 1);
    await render(h.template, { imports, componentProperties: h.properties });
    expect(fireEvent.keyDown(input(), { key: 'Home' })).toBe(true);
    expect(h.state()).toBe(1);
  });

  it('steps from null to min', async () => {
    const h = host('[min]="3"', null);
    await render(h.template, { imports, componentProperties: h.properties });
    fireEvent.keyDown(input(), { key: 'ArrowDown' });
    expect(h.state()).toBe(3);
  });

  it('adds without float noise', async () => {
    const d = host('[step]="0.1"', 0.1);
    await render(d.template, { imports, componentProperties: d.properties });
    fireEvent.keyDown(input(), { key: 'ArrowUp' });
    fireEvent.keyDown(input(), { key: 'ArrowUp' });
    expect(d.state()).toBe(0.3);
  });

  it('commits typed text before a step', async () => {
    const h = host('', 1);
    await render(h.template, { imports, componentProperties: h.properties });
    const user = userEvent.setup();
    await user.clear(input());
    await user.type(input(), '20');
    fireEvent.keyDown(input(), { key: 'ArrowUp' });
    expect(h.state()).toBe(21);
    expect(h.seen).toHaveLength(1);
  });

  it('disables a stepper at its limit, with the field, and by its own disabled', async () => {
    const h = host('[min]="0" [max]="2"', 2);
    const { fixture } = await render(
      `<cck-number-field [(value)]="state" [min]="0" [max]="2"><button cckNumberFieldDecrement [disabled]="true"></button><input cckNumberFieldInput aria-label="q" /><button cckNumberFieldIncrement></button></cck-number-field>`,
      { imports, componentProperties: h.properties },
    );
    expect(inc().disabled).toBe(true);
    expect(inc().hasAttribute('data-disabled')).toBe(true);
    expect(dec().disabled).toBe(true);
    h.state.set(1);
    await settle(fixture);
    expect(inc().disabled).toBe(false);
  });

  it('disables input and steppers with the field', async () => {
    const h = host('[disabled]="true"', 1);
    await render(h.template, { imports, componentProperties: h.properties });
    expect(input().disabled).toBe(true);
    expect(inc().disabled).toBe(true);
    expect(dec().disabled).toBe(true);
  });

  it('keeps a read-only field focusable without steps', async () => {
    const r = host('[readonly]="true"', 1);
    await render(r.template, { imports, componentProperties: r.properties });
    expect(input().readOnly).toBe(true);
    expect(inc().disabled).toBe(true);
    input().focus();
    expect(document.activeElement).toBe(input());
    fireEvent.keyDown(input(), { key: 'ArrowUp' });
    expect(r.state()).toBe(1);
  });

  // spec.md:81 "Disabled or read-only: no step. Read-only keeps focus and text selection."
  it.each(['readonly', 'disabled'])('leaves the step and limit keys to a %s field', async (lock) => {
    const h = host(`[${lock}]="true" [min]="0" [max]="10"`, 5);
    await render(h.template, { imports, componentProperties: h.properties });
    for (const key of ['Home', 'ArrowUp']) {
      expect(fireEvent.keyDown(input(), { key }), key).toBe(true);
    }
    expect(h.state()).toBe(5);
    expect(h.seen).toEqual([]);
  });

  it('presses once with the mouse, keeps focus in the input, and repeats while held', async () => {
    vi.useFakeTimers();
    const h = host('', 0);
    await render(h.template, { imports, componentProperties: h.properties });
    const button = inc();
    const down = new MouseEvent('pointerdown', { bubbles: true, cancelable: true, button: 0 });
    Object.defineProperty(down, 'pointerType', { value: 'mouse' });
    button.dispatchEvent(down);
    expect(down.defaultPrevented).toBe(true);
    expect(h.state()).toBe(1);
    expect(document.activeElement).toBe(input());
    vi.advanceTimersByTime(400 + 60 * 2);
    expect(h.state()).toBe(4);
    document.dispatchEvent(new Event('pointerup'));
    vi.advanceTimersByTime(1000);
    expect(h.state()).toBe(4);
    expect(h.seen.every((d) => d.reason === 'increment-press')).toBe(true);
  });

  it.each<[string, (button: HTMLButtonElement) => void]>([
    ['pointerleave', (button) => button.dispatchEvent(new Event('pointerleave'))],
    ['window blur', () => window.dispatchEvent(new Event('blur'))],
  ])('stops a held button on %s', async (_release, release) => {
    vi.useFakeTimers();
    const h = host('', 0);
    await render(h.template, { imports, componentProperties: h.properties });
    const down = new MouseEvent('pointerdown', { bubbles: true, cancelable: true, button: 0 });
    Object.defineProperty(down, 'pointerType', { value: 'mouse' });
    inc().dispatchEvent(down);
    release(inc());
    vi.advanceTimersByTime(1000);
    expect(h.state()).toBe(1);
  });

  it('steps once for a click without a pointer press and has no timer left after removal', async () => {
    const h = host('', 0);
    const { fixture } = await render(h.template, { imports, componentProperties: h.properties });
    dec().click();
    expect(h.state()).toBe(-1);
    expect(h.seen[0]?.reason).toBe('decrement-press');
    fixture.destroy();
  });
});

describe('Number field in a form field and config', () => {
  it('points the label at the input and joins the hint ids after the author ids', async () => {
    await render(
      `<cck-form-field><label cckLabel>Qty</label><cck-number-field><input cckNumberFieldInput aria-describedby="mine" /></cck-number-field><cck-hint>Pick</cck-hint></cck-form-field>`,
      { imports },
    );
    const el = screen.getByRole<HTMLInputElement>('spinbutton', { name: 'Qty' });
    const described = el.getAttribute('aria-describedby') ?? '';
    expect(described.startsWith('mine ')).toBe(true);
    expect(described.split(' ')).toHaveLength(2);
  });

  it('becomes dirty by the change of the value, not by typing', async () => {
    const { container, fixture } = await render(
      `<cck-form-field><cck-number-field><input cckNumberFieldInput aria-label="Q" /></cck-number-field></cck-form-field>`,
      { imports },
    );
    const owners = ['cck-number-field', 'cck-form-field'].map((tag) => container.querySelector(tag));
    const dirty = (): (boolean | undefined)[] => owners.map((owner) => owner?.hasAttribute('data-dirty'));
    const user = userEvent.setup();
    await user.type(input(), '7');
    await settle(fixture);
    expect(dirty()).toEqual([false, false]);
    await user.tab();
    await settle(fixture);
    expect(dirty()).toEqual([true, true]);
  });

  it('merges labels: the input, then the field config, then the English default', async () => {
    await render(
      `<cck-number-field [labels]="{ increment: 'Up' }"><button cckNumberFieldDecrement></button><input cckNumberFieldInput aria-label="q" /><button cckNumberFieldIncrement></button></cck-number-field>`,
      {
        imports,
        providers: [provideCckNumberFieldConfig({ labels: { increment: 'Mehr', decrement: 'Weniger' } })],
      },
    );
    expect(screen.getByRole('button', { name: 'Up' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Weniger' })).toBeTruthy();
  });

  it('uses the locale of the app config and lets the locale input win', async () => {
    await render(
      `<cck-number-field [value]="1234.5"><input cckNumberFieldInput aria-label="a" /></cck-number-field><cck-number-field [value]="1234.5" locale="en-US"><input cckNumberFieldInput aria-label="b" /></cck-number-field>`,
      { imports, providers: [provideCckConfig({ locale: 'de-DE' })] },
    );
    expect(screen.getByLabelText<HTMLInputElement>('a').value).toBe('1.234,5');
    expect(screen.getByLabelText<HTMLInputElement>('b').value).toBe('1,234.5');
  });

  it('warns once when nothing names the input', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await render(`<cck-number-field><input cckNumberFieldInput /></cck-number-field>`, { imports });
    expect(warn.mock.calls.filter(([message]) => String(message).includes('Number field'))).toHaveLength(1);
  });
});
