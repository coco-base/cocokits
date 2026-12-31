import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { FormField, FormRoot, form, minDate, required } from '@angular/forms/signals';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckHintImports } from '@cocokits/angular/hint';
import { CckLabelImports } from '@cocokits/angular/label';
import { describe, expect, it, vi } from 'vitest';
import { CckDateFieldImports, type DateFieldChangeDetails } from '../index';
import { must, segment } from './fixtures';

const imports = [...CckDateFieldImports, ...CckFormFieldImports, ...CckLabelImports];

const onSubmit = (): ReturnType<typeof vi.fn> =>
  vi.fn((event: SubmitEvent) => {
    event.preventDefault();
  });
const dataOf = (handler: ReturnType<typeof vi.fn>): FormData =>
  new FormData((handler.mock.calls[0]?.[0] as SubmitEvent).target as HTMLFormElement);
const start = (): Date | null => new Date(2026, 11, 5, 14, 35);
const hidden = (container: Element): HTMLInputElement[] =>
  Array.from(container.querySelectorAll<HTMLInputElement>('input[aria-hidden="true"]'));

describe('Date field in a real form', () => {
  const template = (attrs = ''): string =>
    `<form (submit)="handler($event)"><cck-date-field aria-label="Day" locale="en-US" name="day" ${attrs} (valueChangeDetails)="onChange($event)" /><button type="submit">Send</button></form>`;

  it('sends YYYY-MM-DD under the name, with an empty text for no value', async () => {
    const handler = onSubmit();
    const { container, rerender } = await render(template('[value]="value"'), {
      imports,
      componentProperties: { handler, value: start(), onChange: vi.fn() },
    });
    container.querySelector('form')?.requestSubmit();
    expect(dataOf(handler).get('day')).toBe('2026-12-05');
    await rerender({ componentProperties: { handler, value: null, onChange: vi.fn() } });
    container.querySelector('form')?.requestSubmit();
    expect(new FormData(must(container.querySelector('form'))).get('day')).toBe('');
  });

  it('renders the hidden input after the last segment, and none without a name', async () => {
    const { container } = await render(template(), {
      imports,
      componentProperties: { handler: onSubmit(), onChange: vi.fn() },
    });
    const root = must(container.querySelector('cck-date-field'));
    expect(hidden(container)).toHaveLength(1);
    expect(root.lastElementChild).toBe(hidden(container)[0]);
    expect(hidden(container)[0]?.getAttribute('tabindex')).toBe('-1');
    expect(root.querySelectorAll(':scope > *')).toHaveLength(6);
  });

  it('renders no hidden input without a name', async () => {
    const { container } = await render(`<cck-date-field aria-label="x" />`, { imports });
    expect(hidden(container)).toHaveLength(0);
  });

  it('sets form and blocks a native submit of an empty required field, then focuses the first segment', async () => {
    const handler = onSubmit();
    const { container } = await render(
      `<form id="f" (submit)="handler($event)"><button type="submit">Send</button></form>
       <cck-date-field aria-label="Day" locale="en-US" name="day" form="f" required />`,
      { imports, componentProperties: { handler } },
    );
    expect(hidden(container)[0]?.getAttribute('form')).toBe('f');
    expect(hidden(container)[0]?.hasAttribute('required')).toBe(true);
    await userEvent.click(screen.getByText('Send'));
    expect(handler).not.toHaveBeenCalled();
    await waitFor(() => {
      expect(document.activeElement).toBe(segment('month'));
    });
  });

  it('blocks a submit of a bound required field that the user emptied after a native reset', async () => {
    const { container } = await render(
      `<form (submit)="$event.preventDefault()"><cck-date-field aria-label="Day" locale="en-US" name="day" required [(value)]="value" /><button type="submit">Send</button><button type="reset">Undo</button></form>`,
      { imports, componentProperties: { value: signal<Date | null>(new Date(2026, 6, 14)) } },
    );
    segment('month').focus();
    await userEvent.keyboard('{ArrowUp}');
    await userEvent.click(screen.getByText('Undo'));
    await waitFor(() => {
      expect(segment('month').textContent).toBe('7');
    });
    segment('month').focus();
    await userEvent.keyboard('{Backspace}{Backspace}');
    segment('day').focus();
    await userEvent.keyboard('{Backspace}{Backspace}');
    segment('year').focus();
    await userEvent.keyboard('{Backspace}{Backspace}{Backspace}{Backspace}');
    await waitFor(() => {
      expect(hidden(container)[0]?.value).toBe('');
    });
    await userEvent.click(screen.getByText('Send'));
    await waitFor(() => {
      expect(segment('month').getAttribute('aria-invalid')).toBe('true');
    });
  });

  it('restores the mount value on a native reset and emits with form-reset', async () => {
    const onChange = vi.fn<(details: DateFieldChangeDetails) => void>();
    const { container } = await render(
      `<form><cck-date-field aria-label="Day" locale="en-US" name="day" [value]="value" (valueChangeDetails)="onChange($event)" /></form>`,
      { imports, componentProperties: { value: new Date(2026, 11, 5), onChange } },
    );
    segment('day').focus();
    await userEvent.keyboard('{ArrowUp}');
    expect(segment('day').textContent).toBe('6');
    must(container.querySelector('form')).reset();
    await waitFor(() => {
      expect(segment('day').textContent).toBe('5');
    });
    const last = onChange.mock.calls.at(-1)?.[0];
    expect(last?.reason).toBe('form-reset');
    expect(last?.value).toEqual(new Date(2026, 11, 5));
  });

  it('restores the mount value on a native reset without a name, and reports it once', async () => {
    const onChange = vi.fn<(details: DateFieldChangeDetails) => void>();
    const { container } = await render(
      `<form><cck-date-field aria-label="Day" locale="en-US" [value]="value" (valueChangeDetails)="onChange($event)" /></form>`,
      { imports, componentProperties: { value: new Date(2026, 11, 5), onChange } },
    );
    segment('day').focus();
    await userEvent.keyboard('{ArrowUp}');
    onChange.mockClear();
    must(container.querySelector('form')).reset();
    await waitFor(() => {
      expect(segment('day').textContent).toBe('5');
    });
    expect(onChange.mock.calls).toMatchObject([[{ value: new Date(2026, 11, 5), reason: 'form-reset' }]]);
  });

  it('keeps the value in the form after a reset that changes nothing', async () => {
    const { container } = await render(
      `<form><cck-date-field aria-label="Day" locale="en-US" name="day" [value]="value" /></form>`,
      { imports, componentProperties: { value: new Date(2026, 11, 5) } },
    );
    const form = must(container.querySelector('form'));
    form.reset();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(new FormData(form).get('day')).toBe('2026-12-05');
  });

  it('is disabled by a disabling fieldset and sends nothing', async () => {
    const handler = onSubmit();
    const { container } = await render(
      `<form (submit)="handler($event)"><fieldset disabled><cck-date-field aria-label="Day" name="day" [value]="value" /></fieldset></form>`,
      { imports, componentProperties: { handler, value: new Date(2026, 11, 5) } },
    );
    container.querySelector('form')?.requestSubmit();
    expect(dataOf(handler).has('day')).toBe(false);
    await waitFor(() => {
      expect(container.querySelector('cck-date-field')?.hasAttribute('data-disabled')).toBe(true);
    });
    expect(segment('day').hasAttribute('tabindex')).toBe(false);
  });
});

