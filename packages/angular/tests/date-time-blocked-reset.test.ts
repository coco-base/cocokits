import type { ComponentFixture } from '@angular/core/testing';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { blockedLook, dateTimeControls, instanceOf, renderDateTime, submitForm } from './date-time-controls';
import { stubOverlayApis } from './overlay-stubs';

beforeEach(() => {
  stubOverlayApis();
});
afterEach(() => {
  vi.restoreAllMocks();
});

const nativeReset = async (fixture: ComponentFixture<unknown>): Promise<void> => {
  document.forms[0].reset();
  await new Promise((resolve) => setTimeout(resolve));
  await fixture.whenStable();
};

describe.each(dateTimeControls)('$tag: a reset after a blocked submit', (control) => {
  const both = { invalid: true, submitted: true };
  const none = { invalid: false, submitted: false };

  it('reset() removes the invalid and the submitted look, and the next blocked submit shows them again', async () => {
    const fixture = await renderDateTime(control, 'required');
    expect(blockedLook(control)).toEqual(none);
    await submitForm(fixture);
    expect(blockedLook(control)).toEqual(both);
    instanceOf(fixture, control).reset();
    await fixture.whenStable();
    expect(blockedLook(control)).toEqual(none);
    await submitForm(fixture);
    expect(blockedLook(control)).toEqual(both);
  });

  it('a native form reset does the same', async () => {
    const fixture = await renderDateTime(control, 'required');
    await submitForm(fixture);
    expect(blockedLook(control)).toEqual(both);
    await nativeReset(fixture);
    expect(blockedLook(control)).toEqual(none);
    await submitForm(fixture);
    expect(blockedLook(control)).toEqual(both);
  });

  it('a native form reset does the same with formControlName', async () => {
    // eslint-disable-next-line @typescript-eslint/unbound-method -- a validator is passed by reference
    const group = new FormGroup({ when: new FormControl(null, Validators.required) });
    const onSubmit = vi.fn();
    const formAttrs = '[formGroup]="group" (submit)="onSubmit()"';
    const fixture = await renderDateTime(control, 'formControlName="when"', { group, onSubmit }, formAttrs);
    await submitForm(fixture);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(blockedLook(control)).toEqual(both);
    await nativeReset(fixture);
    expect(blockedLook(control)).toEqual(none);
    await submitForm(fixture);
    expect(blockedLook(control)).toEqual(both);
  });
});
