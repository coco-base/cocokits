import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FormField, FormRoot, form, required } from '@angular/forms/signals';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { By } from '@angular/platform-browser';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckHintImports } from '@cocokits/angular/hint';
import { CckLabelImports } from '@cocokits/angular/label';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckPopover } from '@cocokits/angular/popover';
import { CckDatePickerImports, type DateRange } from '../index';
import { hiddenInputs, must, root, segment, shown, stubOverlayApis, trigger, ymd } from './fixtures';

const imports = [...CckDatePickerImports, ...CckFormFieldImports, ...CckLabelImports, ...CckHintImports];
const day = (iso: string) => new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8)));

beforeEach(() => {
  stubOverlayApis();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
});

const onSubmit = (): ReturnType<typeof vi.fn> =>
  vi.fn((event: SubmitEvent) => {
    event.preventDefault();
  });
const dataOf = (handler: ReturnType<typeof vi.fn>): FormData =>
  new FormData((handler.mock.calls[0]?.[0] as SubmitEvent).target as HTMLFormElement);

/** Empties every segment of one date with Backspace, one press per digit it shows. */
const emptyDate = async (side?: string): Promise<void> => {
  for (const [unit, digits] of [
    ['month', 2],
    ['day', 2],
    ['year', 4],
  ] as const) {
    segment(unit, side).focus();
    await userEvent.keyboard('{Backspace}'.repeat(digits));
  }
};

describe('DatePicker hidden inputs', () => {
  it('are the last element children of the root, as text, and only while a name is set', async () => {
    const { container } = await render(`<cck-date-picker aria-label="Visit" name="visit" [value]="v" />`, {
      imports,
      componentProperties: { v: new Date(2026, 11, 5, 14, 35) },
    });
    const input = must(hiddenInputs()[0]);
    expect(root().lastElementChild).toBe(input);
    expect(input.value).toBe('2026-12-05');
    expect(input.getAttribute('type')).toBe('text');
    expect(input.name).toBe('visit');
    container.remove();
  });

  it('are not rendered without a name', async () => {
    await render(`<cck-date-picker aria-label="Visit" />`, { imports });
    expect(hiddenInputs()).toHaveLength(0);
  });

  it('send the date under the name, also to the form named by the form input', async () => {
    const handler = onSubmit();
    await render(
      `<form id="other" (submit)="handler($event)"></form><cck-date-picker aria-label="Visit" name="visit" form="other" [value]="v" />`,
      { imports, componentProperties: { handler, v: day('2026-12-05') } },
    );
    must(document.querySelector<HTMLFormElement>('#other')).requestSubmit();
    expect(dataOf(handler).get('visit')).toBe('2026-12-05');
  });

  it('send the start and the end of a range picker under their own names', async () => {
    const handler = onSubmit();
    await render(
      `<form (submit)="handler($event)"><cck-date-range-picker aria-label="Trip" startName="from" endName="to" [value]="v" /></form>`,
      { imports, componentProperties: { handler, v: { start: day('2026-12-05'), end: day('2026-12-12') } } },
    );
    must(document.querySelector('form')).requestSubmit();
    const data = dataOf(handler);
    expect([data.get('from'), data.get('to')]).toEqual(['2026-12-05', '2026-12-12']);
    expect(root().lastElementChild).toBe(hiddenInputs()[1]);
  });

  it('are rendered only for the names that are set in a range picker', async () => {
    await render(`<cck-date-range-picker aria-label="Trip" startName="from" [value]="v" />`, {
      imports,
      componentProperties: { v: { start: day('2026-12-05'), end: day('2026-12-12') } },
    });
    expect(hiddenInputs().map((input) => input.name)).toEqual(['from']);
    expect(hiddenInputs()[0]?.value).toBe('2026-12-05');
  });

  it('carry required and disabled', async () => {
    await render(`<cck-date-picker aria-label="Visit" locale="en-US" name="visit" required disabled />`, { imports });
    expect(hiddenInputs()[0]?.required).toBe(true);
    expect(hiddenInputs()[0]?.disabled).toBe(true);
  });

  it('follow the typed value', async () => {
    const user = userEvent.setup();
    await render(`<cck-date-picker aria-label="Visit" locale="en-US" name="visit" />`, { imports });
    await user.click(segment('month'));
    await user.keyboard('12052026');
    expect(hiddenInputs()[0]?.value).toBe('2026-12-05');
  });
});

