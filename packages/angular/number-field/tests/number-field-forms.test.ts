import { Component, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FormField, FormRoot, form, max, min, required } from '@angular/forms/signals';
import { fireEvent, render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CckNumberFieldImports, type NumberFieldChangeDetails } from '../index';

const input = (): HTMLInputElement => screen.getByRole<HTMLInputElement>('spinbutton');
const nextTask = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));
const hidden = (container: Element): HTMLInputElement[] =>
  Array.from(container.querySelectorAll<HTMLInputElement>('input[aria-hidden="true"]'));

/** A submit handler that cancels the submit, as Angular and the forms libraries do. */
const onSubmit = (): ReturnType<typeof vi.fn> =>
  vi.fn((event: SubmitEvent) => {
    event.preventDefault();
  });
const dataOf = (handler: ReturnType<typeof vi.fn>): FormData =>
  new FormData((handler.mock.calls[0]?.[0] as SubmitEvent).target as HTMLFormElement);
const must = <T>(value: T | null | undefined): T => {
  if (value === null || value === undefined) throw new Error('Expected a value.');
  return value;
};

const imports = [...CckNumberFieldImports];
const part = `<input cckNumberFieldInput aria-label="Quantity" />`;

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Number field in a real form', () => {
  const template = (attrs = ''): string =>
    `<form (submit)="handler($event)"><cck-number-field name="quantity" ${attrs}>${part}</cck-number-field><button type="submit">Send</button></form>`;

  it('sends the raw number under the name, and nothing from the visible input', async () => {
    const handler = onSubmit();
    const { container } = await render(
      template(`locale="en-US" [formatOptions]="{ style: 'currency', currency: 'EUR' }" [value]="1234.5"`),
      { imports, componentProperties: { handler } },
    );
    expect(input().value).toBe('\u20AC1,234.50');
    container.querySelector('form')?.requestSubmit();
    const data = dataOf(handler);
    expect(data.get('quantity')).toBe('1234.5');
    expect([...data.keys()]).toEqual(['quantity']);
    expect(input().hasAttribute('name')).toBe(false);
  });

  it('sends an empty text for null', async () => {
    const handler = onSubmit();
    const { container } = await render(template(), { imports, componentProperties: { handler } });
    container.querySelector('form')?.requestSubmit();
    expect(dataOf(handler).get('quantity')).toBe('');
  });

  it('submits the typed number on Enter in a form with a submit button', async () => {
    const handler = onSubmit();
    await render(template(), { imports, componentProperties: { handler } });
    const user = userEvent.setup();
    await user.type(input(), '7{Enter}');
    expect(handler).toHaveBeenCalledTimes(1);
    expect(dataOf(handler).get('quantity')).toBe('7');
  });

  it('renders no hidden input without a name', async () => {
    const { container } = await render(`<cck-number-field>${part}</cck-number-field>`, { imports });
    expect(hidden(container)).toHaveLength(0);
  });

  it('blocks a required empty submit and focuses the visible input', async () => {
    const { container } = await render(
      `<form ngNativeValidate><cck-number-field name="q" required>${part}</cck-number-field><button type="submit">Send</button></form>`,
      { imports },
    );
    const form = must(container.querySelector('form'));
    expect(form.checkValidity()).toBe(false);
    form.requestSubmit();
    await waitFor(() => {
      expect(input().getAttribute('aria-invalid')).toBe('true');
    });
    await nextTask();
    expect(document.activeElement).toBe(input());
    expect(input().getAttribute('aria-required')).toBe('true');
  });

  it('restores the value at mount on reset and reports form-reset', async () => {
    const value = signal<number | null>(5);
    const seen: NumberFieldChangeDetails[] = [];
    const handler = onSubmit();
    const { container, fixture } = await render(
      template('[(value)]="value" (valueChangeDetails)="seen.push($event)"'),
      { imports, componentProperties: { value, seen, handler } },
    );
    const user = userEvent.setup();
    await user.clear(input());
    await user.type(input(), '9');
    await user.tab();
    expect(value()).toBe(9);
    seen.length = 0;
    must(container.querySelector('form')).reset();
    await nextTask();
    await fixture.whenStable();
    expect(value()).toBe(5);
    expect(input().value).toBe('5');
    expect(seen).toHaveLength(1);
    expect(seen[0]).toMatchObject({ value: 5, reason: 'form-reset' });
    expect(hidden(container)[0]?.value).toBe('5');
  });

  it('reports nothing on a reset that changes nothing, and still puts the text back', async () => {
    const value = signal<number | null>(5);
    const seen: NumberFieldChangeDetails[] = [];
    const { container, fixture } = await render(
      `<form><cck-number-field [(value)]="value" (valueChangeDetails)="seen.push($event)">${part}</cck-number-field></form>`,
      { imports, componentProperties: { value, seen } },
    );
    await userEvent.setup().type(input(), '1');
    expect(input().value).toBe('51');
    must(container.querySelector('form')).reset();
    await nextTask();
    await fixture.whenStable();
    expect(seen).toEqual([]);
    expect(value()).toBe(5);
    expect(input().value).toBe('5');
  });

  it('resets a field without a name', async () => {
    const value = signal<number | null>(5);
    const { container, fixture } = await render(
      `<form><cck-number-field [(value)]="value">${part}</cck-number-field></form>`,
      { imports, componentProperties: { value } },
    );
    await userEvent.setup().type(input(), '1{Enter}');
    expect(value()).toBe(51);
    must(container.querySelector('form')).reset();
    await nextTask();
    await fixture.whenStable();
    expect(value()).toBe(5);
    expect(input().value).toBe('5');
  });

  it('is disabled by a disabling fieldset', async () => {
    const handler = onSubmit();
    const { container } = await render(
      `<form (submit)="handler($event)"><fieldset disabled><cck-number-field name="q" [value]="1"><button cckNumberFieldIncrement></button>${part}</cck-number-field></fieldset></form>`,
      { imports, componentProperties: { handler } },
    );
    container.querySelector('form')?.requestSubmit();
    expect(dataOf(handler).has('q')).toBe(false);
    await waitFor(() => {
      expect(input().disabled).toBe(true);
    });
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Increase' }).disabled).toBe(true);
  });

  it.each([['name="q"'], ['']])('belongs to the form of the form attribute (%s)', async (attrs) => {
    const handler = onSubmit();
    const value = signal<number | null>(3);
    const { container, fixture } = await render(
      `<form id="f" (submit)="handler($event)"></form><cck-number-field form="f" ${attrs} [(value)]="value">${part}</cck-number-field>`,
      { imports, componentProperties: { handler, value } },
    );
    expect(input().form?.id).toBe('f');
    await userEvent.setup().type(input(), '1{Tab}');
    expect(value()).toBe(31);
    const form = must(container.querySelector('form'));
    form.requestSubmit();
    await fixture.whenStable();
    expect(container.querySelector('cck-number-field')?.hasAttribute('data-submitted')).toBe(true);
    form.reset();
    await nextTask();
    await fixture.whenStable();
    expect(value()).toBe(3);
  });
});

