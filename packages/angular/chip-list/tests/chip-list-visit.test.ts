import { afterEach, describe, expect, it, vi } from 'vitest';
import { cases, marks, removeOf, textbox, visitList } from './visit-fixtures';

afterEach(() => {
  vi.restoreAllMocks();
});

const A = { value: 'A' };
const B = { value: 'B' };
const toggle = { value: 'B', selected: false };

describe.each(cases)('Chip list whose focused button goes away, $name', (row) => {
  it('gives the focus to the text box when only the chip of the remove button is disabled', async () => {
    const { host, expectVisit } = await visitList(row, [A, B], 'Remove B');
    host.dishes.set([A, { ...B, disabled: true }]);
    await expectVisit(textbox());
  });

  it.each([
    ['remove button', [A, B], 'Remove B'],
    ['content button', [A, toggle], 'B'],
  ])('gives the focus of a %s to the text box when the list turns read-only', async (_name, entries, button) => {
    const { host, expectVisit } = await visitList(row, entries, button);
    host.readOnly.set(true);
    await expectVisit(textbox());
  });

  it('is left when the list of the focused content button is disabled', async () => {
    const { host, target, settle, expectLeft } = await visitList(row, [A, toggle], 'B');
    host.disabled.set(true);
    await settle();
    expect(target.hasAttribute('disabled')).toBe(true);
    expect(document.activeElement).not.toBe(textbox());
    target.removeAttribute('disabled');
    target.blur();
    target.setAttribute('disabled', '');
    await settle();
    expectLeft();
  });

  it('is left when the chip and the list are disabled together', async () => {
    const { host, settle, expectLeft } = await visitList(row, [A, B], 'Remove B');
    host.dishes.set([A, { ...B, disabled: true }]);
    host.disabled.set(true);
    await settle();
    expectLeft();
  });

  it('is left when only the chip of the focused content button is disabled', async () => {
    const { fixture, host, target, settle, expectLeft } = await visitList(row, [A, toggle], 'B');
    host.dishes.set([A, { ...toggle, disabled: true }]);
    await fixture.whenStable();
    // Every browser takes the focus from a disabled button and sends both events. jsdom ignores `blur()` on it.
    target.removeAttribute('disabled');
    target.blur();
    target.setAttribute('disabled', '');
    await settle();
    expectLeft();
  });

  it.each([
    ['remove button', [A, B], 'Remove B'],
    ['content button', [A, toggle], 'B'],
  ])('gives the focus to the text box when the app removes the chip of the %s', async (_name, entries, button) => {
    const { host, expectVisit } = await visitList(row, entries, button);
    host.dishes.set([A]);
    await expectVisit(textbox());
  });

  it('is left when the app removes the chip and the text box cannot take the focus', async () => {
    const { host, settle, expectLeft } = await visitList(row, [A, B], 'Remove B');
    vi.spyOn(textbox(), 'focus').mockImplementation(() => undefined);
    host.dishes.set([A]);
    await settle();
    expectLeft();
    // The end of the visit is told: a later lock tells nothing more.
    host.disabled.set(true);
    await settle();
    expectLeft();
  });

  it('is left when the app removes the chip and disables the list together', async () => {
    const { host, settle, expectLeft } = await visitList(row, [A, B], 'Remove B');
    host.dishes.set([A]);
    host.disabled.set(true);
    await settle();
    expectLeft();
  });

  it('keeps the focus on a remove button that stays', async () => {
    const { host, expectVisit } = await visitList(row, [A, B], 'Remove A');
    host.dishes.set([A]);
    await expectVisit(removeOf('A'));
  });

  it.each([
    ['removes the chip', 'press'],
    ['removes the chip', 'focus'],
    ['makes the list read-only', 'press'],
    ['makes the list read-only', 'focus'],
  ])('leaves the focus alone when the user has left and the app %s (%s)', async (change, how) => {
    const { host, target, settle } = await visitList(row, [A, B], 'Remove B');
    const other = document.body.appendChild(document.createElement('button'));
    if (how === 'press') {
      target.blur();
      await settle();
    }
    other.focus();
    await settle();
    expect(host.log).toEqual(['touch']);
    if (change === 'removes the chip') host.dishes.set([A]);
    else host.readOnly.set(true);
    await settle();
    expect(document.activeElement).toBe(other);
    expect(host.log).toEqual(['touch']);
    expect(marks()).toEqual([]);
    other.remove();
  });

  it('reports nothing when the whole list goes away with the focus', async () => {
    const { fixture, host } = await visitList(row, [A, B], 'Remove B');
    expect(() => {
      fixture.destroy();
    }).not.toThrow();
    await Promise.resolve();
    expect(host.log).toEqual([]);
  });
});