describe('Date field in a Form field', () => {
  it('is named by the Label, has no for, and describes the first segment with the hint', async () => {
    const { container } = await render(
      `<cck-form-field><label cckLabel>Birthday</label><cck-date-field locale="en-US" /><cck-hint>Pick one</cck-hint></cck-form-field>`,
      { imports: [...imports, ...CckHintImports] },
    );
    const group = screen.getByRole('group', { name: 'Birthday' });
    expect(group.tagName).toBe('CCK-DATE-FIELD');
    expect(container.querySelector('label')?.hasAttribute('for')).toBe(false);
    expect(segment('month').getAttribute('aria-describedby')).toContain('hint');
    expect(screen.getByRole('spinbutton', { name: 'month Birthday' })).toBeTruthy();
  });

  it('focuses the first editable segment when the box is pressed', async () => {
    const { container } = await render(
      `<cck-form-field><label cckLabel>Birthday</label><cck-date-field locale="en-US" /></cck-form-field>`,
      { imports },
    );
    const box = must(container.querySelector('cck-form-field'));
    await userEvent.click(must(box.querySelector('.cck-form-field__input-wrapper')));
    expect(document.activeElement).toBe(segment('month'));
  });

  it('shows the focus of a read-only segment after a press on the box', async () => {
    const { container } = await render(
      `<cck-form-field readonly><cck-date-field aria-label="Day" locale="en-US" /></cck-form-field>`,
      { imports },
    );
    const focus = vi.spyOn(segment('month'), 'focus');
    await userEvent.click(must(container.querySelector('.cck-form-field__input-wrapper')));
    expect(document.activeElement).toBe(segment('month'));
    expect(focus.mock.calls).toEqual([[{ focusVisible: true }]]);
  });

  it('leaves the value on ArrowUp and Backspace when read only', async () => {
    const change = vi.fn();
    await render(
      `<cck-form-field readonly><cck-date-field aria-label="Day" locale="en-US" [value]="v" (valueChangeDetails)="change($event)" /></cck-form-field>`,
      { imports, componentProperties: { v: start(), change } },
    );
    segment('day').focus();
    await userEvent.keyboard('{ArrowUp}{Backspace}{Backspace}');
    expect(segment('day').textContent).toBe('5');
    expect(change).not.toHaveBeenCalled();
  });
});

