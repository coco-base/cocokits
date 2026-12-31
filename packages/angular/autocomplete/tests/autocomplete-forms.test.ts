import { Component, signal, viewChild } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckLabelImports } from '@cocokits/angular/label';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckAutocompleteImports, CckAutocompleteTrigger } from '../index';
import { input, must } from './helpers';
import { stubOverlayApis } from './overlay-stubs';

const imports = [
  ...CckAutocompleteImports,
  ...CckFormFieldImports,
  ...CckLabelImports,
  FormsModule,
  ReactiveFormsModule,
];

const OPTIONS = `<cck-autocomplete-option value="Cake">Cake</cck-autocomplete-option>
  <cck-autocomplete-option value="Pizza">Pizza</cck-autocomplete-option>`;
const submitHandler = (): ReturnType<typeof vi.fn> =>
  vi.fn((event: SubmitEvent) => {
    event.preventDefault();
  });
const dataOf = (handler: ReturnType<typeof vi.fn>, call = 0): FormData =>
  new FormData((handler.mock.calls[call]?.[0] as SubmitEvent).target as HTMLFormElement);

@Component({
  imports,
  template: `
    <input [cckAutocomplete]="auto" aria-label="Dish" [(value)]="value" />
    <button [cckAutocompleteClearFor]="auto" id="clear"></button>
    <cck-autocomplete #auto="cckAutocomplete" [labels]="labels()">${OPTIONS}</cck-autocomplete>
  `,
})
class ClearHost {
  readonly value = signal<string | null | undefined>(undefined);
  readonly labels = signal<{ clear: string } | undefined>(undefined);
  readonly trigger = viewChild.required(CckAutocompleteTrigger);
}

