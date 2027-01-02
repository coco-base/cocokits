import { describe, expect, it } from 'vitest';
import { closed, setup, withOneLock, type Case } from './lock-close-fixtures';

const takesIt = (open: boolean, set: (open: boolean) => void): void => {
  set(open);
};

/**
 * The cases of an overlay that is opened during a lock or together with its start or end.
 *
 * @param cases - The controls with their locks.
 */
export function testRefusedOpening(cases: readonly Case[]): void {
  describe.each(cases)('an opening that a lock refuses: $name, $lock', (row) => {
    it('reports once when the parent opens and locks in one render', async () => {
      const { reports, isShown, held, set } = await setup(row, { open: false, answer: takesIt });
      await set({ locked: true, open: true });
      expect(isShown()).toBe(false);
      expect(reports).toEqual([closed(row)]);
      await set({ locked: false });
      expect(isShown()).toBe(false);
      expect(held()).toBe(false);
      expect(reports).toHaveLength(1);
    });

    it.each([
      { how: 'the lock closes it', start: { open: true } },
      { how: 'it is locked from the start', start: { open: false, isLocked: true } },
    ])('does not loop for a parent that opens it again in an effect: $how', async ({ start }) => {
      const { reports, isShown, set } = await setup(row, { ...start, answer: takesIt, keepsOpen: true });
      await set({ locked: true });
      expect(isShown()).toBe(false);
      expect(reports).toEqual([closed(row)]);
      // The report at the end lets this parent pass a changed value, which opens the overlay.
      await set({ locked: false });
      expect(reports).toEqual([closed(row), closed(row)]);
      expect(isShown()).toBe(true);
    });

    it('tells the parent at the end of the lock about a later opening that it refused', async () => {
      const { reports, isShown, held, set } = await setup(row, {
        open: true,
        answer: (open, setOpen, details) => {
          setOpen(open);
          details?.cancel();
        },
      });
      await set({ locked: true });
      expect(held()).toBe(false);
      await set({ open: true });
      expect(isShown()).toBe(false);
      expect(reports).toEqual([closed(row)]);
      expect(held()).toBe(true);
      await set({ locked: false });
      expect(isShown()).toBe(false);
      expect(reports).toEqual([closed(row), closed(row)]);
      expect(held()).toBe(false);
    });

    // Some locks end in the document before the control hears of it. The opening counts all the same.
    it('opens when the parent ends the lock and opens in one render', async () => {
      const { reports, isShown, set } = await setup(row, { open: true, answer: takesIt });
      await set({ locked: true });
      await set({ open: true });
      await set({ open: false });
      await set({ locked: false, open: true });
      expect(isShown()).toBe(true);
      expect(reports).toEqual([closed(row)]);
    });
  });

  describe.each(withOneLock(cases))('any lock that refuses an opening: $name', (row) => {
    it('reports nothing when the parent locks and closes in one render', async () => {
      const { reports, isShown, set } = await setup(row, { open: true });
      expect(isShown()).toBe(true);
      await set({ locked: true, open: false });
      await set({ locked: false });
      expect(isShown()).toBe(false);
      expect(reports).toEqual([]);
    });

    it('reports nothing when the user tries to open it', async () => {
      const { reports, isShown, openByUser, set } = await setup(row, { isLocked: true });
      await openByUser();
      expect(isShown()).toBe(false);
      await set({ locked: false });
      expect(isShown()).toBe(false);
      expect(reports).toEqual([]);
    });

    it('reports nothing at the end when the parent took the opening back', async () => {
      const { reports, isShown, set } = await setup(row, { open: true, answer: takesIt });
      await set({ locked: true });
      await set({ open: true });
      await set({ open: false });
      await set({ locked: false });
      expect(reports).toHaveLength(1);
      expect(isShown()).toBe(false);
    });

    it('opens over a fixed true of the parent with the first press after the lock', async () => {
      const { reports, isShown, openByUser, set } = await setup(row, { open: true });
      await set({ locked: true });
      await set({ locked: false });
      expect(isShown()).toBe(false);
      reports.length = 0;
      await openByUser();
      expect(isShown()).toBe(true);
      expect(reports.map(([open]) => open)).toEqual([true]);
    });

    it('stays closed when the user opened it and the parent answers true for the first time', async () => {
      const { reports, isShown, openByUser, set } = await setup(row, {
        open: false,
        answer: (open, setOpen) => {
          if (!open) setOpen(true);
        },
      });
      await openByUser();
      reports.length = 0;
      await set({ locked: true });
      expect(reports).toEqual([closed(row)]);
      await set({ locked: false });
      expect(isShown()).toBe(false);
      // The answer is an opening that the lock refused.
      expect(reports).toEqual([closed(row), closed(row)]);
    });

    it('reports again in a second lock', async () => {
      const { reports, openByUser, set } = await setup(row, { open: false, answer: takesIt });
      for (let lock = 0; lock < 2; lock++) {
        await openByUser();
        reports.length = 0;
        await set({ locked: true });
        await set({ locked: false });
        expect(reports).toEqual([closed(row)]);
      }
      for (let lock = 0; lock < 2; lock++) {
        reports.length = 0;
        await set({ locked: true });
        await set({ open: true });
        await set({ locked: false });
        expect(reports).toEqual([closed(row)]);
      }
    });
  });
}
