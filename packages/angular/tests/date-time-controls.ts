import type { ComponentFixture } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { render } from '@testing-library/angular';
import { CckDateFieldImports } from '@cocokits/angular/date-field';
import { CckDatePickerImports } from '@cocokits/angular/date-picker';
import { CckTimeFieldImports } from '@cocokits/angular/time-field';
import { CckTimePickerImports } from '@cocokits/angular/time-picker';

type DateTimeValue = Date | { readonly start: Date; readonly end: Date };

/** One control of a date or a time, with what a test needs to fill it. */
export interface DateTimeControl {
  readonly tag: string;
  /** The attributes that make its hidden inputs. */
  readonly names: string;
  /** Makes the value of the tests. Each call makes new `Date`s of the same times. */
  readonly make: () => DateTimeValue;
  /** Makes a value after the one of `make`. */
  readonly later: () => DateTimeValue;
  /** A limit between the two values. */
  readonly max: Date;
  /** The keys that type the value, one text per field. */
  readonly keys: readonly string[];
}

/** What a template with one of the controls imports. */
export const dateTimeImports = [
  ReactiveFormsModule,
  ...CckDateFieldImports,
  ...CckTimeFieldImports,
  ...CckDatePickerImports,
  ...CckTimePickerImports,
];
const day = (): Date => new Date(2026, 2, 5);
const time = (): Date => new Date(2026, 2, 5, 9, 5);

/** The five controls that are built from the segments of a date or a time. Each value shows one digit in its first segment. */
export const dateTimeControls: readonly DateTimeControl[] = [
  {
    tag: 'cck-date-field',
    names: 'name="a"',
    make: day,
    later: () => new Date(2027, 2, 5),
    max: new Date(2026, 11, 31),
    keys: ['03052026'],
  },
  {
    tag: 'cck-time-field',
    names: 'name="a"',
    make: time,
    later: () => new Date(2026, 2, 5, 11, 5),
    max: new Date(2026, 2, 5, 10),
    keys: ['0905a'],
  },
  {
    tag: 'cck-date-picker',
    names: 'name="a"',
    make: day,
    later: () => new Date(2027, 2, 5),
    max: new Date(2026, 11, 31),
    keys: ['03052026'],
  },
  {
    tag: 'cck-date-range-picker',
    names: 'startName="a" endName="b"',
    make: () => ({ start: day(), end: new Date(2026, 2, 9) }),
    later: () => ({ start: day(), end: new Date(2027, 2, 9) }),
    max: new Date(2026, 11, 31),
    keys: ['03052026', '03092026'],
  },
  {
    tag: 'cck-time-picker',
    names: 'name="a"',
    make: time,
    later: () => new Date(2026, 2, 5, 11, 5),
    max: new Date(2026, 2, 5, 10),
    keys: ['0905a'],
  },
];

/**
 * Renders the control in a form, in the `en-US` locale.
 *
 * @remarks `ngNativeValidate` keeps the check of the browser, which Angular forms turn off.
 */
export async function renderDateTime(
  { tag, names }: DateTimeControl,
  attrs: string,
  componentProperties: Record<string, unknown> = {},
  formAttrs = '',
): Promise<ComponentFixture<unknown>> {
  const { fixture } = await render(
    `<form ngNativeValidate ${formAttrs}><${tag} aria-label="When" locale="en-US" ${names} ${attrs} /><button type="submit">Send</button></form>`,
    { imports: dateTimeImports, componentProperties },
  );
  await fixture.whenStable();
  return fixture;
}

/** Tries to submit the form. */
export async function submitForm(fixture: ComponentFixture<unknown>): Promise<void> {
  document.forms[0].requestSubmit();
  // A blocked submit moves the focus in the next task.
  await new Promise((resolve) => setTimeout(resolve));
  await fixture.whenStable();
}

/** Whether the control shows itself as invalid and as submitted. */
export const blockedLook = (control: DateTimeControl): { invalid: boolean; submitted: boolean } => {
  const root = rootOf(control);
  return { invalid: root.hasAttribute('data-invalid'), submitted: root.hasAttribute('data-submitted') };
};

/** The instance of the control. */
export function instanceOf(
  fixture: ComponentFixture<unknown>,
  { tag }: DateTimeControl,
): { focus(options?: FocusOptions): void; reset(): void } {
  return fixture.debugElement.query(By.css(tag)).componentInstance as ReturnType<typeof instanceOf>;
}

/** The element of the control. */
export const rootOf = ({ tag }: DateTimeControl): HTMLElement => {
  const root = document.querySelector<HTMLElement>(tag);
  if (!root) throw new Error(`Expected a ${tag}.`);
  return root;
};
export const segments = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>('[role="spinbutton"]')];
export const segmentTexts = (): string[] => segments().map((segment) => segment.textContent);