describe('DatePicker required', () => {
  it('blocks a native submit while empty and focuses the first editable segment', async () => {
    const user = userEvent.setup();
    const handler = onSubmit();
    await render(
      `<form (submit)="handler($event)"><cck-date-picker aria-label="Visit" locale="en-US" name="visit" required /><button type="submit">Send</button></form>`,
      { imports, componentProperties: { handler } },
    );
    await user.click(screen.getByText('Send'));
    expect(handler).not.toHaveBeenCalled();
    await waitFor(() => {
      expect(document.activeElement).toBe(segment('month'));
    });
    await waitFor(() => {
      expect(root().hasAttribute('data-submitted')).toBe(true);
    });
    await user.keyboard('12052026');
    await user.click(screen.getByText('Send'));
    expect(handler).toHaveBeenCalledTimes(1);
    expect(dataOf(handler).get('visit')).toBe('2026-12-05');
  });

  it('blocks a range picker with one empty side', async () => {
    const user = userEvent.setup();
    const handler = onSubmit();
    await render(
      `<form (submit)="handler($event)"><cck-date-range-picker aria-label="Trip" locale="en-US" startName="from" endName="to" required /><button type="submit">Send</button></form>`,
      { imports, componentProperties: { handler } },
    );
    await user.click(screen.getByText('Send'));
    expect(handler).not.toHaveBeenCalled();
  });
});

describe('DatePicker reset and fieldset', () => {
  it('restores the value at mount and reports form-reset', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    await render(
      `<form><cck-date-picker aria-label="Visit" locale="en-US" name="visit" [value]="v" (valueChangeDetails)="onChange($event)" /><button type="reset">Reset</button></form>`,
      { imports, componentProperties: { v: day('2026-12-05'), onChange } },
    );
    await user.click(segment('day'));
    await user.keyboard('{ArrowUp}');
    expect(shown()[1]).toBe('6');
    onChange.mockClear();
    await user.click(screen.getByText('Reset'));
    await waitFor(() => {
      expect(shown()).toEqual(['12', '5', '2026']);
    });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0]?.[0]).toMatchObject({ reason: 'form-reset' });
    expect(ymd((onChange.mock.calls[0]?.[0] as { value: Date }).value)).toBe('2026-12-05');
    expect(hiddenInputs()[0]?.value).toBe('2026-12-05');
  });

  it('restores the value at mount without a name, and reports it once', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    await render(
      `<form><cck-date-picker aria-label="Visit" locale="en-US" [value]="v" (valueChangeDetails)="onChange($event)" /><button type="reset">Reset</button></form>`,
      { imports, componentProperties: { v: day('2026-12-05'), onChange } },
    );
    await user.click(segment('day'));
    await user.keyboard('{ArrowUp}');
    onChange.mockClear();
    await user.click(screen.getByText('Reset'));
    await waitFor(() => {
      expect(shown()).toEqual(['12', '5', '2026']);
    });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0]?.[0]).toMatchObject({ reason: 'form-reset' });
  });

  it('blocks a submit of a bound required field that the user emptied after a native reset', async () => {
    const user = userEvent.setup();
    const handler = onSubmit();
    await render(
      `<form (submit)="handler($event)"><cck-date-picker aria-label="Visit" locale="en-US" name="visit" required [(value)]="value" /><button type="submit">Send</button><button type="reset">Reset</button></form>`,
      { imports, componentProperties: { handler, value: signal<Date | null>(day('2026-12-05')) } },
    );
    await user.click(segment('day'));
    await user.keyboard('{ArrowUp}');
    await user.click(screen.getByText('Reset'));
    await waitFor(() => {
      expect(shown()).toEqual(['12', '5', '2026']);
    });
    await emptyDate();
    await waitFor(() => {
      expect(hiddenInputs()[0]?.value).toBe('');
    });
    await user.click(screen.getByText('Send'));
    expect(handler).not.toHaveBeenCalled();
  });

  it('blocks a submit of a bound required range that the user emptied after a native reset', async () => {
    const user = userEvent.setup();
    const handler = onSubmit();
    await render(
      `<form (submit)="handler($event)"><cck-date-range-picker aria-label="Trip" locale="en-US" startName="from" endName="to" required [(value)]="value" /><button type="submit">Send</button><button type="reset">Reset</button></form>`,
      {
        imports,
        componentProperties: {
          handler,
          value: signal<DateRange | null>({ start: day('2026-12-05'), end: day('2026-12-12') }),
        },
      },
    );
    await user.click(segment('day', 'Start date'));
    await user.keyboard('{ArrowUp}');
    await user.click(segment('day', 'End date'));
    await user.keyboard('{ArrowUp}');
    await user.click(screen.getByText('Reset'));
    await waitFor(() => {
      expect(shown()).toEqual(['12', '5', '2026', '12', '12', '2026']);
    });
    await emptyDate('Start date');
    await emptyDate('End date');
    await waitFor(() => {
      expect(hiddenInputs().map((input) => input.value)).toEqual(['', '']);
    });
    await user.click(screen.getByText('Send'));
    expect(handler).not.toHaveBeenCalled();
  });

  it.each([
    { name: 'nothing', change: false },
    { name: 'only the start', change: true },
  ])(
    'keeps both dates of a required range in the form after a reset when the user changed $name',
    async ({ change }) => {
      const user = userEvent.setup();
      await render(
        `<form><cck-date-range-picker aria-label="Trip" locale="en-US" startName="from" endName="to" required [(value)]="value" /><button type="reset">Reset</button></form>`,
        {
          imports,
          componentProperties: {
            value: signal<DateRange | null>({ start: day('2026-12-05'), end: day('2026-12-12') }),
          },
        },
      );
      if (change) {
        await user.click(segment('day', 'Start date'));
        await user.keyboard('{ArrowUp}');
      }
      await user.click(screen.getByText('Reset'));
      await waitFor(() => {
        expect(shown()).toEqual(['12', '5', '2026', '12', '12', '2026']);
      });
      const form = document.forms[0];
      expect([...new FormData(form)]).toEqual([
        ['from', '2026-12-05'],
        ['to', '2026-12-12'],
      ]);
      expect(form.checkValidity()).toBe(true);
    },
  );

  it('restores a range picker', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    await render(
      `<form><cck-date-range-picker aria-label="Trip" locale="en-US" startName="a" [value]="v" (valueChangeDetails)="onChange($event)" /><button type="reset">Reset</button></form>`,
      { imports, componentProperties: { v: { start: day('2026-12-05'), end: day('2026-12-12') }, onChange } },
    );
    await user.click(segment('day', 'End date'));
    await user.keyboard('{ArrowUp}');
    onChange.mockClear();
    await user.click(screen.getByText('Reset'));
    await waitFor(() => {
      expect(shown()).toEqual(['12', '5', '2026', '12', '12', '2026']);
    });
    expect(onChange.mock.calls[0]?.[0]).toMatchObject({ reason: 'form-reset' });
  });

  it('is disabled by a disabled fieldset: segments, trigger and inputs', async () => {
    await render(
      `<fieldset disabled><cck-date-picker aria-label="Visit" locale="en-US" name="visit" [value]="v" /></fieldset>`,
      { imports, componentProperties: { v: day('2026-12-05') } },
    );
    await waitFor(() => {
      expect(root().hasAttribute('data-disabled')).toBe(true);
    });
    expect(hiddenInputs()[0]?.disabled).toBe(true);
    expect(segment('day').hasAttribute('tabindex')).toBe(false);
    expect(trigger().hasAttribute('disabled')).toBe(true);
  });
});