/** A Signal Forms form with `min()` and `max()` rules. */
@Component({
  imports: [FormField, FormRoot, CckNumberFieldImports],
  template: `
    <form [formRoot]="f">
      <cck-number-field [formField]="f.quantity">
        <button cckNumberFieldDecrement></button>
        <input cckNumberFieldInput aria-label="Quantity" />
        <button cckNumberFieldIncrement></button>
      </cck-number-field>
      <button type="submit">Send</button>
    </form>
  `,
})
class SignalHost {
  readonly state = signal<{ quantity: number | null }>({ quantity: 2 });
  readonly f = form(this.state, (path) => {
    required(path.quantity);
    min(path.quantity, 1);
    max(path.quantity, 3);
  });
}

describe('Number field with Signal Forms [formField]', () => {
  it('reads and writes number | null, and binds the min() and max() rules', async () => {
    const { fixture } = await render(SignalHost);
    const host = fixture.componentInstance;
    const user = userEvent.setup();
    expect(input().value).toBe('2');
    expect(input().getAttribute('aria-valuemin')).toBe('1');
    expect(input().getAttribute('aria-valuemax')).toBe('3');
    await user.click(input());
    await user.keyboard('{ArrowUp}');
    expect(host.state().quantity).toBe(3);
    await fixture.whenStable();
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Increase' }).disabled).toBe(true);
    expect(host.f.quantity().dirty()).toBe(true);
    await user.tab();
    await fixture.whenStable();
    expect(host.f.quantity().touched()).toBe(true);
    host.state.set({ quantity: 1 });
    await fixture.whenStable();
    expect(input().value).toBe('1');
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Decrease' }).disabled).toBe(true);
  });
});

@Component({
  imports: [ReactiveFormsModule, CckNumberFieldImports],
  template: `<cck-number-field [formControl]="control"><input cckNumberFieldInput aria-label="Q" /></cck-number-field>`,
})
class ReactiveHost {
  readonly control = new FormControl<number | null>(4);
}

@Component({
  imports: [FormsModule, CckNumberFieldImports],
  template: `<cck-number-field name="q" [(ngModel)]="model"
    ><input cckNumberFieldInput aria-label="Q"
  /></cck-number-field>`,
})
class TemplateHost {
  model: number | null = 6;
}

describe('Number field with the other forms libraries', () => {
  it('reads and writes through formControl', async () => {
    const { fixture } = await render(ReactiveHost);
    await fixture.whenStable();
    expect(input().value).toBe('4');
    await userEvent.setup().type(input(), '2{Tab}');
    expect(fixture.componentInstance.control.value).toBe(42);
    expect(fixture.componentInstance.control.touched).toBe(true);
    fixture.componentInstance.control.setValue(8);
    await fixture.whenStable();
    expect(input().value).toBe('8');
  });

  it('reads and writes through ngModel', async () => {
    const { fixture } = await render(TemplateHost);
    await fixture.whenStable();
    expect(input().value).toBe('6');
    await userEvent.setup().type(input(), '1{Tab}');
    expect(fixture.componentInstance.model).toBe(61);
  });
});

describe('Number field Enter', () => {
  it('does not cancel Enter', async () => {
    await render(`<cck-number-field>${part}</cck-number-field>`, { imports });
    expect(fireEvent.keyDown(input(), { key: 'Enter' })).toBe(true);
  });
});
