import { signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { dateTimeControls, renderDateTime, rootOf, segments, segmentTexts } from './date-time-controls';
import { stubOverlayApis } from './overlay-stubs';

beforeEach(() => {
  stubOverlayApis();
});
afterEach(() => {
  vi.restoreAllMocks();
});

const attrs = '[(value)]="value" (valueChangeDetails)="onChange($event)"';
/** Resets the form and waits until the control has heard it. */
const resetForm = async (fixture: ComponentFixture<unknown>): Promise<void> => {
  document.forms[0].reset();
  await new Promise((resolve) => setTimeout(resolve));
  await fixture.whenStable();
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

  it('reports nothing when the control was empty at mount and still is', async () => {
    const { value, onChange, fixture } = await setup(null);
    await resetForm(fixture);
    expect(onChange).not.toHaveBeenCalled();
    expect(value()).toBeNull();
  });
});
