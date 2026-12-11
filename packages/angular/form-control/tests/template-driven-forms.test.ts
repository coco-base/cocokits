import { Component, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { CckCheckboxImports } from '@cocokits/angular/checkbox';
import { CckCheckboxGroupImports } from '@cocokits/angular/checkbox-group';
import { CckChipListImports } from '@cocokits/angular/chip-list';
import { CckDateFieldImports } from '@cocokits/angular/date-field';
import { CckDatePickerImports } from '@cocokits/angular/date-picker';
import { CckInputImports } from '@cocokits/angular/input';
import { CckNumberFieldImports } from '@cocokits/angular/number-field';
import { CckRadioImports } from '@cocokits/angular/radio';
import { CckRadioGroupImports } from '@cocokits/angular/radio-group';
import { CckSelectImports } from '@cocokits/angular/select';
import { CckSliderImports } from '@cocokits/angular/slider';
import { CckTextareaImports } from '@cocokits/angular/textarea';
import { CckTimeFieldImports } from '@cocokits/angular/time-field';
import { CckTimePickerImports } from '@cocokits/angular/time-picker';
import { describe, expect, it } from 'vitest';

const imports = [
  FormsModule,
  ...CckInputImports,
  ...CckTextareaImports,
  ...CckRadioGroupImports,
  ...CckRadioImports,
  ...CckSelectImports,
  ...CckSliderImports,
  ...CckChipListImports,
  ...CckDateFieldImports,
  ...CckDatePickerImports,
  ...CckTimeFieldImports,
  ...CckTimePickerImports,
  ...CckNumberFieldImports,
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
      <cck-date-field name="day" [(ngModel)]="day" required aria-label="Day" />
      <cck-date-picker name="visit" [(ngModel)]="visit" required aria-label="Visit" />
      <cck-date-range-picker name="trip" [(ngModel)]="trip" required aria-label="Trip" />
      <cck-time-field name="time" [(ngModel)]="day" required aria-label="Time" />
      <cck-time-picker name="pick" [(ngModel)]="day" required aria-label="Pick" />
      <cck-number-field name="number" [(ngModel)]="amount" required>
        <input cckNumberFieldInput aria-label="Number" />
      </cck-number-field>
    </form>
  `,
})
class RequiredHost {
  readonly text = signal('');
  readonly choice = signal<string | null>(null);
  readonly list = signal<readonly string[]>([]);
  readonly day = signal<Date | null>(null);
  readonly visit = signal<Date | null>(null);
  readonly trip = signal<{ start: Date; end: Date } | null>(null);
  readonly amount = signal<number | null>(null);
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

@Component({
  imports,
  template: `
    <form #f="ngForm">
      <input cckInput name="input" ngModel [required]="flag()" aria-label="Input" />
      <textarea cckTextarea name="textarea" ngModel [required]="flag()" aria-label="Textarea"></textarea>
      <cck-radio-group name="radio" ngModel [required]="flag()" aria-label="Radio group">
        <cck-radio submitValue="a">A</cck-radio>
      </cck-radio-group>
      <cck-select name="select" ngModel [required]="flag()" aria-label="Select">
        <cck-select-option value="a">A</cck-select-option>
      </cck-select>
      <cck-chip-list name="chips" [ngModel]="[]" [required]="flag()" aria-label="Chips" />
      <cck-date-field name="day" [ngModel]="null" [required]="flag()" aria-label="Day" />
      <cck-date-picker name="visit" [ngModel]="null" [required]="flag()" aria-label="Visit" />
      <cck-date-range-picker name="trip" [ngModel]="null" [required]="flag()" aria-label="Trip" />
      <cck-time-field name="time" [ngModel]="null" [required]="flag()" aria-label="Time" />
      <cck-time-picker name="pick" [ngModel]="null" [required]="flag()" aria-label="Pick" />
      <cck-number-field name="number" [ngModel]="null" [required]="flag()">
        <input cckNumberFieldInput aria-label="Number" />
      </cck-number-field>
      <cck-checkbox-group name="group" [ngModel]="[]" [required]="flag()" aria-label="Group">
        <cck-checkbox submitValue="a">A</cck-checkbox>
      </cck-checkbox-group>
    </form>
  `,
})
class ToggledRequiredHost {
  readonly flag = signal(false);
}

describe('Template-driven forms (ngModel)', () => {
  it.each(['input', 'textarea', 'radio', 'select', 'chips', 'group', 'day', 'visit', 'trip', 'time', 'pick', 'number'])(
    'validates again when `required` of %s changes and the value does not',
    async (name) => {
      const { fixture } = await render(ToggledRequiredHost);
      await fixture.whenStable();
      const form = fixture.debugElement.query((element) => element.name === 'form').injector.get(NgForm);
      expect(form.controls[name].errors, 'off').toBeNull();
      fixture.componentInstance.flag.set(true);
      await fixture.whenStable();
      expect(form.controls[name].errors, 'on').toEqual({ required: true });
      fixture.componentInstance.flag.set(false);
      await fixture.whenStable();
      expect(form.controls[name].errors, 'off again').toBeNull();
    },
  );

  it('turns a `required` control invalid while it is empty and valid with a value', async () => {
    const { fixture } = await render(RequiredHost);
    await fixture.whenStable();
    const form = fixture.debugElement.query((element) => element.name === 'form').injector.get(NgForm);
    for (const name of [
      'input',
      'textarea',
      'radio',
      'select',
      'chips',
      'day',
      'visit',
      'trip',
      'time',
      'pick',
      'number',
    ]) {
      expect(form.controls[name].errors, name).toEqual({ required: true });
    }
    fixture.componentInstance.text.set('x');
    fixture.componentInstance.choice.set('a');
    fixture.componentInstance.list.set(['one']);
    fixture.componentInstance.day.set(new Date(2026, 11, 5));
    fixture.componentInstance.visit.set(new Date(2026, 11, 5));
    fixture.componentInstance.trip.set({ start: new Date(2026, 11, 5), end: new Date(2026, 11, 12) });
    fixture.componentInstance.amount.set(3);
    await fixture.whenStable();
    for (const name of ['input', 'textarea', 'radio', 'select', 'chips', 'day', 'visit', 'trip', 'time', 'number']) {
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

  it('binds a Slider with a number and a pair through ngModel, and `required` sees an empty value', async () => {
    @Component({
      imports,
      template: `
        <form #f="ngForm">
          <cck-slider name="one" [(ngModel)]="one" required aria-label="One"><input cckSliderThumb /></cck-slider>
          <cck-slider name="two" [(ngModel)]="two" aria-label="Two">
            <input cckSliderStartThumb />
            <input cckSliderEndThumb />
          </cck-slider>
        </form>
      `,
    })
    class SliderHost {
      readonly one = signal<number | null>(null);
      readonly two = signal<[number, number]>([10, 20]);
    }
    const { fixture } = await render(SliderHost);
    await fixture.whenStable();
    const form = fixture.debugElement.query((element) => element.name === 'form').injector.get(NgForm);
    expect(form.controls.one.errors).toEqual({ required: true });
    expect(screen.getAllByRole<HTMLInputElement>('slider').map((input) => input.value)).toEqual(['0', '10', '20']);
    fixture.componentInstance.one.set(30);
    fixture.componentInstance.two.set([5, 6]);
    await fixture.whenStable();
    expect(form.controls.one.errors).toBeNull();
    expect(screen.getAllByRole<HTMLInputElement>('slider').map((input) => input.value)).toEqual(['30', '5', '6']);
  });
});
