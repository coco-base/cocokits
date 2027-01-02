import { describe, expect, it } from 'vitest';
import { answersTrue, setup, stubLockEnvironment, table, takesIt } from './lock-close-fixtures';

stubLockEnvironment();

const bound = table.filter(({ open }) => open);

describe.each(table)('an opening by the user during the lock: $name, $lock', (row) => {
  it('is refused without a report', async () => {
    const { reports, isShown, openByUser, set } = await setup(row, { isLocked: true });
    await openByUser();
    expect(isShown()).toBe(false);
    await set({ locked: false });
    expect(isShown()).toBe(false);
    expect(reports).toEqual([]);
  });
});

describe.each(bound)('an opening by the parent during the lock: $name, $lock', (row) => {
  it.each([
    { how: 'takes the report', answer: takesIt },
    { how: 'ignores the report', answer: undefined },
    { how: 'always answers true', answer: answersTrue },
  ])('is answered with one false for a parent that $how', async ({ answer }) => {
    const { reports, isShown, set, angularErrors } = await setup(row, { open: false, isLocked: true, answer });
    await set({ open: true });
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false]);
    await set({ locked: false });
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false]);
    expect(angularErrors()).toEqual([]);
  });

  it('is answered with one false when it comes in one render with the lock', async () => {
    const { reports, held, isShown, set } = await setup(row, { open: false, answer: takesIt });
    await set({ locked: true, open: true });
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false]);
    await set({ locked: false });
    expect(isShown()).toBe(false);
    expect(held()).toBe(false);
    expect(reports).toEqual([false]);
  });

  it('is told at the end of the lock when it is not the first one', async () => {
    const { reports, held, isShown, set, angularErrors } = await setup(row, { open: true, answer: takesIt });
    await set({ locked: true });
    expect(held()).toBe(false);
    for (const open of [true, false, true]) await set({ open });
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false]);
    expect(held()).toBe(true);
    await set({ locked: false });
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false, false]);
    expect(held()).toBe(false);
    expect(angularErrors()).toEqual([]);
  });

  it('is not told at the end when the parent took it back', async () => {
    const { reports, isShown, set } = await setup(row, { open: true, answer: takesIt });
    await set({ locked: true });
    for (const open of [true, false]) await set({ open });
    await set({ locked: false });
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false]);
  });

  // A fieldset ends its lock in the document before the control hears of it. The opening counts all the same.
  it('opens when it comes in one render with the end of the lock', async () => {
    const { reports, isShown, set } = await setup(row, { open: true, answer: takesIt });
    await set({ locked: true });
    for (const open of [true, false]) await set({ open });
    await set({ locked: false, open: true });
    expect(isShown()).toBe(true);
    expect(reports).toEqual([false]);
  });

  it.each([{ isLocked: false }, { isLocked: true }, { isLocked: true, isInLegend: true }])(
    'opens when it is the first one and comes with the end of the lock: %o',
    async (start) => {
      const { reports, isShown, set, angularErrors } = await setup(row, { ...start, open: false, answer: takesIt });
      await set({ locked: true });
      await set({ locked: false, open: true });
      expect(isShown()).toBe(true);
      expect(reports).toEqual([]);
      expect(angularErrors()).toEqual([]);
    },
  );

  it('is told again in a second lock', async () => {
    const { reports, held, isShown, set } = await setup(row, { open: false, answer: takesIt });
    for (let round = 0; round < 2; round += 1) {
      reports.length = 0;
      await set({ locked: true });
      await set({ open: true });
      expect(isShown()).toBe(false);
      expect(held()).toBe(false);
      expect(reports).toEqual([false]);
      await set({ locked: false });
      expect(isShown()).toBe(false);
      expect(reports).toEqual([false]);
    }
  });

  it.each([{ hasBlurInRender: false }, { hasBlurInRender: true }])(
    'is told at the end when it is the first true that the parent answers, blur in the render: $hasBlurInRender',
    async ({ hasBlurInRender }) => {
      const answer: typeof takesIt = (open, next) => {
        if (!open) next(true);
      };
      const { reports, held, isShown, openByUser, set } = await setup(row, { open: false, answer, hasBlurInRender });
      await openByUser();
      expect(isShown()).toBe(true);
      expect(held()).toBe(false);
      reports.length = 0;
      await set({ locked: true });
      expect(isShown()).toBe(false);
      expect(held()).toBe(true);
      expect(reports).toEqual([false]);
      await set({ locked: false });
      expect(isShown()).toBe(false);
      expect(reports).toEqual([false, false]);
    },
  );
});

describe.each(bound)('a parent that opens it again in an effect: $name, $lock', (row) => {
  it('does not loop when the effect runs before its render', async () => {
    const { reports, held, isShown, set, angularErrors } = await setup(row, {
      open: true,
      answer: takesIt,
      reopens: 'before its render',
    });
    await set({ locked: true });
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false]);
    expect(held()).toBe(true);
    // The overlay never got the false, so there is no changed value and no second refusal.
    await set({ locked: false });
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false]);
    expect(angularErrors()).toEqual([]);
  });

  it.each([{ isLocked: false }, { isLocked: true }])(
    'does not loop when the effect runs after its render, locked from the start: $isLocked',
    async ({ isLocked }) => {
      const { reports, isShown, set, angularErrors } = await setup(row, {
        open: true,
        isLocked,
        answer: takesIt,
        reopens: 'after its render',
      });
      if (isLocked) {
        expect(reports).toEqual([]);
        await set({ open: false });
      }
      await set({ locked: true });
      expect(isShown()).toBe(false);
      expect(reports).toEqual([false]);
      // The report at the end lets this parent pass a changed value, which opens the overlay.
      await set({ locked: false });
      expect(reports).toEqual([false, false]);
      expect(isShown()).toBe(true);
      expect(angularErrors()).toEqual([]);
    },
  );
});
