// @vitest-environment jsdom
import { cleanup } from '@testing-library/vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { dateTimeControls, renderInForm, type DateTimeControl, type FormHost } from './date-time-controls';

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
});
