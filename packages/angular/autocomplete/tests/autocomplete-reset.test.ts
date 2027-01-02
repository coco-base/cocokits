import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { FormField, form, required } from '@angular/forms/signals';
import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckAutocompleteImports } from '../index';
import { gone, input, must } from './helpers';
import { stubOverlayApis } from './overlay-stubs';

const OPTIONS = `<cck-autocomplete-option value="Cake">Cake</cck-autocomplete-option>
  <cck-autocomplete-option value="Pizza">Pizza</cck-autocomplete-option>`;
const PANEL = `<cck-autocomplete #auto="cckAutocomplete" requireSelection>${OPTIONS}</cck-autocomplete>`;

@Component({
  imports: [...CckAutocompleteImports],
  template: `<form><input [cckAutocomplete]="auto" aria-label="Dish" [(value)]="dish" />${PANEL}</form>`,
})
class NativeHost {
  readonly dish = signal<string | null>('');
}

@Component({
  imports: [...CckAutocompleteImports, ReactiveFormsModule],
  template: `<form [formGroup]="group">
    <input [cckAutocomplete]="auto" aria-label="Dish" formControlName="dish" />${PANEL}
  </form>`,
})
class ReactiveHost {
  readonly group = new FormGroup({ dish: new FormControl<string | null>(null) });
}

@Component({
  imports: [...CckAutocompleteImports, FormField],
  template: `<form><input [cckAutocomplete]="auto" aria-label="Dish" [formField]="order.dish" />${PANEL}</form>`,
})
class SignalHost {
  readonly model = signal<{ dish: string | null }>({ dish: '' });
  readonly order = form(this.model, (path) => {
    required(path.dish);
  });
}

/** Types a text that is no option and leaves the field: the text stays. */
async function leaveWith(text: string): Promise<void> {
  const user = userEvent.setup();
  await user.click(input());
  await user.keyboard(text);
  await user.tab();
  await gone();
  expect(input().value).toBe(text);
}
const shows = (text: string): Promise<void> =>
  vi.waitFor(() => {
    expect(input().value).toBe(text);
  });

describe('Autocomplete reset after a text that is no option', () => {
  beforeEach(() => {
    stubOverlayApis();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('empties the text on a native reset', async () => {
    const { container } = await render(NativeHost);
    await leaveWith('xyz');
    must(container.querySelector('form')).reset();
    await shows('');
  });

  it('empties the text on a reset of a reactive form', async () => {
    const { fixture } = await render(ReactiveHost);
    await leaveWith('xyz');
    fixture.componentInstance.group.reset();
    await shows('');
  });

  it('shows the text of the value a reactive form resets to', async () => {
    const { fixture } = await render(ReactiveHost);
    await leaveWith('xyz');
    fixture.componentInstance.group.reset({ dish: 'Cake' });
    await shows('Cake');
  });

  it('empties the text on a reset of a Signal Forms field', async () => {
    const { fixture } = await render(SignalHost);
    await leaveWith('xyz');
    fixture.componentInstance.order().reset({ dish: '' });
    await shows('');
  });

  it('empties the text when a Signal Forms field is reset and its value is the same', async () => {
    const { fixture } = await render(SignalHost);
    await leaveWith('xyz');
    fixture.componentInstance.model.set({ dish: '' });
    fixture.componentInstance.order().reset();
    await shows('');
  });
});
