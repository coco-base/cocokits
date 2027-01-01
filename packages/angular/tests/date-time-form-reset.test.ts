import { effect, signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { FormControl, FormGroup, FormsModule } from '@angular/forms';
import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  dateTimeControls,
  dateTimeImports,
  instanceOf,
  renderDateTime,
  rootOf,
  segments,
  segmentTexts,
  type DateTimeControl,
} from './date-time-controls';
import { stubOverlayApis } from './overlay-stubs';

beforeEach(() => {
  stubOverlayApis();
});
afterEach(() => {
  vi.restoreAllMocks();
});

const attrs = '[(value)]="value" (valueChangeDetails)="onChange($event)"';
/** Waits until the control has heard a reset. */
const heard = async (fixture: ComponentFixture<unknown>): Promise<void> => {
  await new Promise((resolve) => setTimeout(resolve));
  await fixture.whenStable();
};
const resetForm = async (fixture: ComponentFixture<unknown>): Promise<void> => {
  document.forms[0].reset();
  await heard(fixture);
};

describe.each(dateTimeControls)('$tag: a form reset', (control) => {
  const setup = async (start: unknown = control.make()) => {
    const value = signal(start);
    const onChange = vi.fn();
    const fixture = await renderDateTime(control, attrs, { value, onChange });
    return { value, onChange, fixture };
  };

  it('reports nothing without a change, and the control is untouched again', async () => {
    const { value, onChange, fixture } = await setup();
    const start = value();
    segments()[0].focus();
    segments()[0].blur();
    await fixture.whenStable();
    expect(rootOf(control).hasAttribute('data-touched')).toBe(true);
    await resetForm(fixture);
    expect(onChange).not.toHaveBeenCalled();
    expect(value()).toBe(start);
    expect(rootOf(control).hasAttribute('data-touched')).toBe(false);
  });

  it('reports the value at mount once after a change', async () => {
    const { value, onChange, fixture } = await setup();
    const texts = segmentTexts();
    segments()[0].focus();
    await userEvent.keyboard('{ArrowUp}');
    expect(onChange).toHaveBeenCalledTimes(1);
    onChange.mockClear();
    await resetForm(fixture);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0]).toMatchObject({ value: control.make(), reason: 'form-reset' });
    expect((onChange.mock.calls[0][0] as { event: Event }).event.type).toBe('reset');
    expect(value()).toEqual(control.make());
    expect(segmentTexts()).toEqual(texts);
  });

  it('reports nothing when the parent bound an equal but other Date', async () => {
    const { value, onChange, fixture } = await setup();
    const equal = control.make();
    value.set(equal);
    await fixture.whenStable();
    await resetForm(fixture);
    expect(onChange).not.toHaveBeenCalled();
    expect(value()).toBe(equal);
  });

  it('shows the value again in half-typed segments and reports nothing', async () => {
    const { onChange, fixture } = await setup();
    const texts = segmentTexts();
    const last = segments()[control.tag === 'cck-date-range-picker' ? 3 : 0];
    last.focus();
    await userEvent.keyboard('{Backspace}');
    expect(segmentTexts()).not.toEqual(texts);
    await resetForm(fixture);
    expect(segmentTexts()).toEqual(texts);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('clears half-typed segments of a control that was empty at mount and reports nothing', async () => {
    const { value, onChange, fixture } = await setup(null);
    const texts = segmentTexts();
    await halfType(control, true);
    expect(segmentTexts()).not.toEqual(texts);
    await resetForm(fixture);
    expect(segmentTexts()).toEqual(texts);
    expect(onChange).not.toHaveBeenCalled();
    expect(value()).toBeNull();
  });
});

/** Renders the control in a form group. `start` is the value that a reset without a value goes back to. */
async function setupBound(control: DateTimeControl, start: unknown) {
  const when = new FormControl(start, { nonNullable: true });
  const group = new FormGroup({ when });
  const onChange = vi.fn();
  const fixture = await renderDateTime(
    control,
    'formControlName="when" (valueChangeDetails)="onChange($event)"',
    { group, onChange },
    '[formGroup]="group"',
  );
  return { when, group, onChange, fixture };
}

