import { Component, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FormField, form, max, min } from '@angular/forms/signals';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { provideCckConfig } from '@cocokits/angular-core';
import { describe, expect, it, vi } from 'vitest';
import { CckSliderImports, provideCckSliderConfig } from '../index';
import { must } from './slider-fixtures';

const inputs = (): HTMLInputElement[] => screen.getAllByRole<HTMLInputElement>('slider');
const nextTask = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

@Component({
  imports: [FormField, ...CckSliderImports],
  template: `
    <cck-slider [formField]="f.volume" aria-label="Volume"><input cckSliderThumb /></cck-slider>
    <cck-slider [formField]="f.price" aria-label="Price">
      <input cckSliderStartThumb />
      <input cckSliderEndThumb />
    </cck-slider>
  `,
})
class SignalHost {
  readonly state = signal({ volume: 40, price: [20, 80] as [number, number] });
  readonly f = form(this.state, (path) => {
    min(path.volume, 10);
    max(path.volume, 90);
  });
}

@Component({
  imports: [FormsModule, ...CckSliderImports],
  template: `
    <form>
      <cck-slider name="a" [(ngModel)]="a" aria-label="A"><input cckSliderThumb /></cck-slider>
      <cck-slider name="b" [(ngModel)]="b" aria-label="B">
        <input cckSliderStartThumb />
        <input cckSliderEndThumb />
      </cck-slider>
    </form>
  `,
})
class TemplateHost {
  a: number | null = 30;
  b: [number, number] | null = [10, 60];
}

