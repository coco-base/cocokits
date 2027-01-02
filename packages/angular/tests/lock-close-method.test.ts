import { describe, expect, it } from 'vitest';
import { setup, stubLockEnvironment, table } from './lock-close-fixtures';

stubLockEnvironment();

const fieldset = (): HTMLFieldSetElement => document.querySelector('fieldset') ?? expect.fail('Expected a fieldset.');

describe.each(table)('a close handler that calls the open method: $name, $lock', (row) => {
  it.each([{ hasBlurInRender: false }, { hasBlurInRender: true }])(
    'hears one close and opens nothing, blur in the render: $hasBlurInRender',
    async ({ hasBlurInRender }) => {
      const { reports, isShown, openByUser, openByMethod, set, settle, angularErrors } = await setup(row, {
        reopensByMethod: true,
        hasBlurInRender,
      });
      await openByUser();
      expect(isShown()).toBe(true);
      reports.length = 0;
      await set({ locked: true });
      expect(isShown()).toBe(false);
      expect(reports).toEqual([false]);
      await set({ locked: false });
      expect(isShown()).toBe(false);
      expect(reports).toEqual([false]);
      expect(angularErrors()).toEqual([]);
      openByMethod();
      await settle();
      expect(isShown()).toBe(true);
    },
  );

  it.each([{ hasBlurInRender: false }, { hasBlurInRender: true }])(
    'hears one close when the method opens it in one tick with the lock, blur in the render: $hasBlurInRender',
    async ({ hasBlurInRender }) => {
      const { reports, isShown, openByMethod, set, settle, angularErrors } = await setup(row, {
        reopensByMethod: true,
        hasBlurInRender,
      });
      openByMethod();
      await set({ locked: true });
      expect(isShown()).toBe(false);
      expect(reports.filter((open) => !open)).toEqual([false]);
      reports.length = 0;
      await set({ locked: false });
      expect(isShown()).toBe(false);
      expect(reports).toEqual([]);
      expect(angularErrors()).toEqual([]);
      openByMethod();
      await settle();
      expect(isShown()).toBe(true);
    },
  );
});

// The control hears of its `fieldset` in a microtask, the document knows it at once.
describe.each(table.filter(({ lock }) => lock === 'fieldset'))('the open method and a fieldset: $name', (row) => {
  it('opens nothing and reports nothing before the control knows of the lock', async () => {
    const { reports, isShown, openByMethod, settle } = await setup(row);
    fieldset().disabled = true;
    openByMethod();
    await settle();
    expect(isShown()).toBe(false);
    expect(reports).toEqual([]);
  });

  it('opens after the lock while the element is still disabled by the last render', async () => {
    const { isShown, openByMethod, settle } = await setup(row, { isLocked: true });
    fieldset().disabled = false;
    // The mutation observer has run, and no render yet.
    for (let turn = 0; turn < 5; turn += 1) await Promise.resolve();
    expect(row.opener().matches(':disabled')).toBe(true);
    openByMethod();
    await settle();
    expect(isShown()).toBe(true);
  });
});

// The elements of the control are disabled until it has rendered, and a `legend` is not disabled by its `fieldset`.
describe.each(table.filter(({ lock }) => lock === 'disabled'))('the open method in the unlock render: $name', (row) => {
  it.each([{ isInLegend: false }, { isInLegend: true }])(
    'opens, in the legend of a disabled fieldset: $isInLegend',
    async ({ isInLegend }) => {
      const { isShown, set } = await setup(row, { isLocked: true, opensInUnlockRender: true, isInLegend });
      expect(isShown()).toBe(false);
      await set({ locked: false });
      expect(isShown()).toBe(true);
    },
  );
});