@Component({
  imports: [FormField, FormRoot, ...CckDateFieldImports],
  template: `
    <form [formRoot]="f">
      <cck-date-field aria-label="Day" locale="en-US" [formField]="f.day" />
      <button type="submit">Send</button>
    </form>
  `,
})
class SignalHost {
  readonly state = signal<{ day: Date | null }>({ day: null });
  readonly f = form(this.state, (path) => {
    required(path.day);
    minDate(path.day, new Date(2026, 0, 1));
  });
}

describe('Date field with Signal Forms', () => {
  it('writes the model, marks dirty and touched, and validates required and minDate', async () => {
    const { fixture } = await render(SignalHost);
    const host = fixture.componentInstance;
    expect(host.f.day().invalid()).toBe(true);
    segment('month').focus();
    await userEvent.keyboard('12');
    await userEvent.keyboard('05');
    await userEvent.keyboard('2025');
    await fixture.whenStable();
    expect(host.state().day).toEqual(new Date(2025, 11, 5));
    expect(host.f.day().dirty()).toBe(true);
    expect(
      host.f
        .day()
        .errors()
        .map((error) => error.kind),
    ).toContain('minDate');
    expect(host.f.day().touched()).toBe(false);
    await userEvent.click(screen.getByText('Send'));
    await fixture.whenStable();
    expect(host.f.day().touched()).toBe(true);
    host.state.set({ day: new Date(2026, 5, 1) });
    await fixture.whenStable();
    expect(segment('month').textContent).toBe('6');
    expect(host.f.day().invalid()).toBe(false);
  });
});

@Component({
  imports: [ReactiveFormsModule, ...CckDateFieldImports],
  template: `<form [formGroup]="group"><cck-date-field aria-label="Day" locale="en-US" formControlName="day" /></form>`,
})
class ReactiveHost {
  readonly group = new FormGroup({ day: new FormControl<Date | null>(new Date(2026, 11, 5)) });
}

@Component({
  imports: [FormsModule, ...CckDateFieldImports],
  template: `<form><cck-date-field aria-label="Day" locale="en-US" name="day" [(ngModel)]="day" /></form>`,
})
class TemplateHost {
  day: Date | null = new Date(2026, 11, 5);
}

describe('Date field with the classic forms', () => {
  it('reads and writes a Date | null through formControlName', async () => {
    const { fixture } = await render(ReactiveHost);
    await fixture.whenStable();
    expect(segment('day').textContent).toBe('5');
    segment('day').focus();
    await userEvent.keyboard('{ArrowUp}');
    expect(fixture.componentInstance.group.controls.day.value).toEqual(new Date(2026, 11, 6));
    fixture.componentInstance.group.controls.day.setValue(null);
    await fixture.whenStable();
    expect(segment('day').textContent).toBe('dd');
    await userEvent.tab();
  });

  it('reads and writes a Date | null through ngModel', async () => {
    const { fixture } = await render(TemplateHost);
    await fixture.whenStable();
    await fixture.whenStable();
    expect(segment('day').textContent).toBe('5');
    segment('day').focus();
    await userEvent.keyboard('{ArrowUp}');
    expect(fixture.componentInstance.day).toEqual(new Date(2026, 11, 6));
  });
});