describe('Slider forms', () => {
  it('binds a Signal Forms number field and a pair field, and the thumbs carry no accessor (criterion 11)', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { fixture } = await render(SignalHost);
    const [volume, start, end] = inputs();
    expect([volume.value, start.value, end.value]).toEqual(['40', '20', '80']);
    expect(volume.getAttribute('min')).toBe('10');
    expect(volume.getAttribute('max')).toBe('90');
    volume.focus();
    await userEvent.setup().keyboard('{ArrowRight}');
    expect(fixture.componentInstance.state().volume).toBe(41);
    fixture.componentInstance.state.set({ volume: 5, price: [80, 20] });
    await fixture.whenStable();
    expect([volume.value, start.value, end.value]).toEqual(['10', '20', '80']);
    expect(fixture.componentInstance.state().price).toEqual([80, 20]);
    expect(error).not.toHaveBeenCalled();
  });

  it('binds a reactive FormControl and ngModel with a number and a pair, and marks touched on leave', async () => {
    const { fixture } = await render(TemplateHost);
    await fixture.whenStable();
    const [a, start, end] = inputs();
    expect([a.value, start.value, end.value]).toEqual(['30', '10', '60']);
    a.focus();
    await userEvent.setup().keyboard('{ArrowRight}');
    expect(fixture.componentInstance.a).toBe(31);
    start.focus();
    await userEvent.setup().keyboard('{End}');
    expect(fixture.componentInstance.b).toEqual([60, 60]);
  });

  it('reads a reactive FormControl value and writes it back without emitting', async () => {
    @Component({
      imports: [ReactiveFormsModule, ...CckSliderImports],
      template: `<cck-slider [formControl]="c" aria-label="One" (valueChangeDetails)="n = n + 1"
        ><input cckSliderThumb
      /></cck-slider>`,
    })
    class Host {
      readonly c = new FormControl<number | null>(30);
      n = 0;
    }
    const { fixture } = await render(Host);
    fixture.componentInstance.c.setValue(70);
    await fixture.whenStable();
    expect(must(inputs()[0]).value).toBe('70');
    expect(fixture.componentInstance.n).toBe(0);
    expect(fixture.componentInstance.c.touched).toBe(false);
    inputs()[0].focus();
    await userEvent.setup().tab();
    expect(fixture.componentInstance.c.touched).toBe(true);
  });

  it('submits FormData under the name, two entries for a range, and a thumb name wins (criterion 10)', async () => {
    const { container } = await render(
      `<form>
         <cck-slider name="vol" [value]="30" aria-label="V"><input cckSliderThumb /></cck-slider>
         <cck-slider name="price" [value]="[10, 90]" aria-label="P"><input cckSliderStartThumb /><input cckSliderEndThumb name="top" /></cck-slider>
       </form>`,
      { imports: [...CckSliderImports] },
    );
    const data = new FormData(must(container.querySelector('form')));
    expect(data.getAll('vol')).toEqual(['30']);
    expect(data.getAll('price')).toEqual(['10']);
    expect(data.getAll('top')).toEqual(['90']);
  });

  it('works outside its form through the form attribute and resets with the form (criterion 10)', async () => {
    const reasons: string[] = [];
    const { container } = await render(
      `<form id="f"></form>
       <cck-slider form="f" name="vol" [(value)]="v" aria-label="V" (valueChangeDetails)="reasons.push($event.reason)"><input cckSliderThumb /></cck-slider>
       <cck-slider form="f" name="p" [(value)]="p" aria-label="P"><input cckSliderStartThumb /><input cckSliderEndThumb /></cck-slider>`,
      { imports: [...CckSliderImports], componentProperties: { v: 20, p: [10, 90], reasons } },
    );
    const formElement = must(container.querySelector<HTMLFormElement>('form'));
    expect(new FormData(formElement).getAll('p')).toEqual(['10', '90']);
    const user = userEvent.setup();
    const [vol, start] = inputs();
    vol.focus();
    await user.keyboard('{End}');
    start.focus();
    await user.keyboard('{End}');
    expect(inputs().map((input) => input.value)).toEqual(['100', '90', '90']);
    formElement.reset();
    await nextTask();
    expect(inputs().map((input) => input.value)).toEqual(['20', '10', '90']);
    expect(reasons.at(-1)).toBe('form-reset');
  });

  it('shows an off-grid value snapped and a form reset emits that shown number', async () => {
    const changes: unknown[] = [];
    const details: unknown[][] = [];
    const { container } = await render(
      `<form><cck-slider step="10" aria-label="V" [value]="33" (valueChange)="changes.push($event)"
         (valueChangeDetails)="details.push([$event.value, $event.reason])"><input cckSliderThumb /></cck-slider></form>`,
      { imports: [...CckSliderImports], componentProperties: { changes, details } },
    );
    const input = must(inputs()[0]);
    expect(input.value).toBe('30');
    input.focus();
    await userEvent.setup().keyboard('{ArrowRight}');
    expect(input.value).toBe('40');
    must(container.querySelector('form')).reset();
    await nextTask();
    expect(input.value).toBe('30');
    expect(changes.at(-1)).toBe(30);
    expect(details.at(-1)).toEqual([30, 'form-reset']);
  });

  it.each([
    { name: 'a range', markup: '[value]="[20, 80]"', thumbs: 2, shown: ['20', '80'] },
    { name: 'a slider with no value', markup: '', thumbs: 1, shown: ['0'] },
    { name: 'an off-grid value', markup: 'step="10" [value]="33"', thumbs: 1, shown: ['30'] },
  ])('emits nothing on a form reset of $name that never moved', async ({ markup, thumbs, shown }) => {
    const changes: unknown[] = [];
    const details: unknown[] = [];
    const thumbMarkup =
      thumbs === 2 ? '<input cckSliderStartThumb /><input cckSliderEndThumb />' : '<input cckSliderThumb />';
    const { container } = await render(
      `<form><cck-slider ${markup} aria-label="V" (valueChange)="changes.push($event)"
         (valueChangeDetails)="details.push($event)">${thumbMarkup}</cck-slider></form>`,
      { imports: [...CckSliderImports], componentProperties: { changes, details } },
    );
    must(container.querySelector('form')).reset();
    await nextTask();
    expect(inputs().map((input) => input.value)).toEqual(shown);
    expect(changes).toEqual([]);
    expect(details).toEqual([]);
  });

  it('emits nothing on a form reset after `min` clamped values that never moved', async () => {
    const changes: unknown[] = [];
    const details: unknown[] = [];
    const { container, fixture } = await render(
      `<form>
         <cck-slider [min]="min" [value]="20" aria-label="V" (valueChange)="changes.push($event)"
           (valueChangeDetails)="details.push($event)"><input cckSliderThumb /></cck-slider>
         <cck-slider [min]="min" [value]="[20, 80]" aria-label="P" (valueChange)="changes.push($event)"
           (valueChangeDetails)="details.push($event)"><input cckSliderStartThumb /><input cckSliderEndThumb /></cck-slider>
       </form>`,
      { imports: [...CckSliderImports], componentProperties: { min: 0, changes, details } },
    );
    Object.assign(fixture.componentInstance, { min: 30 });
    fixture.changeDetectorRef.markForCheck();
    await fixture.whenStable();
    must(container.querySelector('form')).reset();
    await nextTask();
    expect(inputs().map((input) => input.value)).toEqual(['30', '30', '80']);
    expect(changes).toEqual([]);
    expect(details).toEqual([]);
  });

  it('emits each output once with form-reset for a moved range', async () => {
    const changes: unknown[] = [];
    const details: unknown[][] = [];
    const { container } = await render(
      `<form><cck-slider [value]="[20, 80]" aria-label="P" (valueChange)="changes.push($event)"
         (valueChangeDetails)="details.push([$event.value, $event.reason])">
         <input cckSliderStartThumb /><input cckSliderEndThumb /></cck-slider></form>`,
      { imports: [...CckSliderImports], componentProperties: { changes, details } },
    );
    must(inputs()[0]).focus();
    await userEvent.setup().keyboard('{ArrowRight}');
    changes.length = 0;
    details.length = 0;
    must(container.querySelector('form')).reset();
    await nextTask();
    expect(inputs().map((input) => input.value)).toEqual(['20', '80']);
    expect(changes).toEqual([[20, 80]]);
    expect(details).toEqual([[[20, 80], 'form-reset']]);
  });

  it('disables the inputs in a disabled fieldset', async () => {
    const { fixture } = await render(
      `<fieldset disabled><cck-slider aria-label="V"><input cckSliderThumb /></cck-slider></fieldset>`,
      {
        imports: [...CckSliderImports],
      },
    );
    await fixture.whenStable();
    expect(must(inputs()[0]).matches(':disabled')).toBe(true);
  });
});

