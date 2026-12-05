import { Component, type Type } from '@angular/core';
import { FormControl, FormGroup, FormsModule, NgForm, ReactiveFormsModule, Validators } from '@angular/forms';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { CckFieldErrorImports } from '@cocokits/angular/field-error';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckInputImports } from '@cocokits/angular/input';
import { CckLabelImports } from '@cocokits/angular/label';
import { describe, expect, it } from 'vitest';

const imports = [
  FormsModule,
  ReactiveFormsModule,
  ...CckInputImports,
  ...CckFormFieldImports,
  ...CckLabelImports,
  ...CckFieldErrorImports,
];

/** What the story compiler prints for a form whose submit handler resets the form. */
@Component({
  imports,
  template: `
    <form [formGroup]="join" (ngSubmit)="join.markAllAsTouched(); join.valid && save()">
      <cck-form-field>
        <label cckLabel>Email</label>
        <cck-field-error>Enter an email address.</cck-field-error>
        <input cckInput formControlName="email" aria-label="Email" />
      </cck-form-field>
      <button type="submit">send</button>
      <button type="button" (click)="clear()">clear</button>
    </form>
  `,
})
class Reactive {
  protected readonly join = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [(control) => Validators.required(control), (control) => Validators.email(control)],
    }),
  });
  runs = 0;

  protected save(): void {
    this.join.reset({ email: '' });
    this.runs += 1;
  }

  protected clear(): void {
    this.join.reset({ email: '' });
  }
}

@Component({
  imports,
  template: `
    <form #join="ngForm" (ngSubmit)="save(join)">
      <cck-form-field>
        <label cckLabel>Email</label>
        <input cckInput name="email" [(ngModel)]="email" required aria-label="Email" />
        <cck-field-error>Enter an email address.</cck-field-error>
      </cck-form-field>
      <button type="submit">send</button>
      <button type="button" (click)="clear(join)">clear</button>
    </form>
  `,
})
class Template {
  email = '';
  runs = 0;

  protected save(form: NgForm): void {
    form.form.markAllAsTouched();
    if (!form.valid) return;
    form.resetForm({ email: '' });
    this.runs += 1;
  }

  protected clear(form: NgForm): void {
    form.resetForm({ email: '' });
  }
}

const error = (container: Element): string => container.querySelector('cck-field-error')?.textContent.trim() ?? '';

const hosts: [string, Type<{ runs: number }>][] = [
  ['reactive', Reactive],
  ['template', Template],
];

describe.each(hosts)('%s form that resets inside the submit handler', (_mode, host) => {
  it('shows no error after a valid submit', async () => {
    const user = userEvent.setup();
    const { container, fixture } = await render(host);
    await user.type(screen.getByRole('textbox', { name: 'Email' }), 'a@b.co');
    await user.click(screen.getByRole('button', { name: 'send' }));
    expect(fixture.componentInstance.runs).toBe(1);
    expect(container.querySelector('cck-form-field')?.hasAttribute('data-submitted')).toBe(false);
    expect(error(container)).toBe('');
  });

  it('clears the error of an invalid submit on Reset', async () => {
    const user = userEvent.setup();
    const { container } = await render(host);
    await user.click(screen.getByRole('button', { name: 'send' }));
    expect(error(container)).toBe('Enter an email address.');
    await user.click(screen.getByRole('button', { name: 'clear' }));
    expect(container.querySelector('cck-form-field')?.hasAttribute('data-submitted')).toBe(false);
    expect(error(container)).toBe('');
  });

  it('is not touched after a blur and a reset in the same turn, before any render', async () => {
    const { container, fixture } = await render(host);
    // A click on a button blurs the field and then runs its handler in one turn; no render runs in between.
    screen.getByRole('textbox', { name: 'Email' }).dispatchEvent(new FocusEvent('blur'));
    screen.getByRole('button', { name: 'clear' }).click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(container.querySelector('cck-form-field')?.hasAttribute('data-touched')).toBe(false);
    expect(error(container)).toBe('');
  });
});