describe('DatePicker in a Form field', () => {
  it('is named by the Label, has no for, and describes the segments with the hint', async () => {
    const { container } = await render(
      `<cck-form-field><label cckLabel>Birthday</label><cck-date-picker locale="en-US" /><cck-hint>Pick one</cck-hint></cck-form-field>`,
      { imports },
    );
    const group = screen.getByRole('group', { name: 'Birthday' });
    expect(group.tagName).toBe('CCK-DATE-PICKER');
    expect(container.querySelector('label')?.hasAttribute('for')).toBe(false);
    expect(segment('month').getAttribute('aria-describedby')).toContain('hint');
    expect(screen.getByRole('spinbutton', { name: 'month Birthday' })).toBeTruthy();
    expect(document.querySelectorAll('.cck-date-picker__field [aria-describedby]').length).toBeGreaterThan(0);
  });

  it('names the segments of a range picker by unit, side and Label', async () => {
    await render(
      `<cck-form-field><label cckLabel>Trip</label><cck-date-range-picker locale="en-US" /></cck-form-field>`,
      { imports },
    );
    expect(screen.getByRole('group', { name: 'Trip' }).tagName).toBe('CCK-DATE-RANGE-PICKER');
    expect(screen.getByRole('spinbutton', { name: /month.*Start date.*Trip/ })).toBeTruthy();
  });

  it('focuses the first editable segment when the box is pressed', async () => {
    const { container } = await render(
      `<cck-form-field><label cckLabel>Birthday</label><cck-date-picker locale="en-US" /></cck-form-field>`,
      { imports },
    );
    await userEvent.click(must(container.querySelector('.cck-form-field__input-wrapper')));
    expect(document.activeElement).toBe(segment('month'));
  });

  it('anchors the popup at the box of the field', async () => {
    const view = await render(
      `<cck-form-field><label cckLabel>Birthday</label><cck-date-picker locale="en-US" /></cck-form-field>`,
      { imports },
    );
    await view.fixture.whenStable();
    const popover = view.fixture.debugElement.query(By.directive(CckPopover)).injector.get(CckPopover);
    expect(popover._anchor()).toBe(must(view.container.querySelector('.cck-form-field__input-wrapper')));
  });

  it('anchors the popup at the picker outside a form field', async () => {
    const view = await render(`<cck-date-picker aria-label="Visit" locale="en-US" />`, { imports });
    await view.fixture.whenStable();
    const popover = view.fixture.debugElement.query(By.directive(CckPopover)).injector.get(CckPopover);
    expect(popover._anchor()).toBe(root());
  });
});