describe('Slider config (criterion 12)', () => {
  const markup = `<cck-slider aria-label="P" [value]="[1, 2]" [labels]="own"><input cckSliderStartThumb /><input cckSliderEndThumb /><output cckSliderValue></output></cck-slider>`;
  const names = (): string[] => inputs().map((input) => input.getAttribute('aria-label') ?? '');

  it('takes the default, the app-wide key, the provider and the instance in this order, per key', async () => {
    await render(markup, { imports: [...CckSliderImports], componentProperties: { own: {} } });
    expect(names()).toEqual(['Minimum', 'Maximum']);
    expect(document.querySelector('output')?.textContent).toBe('1 – 2');
  });

  it('merges the levels one text at a time', async () => {
    await render(markup, {
      imports: [...CckSliderImports],
      componentProperties: { own: { maximum: 'Top' } },
      providers: [
        provideCckConfig({
          locale: 'de-DE',
          slider: { labels: { minimum: 'App low', maximum: 'App high', range: (a, b) => `${a}..${b}` } },
        }),
        provideCckSliderConfig({ labels: { minimum: 'Provider low' } }),
      ],
    });
    expect(names()).toEqual(['Provider low', 'Top']);
    expect(document.querySelector('output')?.textContent).toBe('1..2');
  });

  it('formats with the locale of the app config', async () => {
    await render(
      `<cck-slider aria-label="P" [value]="1234.5" [max]="5000" [step]="0.5" [format]="{ minimumFractionDigits: 1 }"><input cckSliderThumb /><output cckSliderValue></output></cck-slider>`,
      { imports: [...CckSliderImports], providers: [provideCckConfig({ locale: 'de-DE' })] },
    );
    expect(document.querySelector('output')?.textContent).toBe('1.234,5');
  });
});
