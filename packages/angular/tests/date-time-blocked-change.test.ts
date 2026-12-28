import { signal } from '@angular/core';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { blockedLook, dateTimeControls, renderDateTime, segments, submitForm } from './date-time-controls';
import { stubOverlayApis } from './overlay-stubs';

beforeEach(() => {
  stubOverlayApis();
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe.each(dateTimeControls)('$tag: a new value after a blocked submit', (control) => {
  const both = { invalid: true, submitted: true };
  const none = { invalid: false, submitted: false };
  /** A required, empty control whose submit was blocked. */
  const setup = async (attrs = '', props: Record<string, unknown> = {}) => {
    const value = signal<unknown>(null);
    const fixture = await renderDateTime(control, `required [(value)]="value" ${attrs}`, { value, ...props });
    await submitForm(fixture);
    expect(blockedLook(control)).toEqual(both);
    const write = async (next: unknown): Promise<void> => {
      value.set(next);
      await fixture.whenStable();
    };
    return { value, fixture, write };
  };

  it('a value of the parent clears the invalid and the submitted look', async () => {
    const { write } = await setup();
    await write(control.make());
    expect(blockedLook(control)).toEqual(none);
  });

  it('a value of the user clears them too', async () => {
    const { value, fixture } = await setup();
    for (const [index, keys] of control.keys.entries()) {
      segments()[index * 3].focus();
      await userEvent.keyboard(keys);
    }
    await fixture.whenStable();
    expect(value()).not.toBeNull();
    expect(blockedLook(control)).toEqual(none);
  });

  it('null written again keeps them', async () => {
    const { write } = await setup();
    await write(null);
    expect(blockedLook(control)).toEqual(both);
  });

  it('an equal new Date keeps them', async () => {
    const value = signal<unknown>(control.make());
    const fixture = await renderDateTime(control, '[(value)]="value"', { value });
    const hidden = document.querySelector<HTMLInputElement>('input[aria-hidden="true"]');
    hidden?.setCustomValidity('Not this one');
    await submitForm(fixture);
    expect(blockedLook(control)).toEqual(both);
    value.set(control.make());
    await fixture.whenStable();
    expect(blockedLook(control)).toEqual(both);
    value.set(control.later());
    await fixture.whenStable();
    expect(blockedLook(control)).toEqual(none);
  });

  it('a new value outside max is still invalid', async () => {
    const { write } = await setup('[max]="max"', { max: control.max });
    // Without a submit, an invalid value shows only after the user left the control.
    segments()[0].blur();
    await write(control.later());
    expect(blockedLook(control)).toEqual({ invalid: true, submitted: false });
  });

  it('a value that is cleared again shows them only after the next submit', async () => {
    const { fixture, write } = await setup();
    await write(control.make());
    await write(null);
    expect(blockedLook(control)).toEqual(none);
    await submitForm(fixture);
    expect(blockedLook(control)).toEqual(both);
  });
});
