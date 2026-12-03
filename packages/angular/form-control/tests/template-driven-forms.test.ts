import { Component, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { CckCheckboxImports } from '@cocokits/angular/checkbox';
import { CckCheckboxGroupImports } from '@cocokits/angular/checkbox-group';
import { CckChipListImports } from '@cocokits/angular/chip-list';
import { CckInputImports } from '@cocokits/angular/input';
import { CckRadioImports } from '@cocokits/angular/radio';
import { CckRadioGroupImports } from '@cocokits/angular/radio-group';
import { CckSelectImports } from '@cocokits/angular/select';
import { CckTextareaImports } from '@cocokits/angular/textarea';
import { describe, expect, it } from 'vitest';

const imports = [
  FormsModule,
  ...CckInputImports,
  ...CckTextareaImports,
  ...CckRadioGroupImports,
  ...CckRadioImports,
  ...CckSelectImports,
  ...CckChipListImports,
  ...CckCheckboxGroupImports,
  ...CckCheckboxImports,
];

@Component({
  imports,
  template: `
    <form #f="ngForm">
      <input cckInput name="input" [(ngModel)]="text" required aria-label="Input" />
      <textarea cckTextarea name="textarea" [(ngModel)]="text" required aria-label="Textarea"></textarea>
      <cck-radio-group name="radio" [(ngModel)]="choice" required aria-label="Radio group">
        <cck-radio submitValue="a">A</cck-radio>
      </cck-radio-group>
      <cck-select name="select" [(ngModel)]="choice" required aria-label="Select">
        <cck-select-option value="a">A</cck-select-option>
      </cck-select>
      <cck-chip-list name="chips" [(ngModel)]="list" required aria-label="Chips" />
    </form>
  `,
})
class RequiredHost {
  readonly text = signal('');
  readonly choice = signal<string | null>(null);
  readonly list = signal<readonly string[]>([]);
}

@Component({
  imports,
  template: `
    <form>
      <cck-checkbox-group name="group" [(ngModel)]="picked" aria-label="Group">
        <cck-checkbox submitValue="a">A</cck-checkbox>
      </cck-checkbox-group>
      <cck-chip-list name="chips" [(ngModel)]="tags" aria-label="Chips" />
    </form>
  `,
})
class NullHost {
  // `ngModel` writes `null` before the model has a value.
  picked: readonly string[] | undefined;
  tags: readonly string[] | undefined;
}

describe('Template-driven forms (ngModel)', () => {
  it('turns a `required` control invalid while it is empty and valid with a value', async () => {
    const { fixture } = await render(RequiredHost);
    await fixture.whenStable();
    const form = fixture.debugElement.query((element) => element.name === 'form').injector.get(NgForm);
    for (const name of ['input', 'textarea', 'radio', 'select', 'chips']) {
      expect(form.controls[name].errors, name).toEqual({ required: true });
    }
    fixture.componentInstance.text.set('x');
    fixture.componentInstance.choice.set('a');
    fixture.componentInstance.list.set(['one']);
    await fixture.whenStable();
    for (const name of ['input', 'textarea', 'radio', 'select', 'chips']) {
      expect(form.controls[name].errors, name).toBeNull();
    }
  });

  it('shows the required error of an empty control after the user left it', async () => {
    await render(RequiredHost);
    const input = screen.getByRole('textbox', { name: 'Input' });
    await userEvent.setup().click(input);
    await userEvent.setup().tab();
    expect(input.hasAttribute('data-invalid')).toBe(true);
  });

  it('reads `null` as an empty list in the Checkbox group and the Chip list', async () => {
    const { fixture } = await render(NullHost);
    await fixture.whenStable();
    const user = userEvent.setup();
    await user.click(screen.getByRole('checkbox', { name: 'A' }));
    expect(fixture.componentInstance.picked).toEqual(['a']);
    await user.type(screen.getByRole('textbox'), 'one{Enter}');
    expect(fixture.componentInstance.tags).toEqual(['one']);
  });
});