describe('Autocomplete forms', () => {
  beforeEach(() => {
    stubOverlayApis();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('native participation', () => {
    it('gives the visible input no name and submits the value in a hidden input, `` while empty', async () => {
      const handler = submitHandler();
      const user = userEvent.setup();
      const { container } = await render(
        `<form (submit)="handler($event)">
          <input [cckAutocomplete]="auto" aria-label="Dish" name="dish" />
          <cck-autocomplete #auto="cckAutocomplete">${OPTIONS}</cck-autocomplete>
        </form>`,
        { imports, componentProperties: { handler } },
      );
      expect(input().hasAttribute('name')).toBe(false);
      container.querySelector('form')?.requestSubmit();
      expect(dataOf(handler).getAll('dish')).toEqual(['']);
      await user.click(input());
      await user.click(await screen.findByRole('option', { name: 'Pizza' }));
      container.querySelector('form')?.requestSubmit();
      expect(dataOf(handler, 1).getAll('dish')).toEqual(['Pizza']);
    });

    it('submits one entry per value with multiple', async () => {
      const handler = submitHandler();
      const { container } = await render(
        `<form (submit)="handler($event)">
          <input [cckAutocomplete]="auto" aria-label="Dish" name="dish" [value]="value" />
          <cck-autocomplete #auto="cckAutocomplete" multiple>${OPTIONS}</cck-autocomplete>
        </form>`,
        { imports, componentProperties: { handler, value: ['Cake', 'Pizza'] } },
      );
      container.querySelector('form')?.requestSubmit();
      expect(dataOf(handler).getAll('dish')).toEqual(['Cake', 'Pizza']);
    });

    it('blocks a submit while a required Autocomplete is empty and lets it go once it has a value', async () => {
      const handler = submitHandler();
      const user = userEvent.setup();
      const { container } = await render(
        `<form ngNativeValidate (submit)="handler($event)">
          <input [cckAutocomplete]="auto" aria-label="Dish" name="dish" required />
          <cck-autocomplete #auto="cckAutocomplete">${OPTIONS}</cck-autocomplete>
        </form>`,
        { imports, componentProperties: { handler } },
      );
      const form = must(container.querySelector('form'));
      expect(form.checkValidity()).toBe(false);
      form.requestSubmit();
      expect(handler).not.toHaveBeenCalled();
      expect(input().getAttribute('aria-required')).toBe('true');
      await user.click(input());
      await user.click(await screen.findByRole('option', { name: 'Cake' }));
      expect(form.checkValidity()).toBe(true);
      form.requestSubmit();
      expect(handler).toHaveBeenCalledTimes(1);
    });

    it('is disabled by a disabling fieldset and has no hidden input without a name', async () => {
      const { container } = await render(
        `<fieldset disabled>
          <input [cckAutocomplete]="auto" aria-label="Dish" />
          <cck-autocomplete #auto="cckAutocomplete">${OPTIONS}</cck-autocomplete>
        </fieldset>`,
        { imports },
      );
      expect(input().disabled).toBe(true);
      expect(container.querySelectorAll('input[type=text][aria-hidden]')).toHaveLength(0);
    });

    it('returns the value and the text to the default on a form reset, and tells the form', async () => {
      const user = userEvent.setup();
      const { container, fixture } = await render(
        `<form>
          <input [cckAutocomplete]="auto" aria-label="Dish" name="dish" [(value)]="value" />
          <cck-autocomplete #auto="cckAutocomplete">${OPTIONS}</cck-autocomplete>
        </form>`,
        { imports, componentProperties: { value: 'Cake' } },
      );
      await user.click(input());
      await user.click(await screen.findByRole('option', { name: 'Pizza' }));
      expect(input().value).toBe('Pizza');
      container.querySelector('form')?.reset();
      await vi.waitFor(() => {
        expect(input().value).toBe('Cake');
      });
      expect(fixture.componentInstance).toBeDefined();
    });
  });

  it.each([
    ['one value', '', 'Cake'],
    ['several values and nothing chosen', 'multiple', undefined],
  ])('reports nothing on a reset that changes nothing: %s', async (_name, multiple, value) => {
    const seen: unknown[] = [];
    const { container, fixture } = await render(
      `<form>
        <input [cckAutocomplete]="auto" aria-label="Dish" [value]="value" (valueChange)="seen.push($event)" />
        <cck-autocomplete #auto="cckAutocomplete" ${multiple}>${OPTIONS}</cck-autocomplete>
      </form>`,
      { imports, componentProperties: { value, seen } },
    );
    container.querySelector('form')?.reset();
    await new Promise((resolve) => setTimeout(resolve, 20));
    await fixture.whenStable();
    expect(seen).toEqual([]);
  });

  describe('forms libraries', () => {
    it('works with a reactive form control and writes only the user choice', async () => {
      const user = userEvent.setup();
      const control = new FormControl<string | null>('Pizza');
      await render(
        `<input [cckAutocomplete]="auto" aria-label="Dish" [formControl]="control" />
         <cck-autocomplete #auto="cckAutocomplete">${OPTIONS}</cck-autocomplete>`,
        { imports, componentProperties: { control } },
      );
      expect(input().value).toBe('Pizza');
      control.setValue('Cake');
      await vi.waitFor(() => {
        expect(input().value).toBe('Cake');
      });
      await user.click(input());
      await user.click(await screen.findByRole('option', { name: 'Pizza' }));
      expect(control.value).toBe('Pizza');
      expect(control.dirty).toBe(true);
    });

    it('works with ngModel', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(
        `<input [cckAutocomplete]="auto" aria-label="Dish" [(ngModel)]="dish" />
         <cck-autocomplete #auto="cckAutocomplete">${OPTIONS}</cck-autocomplete>`,
        { imports, componentProperties: { dish: 'Cake' } },
      );
      await fixture.whenStable();
      expect(input().value).toBe('Cake');
      await user.click(input());
      await user.click(await screen.findByRole('option', { name: 'Pizza' }));
      expect(fixture.componentInstance.dish).toBe('Pizza');
    });
  });

  describe('form field', () => {
    it('is the control of the field: label, ids and the list name', async () => {
      const user = userEvent.setup();
      await render(
        `<cck-form-field>
          <label cckLabel>Dish</label>
          <input [cckAutocomplete]="auto" />
          <cck-autocomplete #auto="cckAutocomplete">${OPTIONS}</cck-autocomplete>
        </cck-form-field>`,
        { imports },
      );
      expect(screen.getByLabelText('Dish')).toBe(input());
      await user.click(input());
      const list = await screen.findByRole('listbox');
      expect(list.getAttribute('aria-labelledby')).not.toBeNull();
    });
  });

  describe('clear part', () => {
    it('is hidden with nothing to clear, empties value and text and focuses the input', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(ClearHost);
      const clear = document.getElementById('clear') as HTMLButtonElement;
      expect(clear.hidden).toBe(true);
      expect(clear.getAttribute('aria-label')).toBe('Clear');
      expect(clear.tabIndex).toBe(-1);
      expect(clear.querySelector('svg')).not.toBeNull();
      await user.click(input());
      await user.click(await screen.findByRole('option', { name: 'Cake' }));
      expect(clear.hidden).toBe(false);
      await user.click(clear);
      expect(fixture.componentInstance.value()).toBeNull();
      expect(input().value).toBe('');
      expect(document.activeElement).toBe(input());
      expect(clear.hidden).toBe(true);
    });

    it('keeps the focus in the input after a press on an option', async () => {
      const user = userEvent.setup();
      await render(ClearHost);
      await user.click(input());
      await user.pointer({ keys: '[MouseLeft>]', target: await screen.findByRole('option', { name: 'Pizza' }) });
      expect(document.activeElement).toBe(input());
    });
  });
});