@Component({
  imports: [FormField, FormRoot, ...CckDatePickerImports],
  template: `
    <form [formRoot]="f">
      <cck-date-picker aria-label="Visit" locale="en-US" [formField]="f.day" />
      <cck-date-range-picker aria-label="Trip" locale="en-US" [formField]="f.trip" />
      <button type="submit">Send</button>
    </form>
  `,
})
class SignalHost {
  readonly state = signal<{ day: Date | null; trip: DateRange | null }>({ day: null, trip: null });
  readonly f = form(this.state, (path) => {
    required(path.day);
  });
}

describe('DatePicker with Signal Forms', () => {
  it('writes the model, marks dirty and touched, validates required and follows the model', async () => {
    const { fixture } = await render(SignalHost);
    const host = fixture.componentInstance;
    expect(host.f.day().invalid()).toBe(true);
    screen.getByRole('spinbutton', { name: 'month, Visit' }).focus();
    await userEvent.keyboard('12052026');
    await fixture.whenStable();
    expect(host.state().day).toEqual(new Date(2026, 11, 5));
    expect(host.f.day().dirty()).toBe(true);
    expect(host.f.day().invalid()).toBe(false);
    expect(host.f.day().touched()).toBe(false);
    await userEvent.click(screen.getByText('Send'));
    await fixture.whenStable();
    expect(host.f.day().touched()).toBe(true);
    host.state.set({ day: new Date(2026, 5, 1), trip: null });
    await fixture.whenStable();
    expect(screen.getByRole('spinbutton', { name: 'month, Visit' }).textContent).toBe('6');
  });

  it('writes a range to the model once both fields are complete', async () => {
    const { fixture } = await render(SignalHost);
    const host = fixture.componentInstance;
    segment('month', 'Start date').focus();
    await userEvent.keyboard('12052026');
    segment('month', 'End date').focus();
    await userEvent.keyboard('12122026');
    await fixture.whenStable();
    expect(host.state().trip).toEqual({ start: new Date(2026, 11, 5), end: new Date(2026, 11, 12) });
    host.state.set({ day: null, trip: null });
    await fixture.whenStable();
    expect(shown().slice(3)).toEqual(['mm', 'dd', 'yyyy', 'mm', 'dd', 'yyyy']);
  });
});

@Component({
  imports: [ReactiveFormsModule, ...CckDatePickerImports],
  template: `<form [formGroup]="group">
    <cck-date-picker aria-label="Visit" locale="en-US" formControlName="day" />
  </form>`,
})
class ReactiveHost {
  readonly group = new FormGroup({ day: new FormControl<Date | null>(new Date(2026, 11, 5)) });
}

@Component({
  imports: [FormsModule, ...CckDatePickerImports],
  template: `<form><cck-date-picker aria-label="Visit" locale="en-US" name="day" [(ngModel)]="day" /></form>`,
})
class TemplateHost {
  day: Date | null = new Date(2026, 11, 5);
}

describe('DatePicker with the classic forms', () => {
  it('reads and writes a Date | null through formControlName', async () => {
    const { fixture } = await render(ReactiveHost);
    await fixture.whenStable();
    expect(segment('day').textContent).toBe('5');
    segment('day').focus();
    await userEvent.keyboard('{ArrowUp}');
    expect(fixture.componentInstance.group.controls.day.value).toEqual(new Date(2026, 11, 6));
    fixture.componentInstance.group.controls.day.setValue(new Date(2026, 5, 1));
    await fixture.whenStable();
    expect(segment('month').textContent).toBe('6');
  });

  it('reads and writes a Date | null through ngModel', async () => {
    const { fixture } = await render(TemplateHost);
    await fixture.whenStable();
    expect(segment('day').textContent).toBe('5');
    segment('day').focus();
    await userEvent.keyboard('{ArrowUp}');
    await fixture.whenStable();
    expect(fixture.componentInstance.day).toEqual(new Date(2026, 11, 6));
  });
});
