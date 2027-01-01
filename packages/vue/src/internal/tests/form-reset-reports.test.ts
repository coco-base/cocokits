// @vitest-environment jsdom
import { cleanup } from '@testing-library/vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { dateTimeControls, renderInForm, timesOf } from './date-time-controls';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe.each(dateTimeControls)('a form reset of the $name', (control) => {
  it('reports nothing without a change, keeps the value object and clears the facts', async () => {
    const start = control.start();
    const host = await renderInForm(control, start);
    await host.user.click(host.segment(control.unit));
    await host.user.click(document.body);
    expect(host.root().hasAttribute('data-touched')).toBe(true);
    await host.resetForm();
    expect(host.reports).toEqual([]);
    expect(host.value()).toBe(start);
    expect(host.root().hasAttribute('data-touched')).toBe(false);
  });

  it('reports the value at mount once after a change', async () => {
    const host = await renderInForm(control, control.start());
    const before = host.shown();
    await host.user.click(host.segment(control.unit));
    await host.user.keyboard('{ArrowUp}');
    expect(host.reports).toHaveLength(1);
    await host.resetForm();
    expect(host.reports).toHaveLength(2);
    expect(timesOf(host.value())).toEqual(timesOf(control.start()));
    expect(host.shown()).toEqual(before);
    expect(host.root().hasAttribute('data-dirty')).toBe(false);
  });

  it('reports nothing when the parent wrote an equal Date', async () => {
    const host = await renderInForm(control, control.start());
    const equal = control.start();
    await host.setValue(equal);
    await host.resetForm();
    expect(host.reports).toEqual([]);
    expect(host.value()).toBe(equal);
  });

  it('shows the value at mount at once over a value the parent keeps', async () => {
    const report = vi.fn();
    const host = await renderInForm(control, control.start(), { 'onUpdate:modelValue': report });
    const start = host.shown();
    const sent = host.hiddenInput().value;
    await host.setValue(control.other());
    expect(host.shown()).not.toEqual(start);
    await host.resetForm();
    expect(report).toHaveBeenCalledTimes(1);
    expect(host.shown()).toEqual(start);
    expect(host.hiddenInput().value).toBe(sent);
  });

  it('shows the value again over a half-typed segment and reports nothing', async () => {
    const host = await renderInForm(control, control.start());
    const before = host.shown();
    await host.user.click(host.segment(control.unit));
    await host.user.keyboard('{Backspace}');
    expect(host.shown()).not.toEqual(before);
    await host.resetForm();
    expect(host.shown()).toEqual(before);
    expect(host.reports).toEqual([]);
  });

  it('reports nothing for a value that is empty at mount and still empty', async () => {
    const host = await renderInForm(control, null);
    const before = host.shown();
    await host.user.click(host.segment(control.unit));
    await host.user.keyboard('1');
    expect(host.shown()).not.toEqual(before);
    await host.resetForm();
    expect(host.shown()).toEqual(before);
    expect(host.reports).toEqual([]);
  });
});

it('a form reset of a range with one complete side clears that side and reports nothing', async () => {
  const control = dateTimeControls[3];
  const host = await renderInForm(control, null);
  const before = host.shown();
  await host.user.click(host.segment('month'));
  await host.user.keyboard('12052026');
  expect(host.shown().slice(0, 3)).toEqual(['12', '5', '2026']);
  await host.resetForm();
  expect(host.shown()).toEqual(before);
  expect(host.reports).toEqual([]);
});