/** Changes the first segment of each field and leaves the date or the time half-typed. */
async function halfType(control: DateTimeControl, isEmpty: boolean): Promise<void> {
  const firsts = control.tag === 'cck-date-range-picker' ? [0, 3] : [0];
  for (const index of firsts) {
    segments()[index].focus();
    await userEvent.keyboard(isEmpty ? '1' : '{Backspace}');
  }
}

const starts = [
  { name: 'null', isEmpty: true },
  { name: 'a value', isEmpty: false },
];
const resets = [
  {
    name: 'a native form reset',
    reset: () => {
      document.forms[0].reset();
    },
  },
  {
    name: 'group.reset()',
    reset: (group: FormGroup) => {
      group.reset();
    },
  },
];

describe.each(dateTimeControls)('$tag: a reset with a bound forms control', (control) => {
  describe.each(starts)('with $name', ({ isEmpty }) => {
    it.each(resets)('$name shows the value again in half-typed segments and reports nothing', async ({ reset }) => {
      const { when, group, onChange, fixture } = await setupBound(control, isEmpty ? null : control.make());
      const texts = segmentTexts();
      await halfType(control, isEmpty);
      expect(segmentTexts()).not.toEqual(texts);
      const onValue = vi.fn();
      const value = when.value;
      onChange.mockClear();
      reset(group);
      when.valueChanges.subscribe(onValue);
      await heard(fixture);
      expect(segmentTexts()).toEqual(texts);
      expect(when.value).toBe(value);
      expect(onChange).not.toHaveBeenCalled();
      expect(onValue).not.toHaveBeenCalled();
      expect(when.dirty).toBe(false);
    });
  });

  it('a reset to another value shows that value and reports nothing', async () => {
    const { when, onChange, fixture } = await setupBound(control, control.make());
    const texts = segmentTexts();
    await halfType(control, false);
    const later = control.later();
    when.reset(later);
    await heard(fixture);
    const shown = segmentTexts();
    expect(shown).not.toEqual(texts);
    instanceOf(fixture, control).reset();
    await fixture.whenStable();
    expect(segmentTexts()).toEqual(shown);
    expect(when.value).toBe(later);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('a reset in an effect does not make the effect follow the control', async () => {
    const { group, fixture } = await setupBound(control, null);
    const run = vi.fn(() => {
      group.reset();
    });
    TestBed.runInInjectionContext(() => effect(run));
    await heard(fixture);
    const texts = segmentTexts();
    await halfType(control, true);
    await heard(fixture);
    expect(segmentTexts()).not.toEqual(texts);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('a native form reset shows the value again when the control stands alone in the form', async () => {
    const when = new FormControl(control.make());
    const onChange = vi.fn();
    const attrs = '[formControl]="when" (valueChangeDetails)="onChange($event)"';
    const fixture = await renderDateTime(control, attrs, { when, onChange });
    const texts = segmentTexts();
    await halfType(control, false);
    expect(segmentTexts()).not.toEqual(texts);
    await resetForm(fixture);
    expect(segmentTexts()).toEqual(texts);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('a native form reset shows the value again with a template-driven form control', async () => {
    const value = signal<unknown>(null);
    const { fixture } = await render(
      `<form><${control.tag} aria-label="When" locale="en-US" [(ngModel)]="value" [ngModelOptions]="{ name: 'when' }" /></form>`,
      { imports: [...dateTimeImports, FormsModule], componentProperties: { value } },
    );
    await fixture.whenStable();
    const texts = segmentTexts();
    await halfType(control, true);
    expect(segmentTexts()).not.toEqual(texts);
    await resetForm(fixture);
    expect(segmentTexts()).toEqual(texts);
    expect(value()).toBeNull();
  });
});

describe('cck-date-range-picker: a reset with one complete side', () => {
  it.each(resets)('$name clears the side', async ({ reset }) => {
    const control = dateTimeControls[3];
    const { when, group, onChange, fixture } = await setupBound(control, null);
    const texts = segmentTexts();
    segments()[0].focus();
    await userEvent.keyboard(control.keys[0]);
    expect(segmentTexts().slice(0, 3)).toEqual(['3', '5', '2026']);
    expect(when.value).toBeNull();
    onChange.mockClear();
    reset(group);
    await heard(fixture);
    expect(segmentTexts()).toEqual(texts);
    expect(when.value).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });
});
