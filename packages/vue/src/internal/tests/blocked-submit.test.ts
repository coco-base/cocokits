// @vitest-environment jsdom
import { cleanup } from '@testing-library/vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { dateTimeControls, renderInForm, timesOf, type DateTimeControl, type FormHost } from './date-time-controls';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** The look that a blocked submit gives. */
const look = (host: FormHost): { invalid: boolean; submitted: boolean } => ({
  invalid: host.root().hasAttribute('data-invalid'),
  submitted: host.root().hasAttribute('data-submitted'),
});
const BLOCKED = { invalid: true, submitted: true };
const CLEAN = { invalid: false, submitted: false };

/** Renders a control that is required and empty, and asks for a submit, which the browser blocks. */
async function renderBlocked(control: DateTimeControl, props: Record<string, unknown> = {}): Promise<FormHost> {
  const host = await renderInForm(control, null, { required: true, ...props });
  expect(look(host)).toEqual(CLEAN);
  await host.submit();
  expect(look(host)).toEqual(BLOCKED);
  return host;
}

describe.each(dateTimeControls)('a blocked submit of the $name', (control) => {
  it('goes with reset()', async () => {
    const host = await renderBlocked(control);
    await host.callReset();
    expect(look(host)).toEqual(CLEAN);
  });

  it('goes with a native form reset', async () => {
    const host = await renderBlocked(control);
    await host.resetForm();
    expect(look(host)).toEqual(CLEAN);
  });

  it('shows again after a second blocked submit', async () => {
    const host = await renderBlocked(control);
    await host.callReset();
    await host.submit();
    expect(look(host)).toEqual(BLOCKED);
    await host.resetForm();
    expect(look(host)).toEqual(CLEAN);
    await host.submit();
    expect(look(host)).toEqual(BLOCKED);
  });

  it('goes when the parent writes a value', async () => {
    const host = await renderBlocked(control);
    await host.setValue(control.start());
    expect(look(host)).toEqual(CLEAN);
  });

  it('goes when the user fills the control', async () => {
    const host = await renderBlocked(control);
    await host.fill();
    expect(timesOf(host.value())).toHaveLength(timesOf(control.start()).length);
    expect(look(host)).toEqual(CLEAN);
  });

  it('goes when the user fills the control over a value the parent keeps', async () => {
    const kept = vi.fn();
    const host = await renderBlocked(control, { 'onUpdate:modelValue': kept });
    await host.fill();
    expect(kept).toHaveBeenCalled();
    expect(host.value()).toBeNull();
    expect(look(host)).toEqual(CLEAN);
  });

  it('stays when the parent writes null again', async () => {
    const host = await renderBlocked(control);
    await host.setValue(null);
    expect(look(host)).toEqual(BLOCKED);
  });

  it('stays when the parent writes an equal Date, and goes with another one', async () => {
    const host = await renderInForm(control, control.start());
    host.hiddenInput().setCustomValidity('This time is taken.');
    await host.submit();
    expect(look(host)).toEqual(BLOCKED);
    await host.setValue(control.start());
    expect(look(host)).toEqual(BLOCKED);
    await host.setValue(control.other());
    expect(look(host)).toEqual(CLEAN);
  });

  it('leaves the other reasons: a new value above max is still invalid', async () => {
    const host = await renderBlocked(control, { max: control.max, touched: true });
    await host.setValue(control.other());
    expect(look(host)).toEqual({ invalid: true, submitted: false });
    await host.setValue(control.start());
    expect(look(host)).toEqual(CLEAN);
  });

  it('does not come back when the filled control is cleared again, until the next submit', async () => {
    const host = await renderBlocked(control);
    await host.fill();
    await host.clear();
    expect(host.value()).toBeNull();
    expect(look(host)).toEqual(CLEAN);
    await host.setValue(control.start());
    await host.setValue(null);
    expect(look(host)).toEqual(CLEAN);
    await host.submit();
    expect(look(host)).toEqual(BLOCKED);
  });
});
