import { describe, expect, it } from 'vitest';
import { loseFocusToPage } from './focus-fixtures';
import { closed, settle, setup, withOneLock, type Case, type Options } from './lock-close-fixtures';

/** The user opens it, the lock closes it, and the user opens it again. */
async function opensOnlyByUser(row: Case, isStrict: boolean): Promise<void> {
  const { reports, values, isShown, openByUser, setLocked } = await setup(row, { isStrict });
  await openByUser();
  expect(isShown()).toBe(true);
  expect(reports.map(([open]) => open)).toEqual([true]);
  reports.length = 0;
  await setLocked(true);
  expect(isShown()).toBe(false);
  expect(reports).toEqual([closed(row)]);
  // The blur that a browser sends for the locked element adds nothing.
  await loseFocusToPage();
  await settle();
  expect(reports).toHaveLength(1);
  await setLocked(false);
  expect(isShown()).toBe(false);
  expect(reports).toHaveLength(1);
  reports.length = 0;
  await openByUser();
  expect(isShown()).toBe(true);
  expect(reports.map(([open]) => open)).toEqual([true]);
  expect(values).toEqual([]);
}

const answersTrue = (_: boolean, set: (open: boolean) => void): void => {
  set(true);
};
/** The overlay stays closed after the lock, until the parent passes a changed value. */
async function opensOnlyByChange(row: Case, answer: Options['answer']): Promise<void> {
  const { reports, isShown, setLocked, setOpen } = await setup(row, { open: true, answer });
  expect(isShown()).toBe(true);
  await setLocked(true);
  expect(isShown()).toBe(false);
  expect(reports).toEqual([closed(row)]);
  await setLocked(false);
  expect(isShown()).toBe(false);
  await setOpen(false);
  await setOpen(true);
  expect(isShown()).toBe(true);
  expect(reports).toHaveLength(1);
}

/**
 * The cases of a lock that closes an overlay.
 *
 * @param cases - The controls with their locks.
 */
export function testLockClose(cases: readonly Case[]): void {
  describe.each(cases)('a lock that closes an overlay: $name, $lock', (row) => {
    it('reports once, and only the user opens it again', () => opensOnlyByUser(row, true));

    it('stays closed for a parent that always answers true, until it passes a changed value', () =>
      opensOnlyByChange(row, answersTrue));

    it('reports to a parent that takes the close', async () => {
      const { reports, values, isShown, setLocked, setOpen } = await setup(row, {
        open: true,
        answer: (open, set) => {
          set(open);
        },
      });
      expect(isShown()).toBe(true);
      await setLocked(true);
      expect(reports).toEqual([closed(row)]);
      await setLocked(false);
      expect(isShown()).toBe(false);
      await setOpen(true);
      expect(isShown()).toBe(true);
      expect(reports).toHaveLength(1);
      expect(values).toEqual([]);
    });

    it('reports once when the parent opens it during the lock', async () => {
      const { reports, isShown, setLocked, setOpen } = await setup(row, { open: false, isLocked: true });
      await setOpen(true);
      expect(isShown()).toBe(false);
      expect(reports).toEqual([closed(row)]);
      await setLocked(false);
      expect(isShown()).toBe(false);
      expect(reports).toHaveLength(1);
    });

    it.each([{ open: true }, { defaultOpen: true }])(
      'reports nothing for a lock of the first render: %o',
      async (start) => {
        const { reports, isShown, setLocked } = await setup(row, { ...start, isLocked: true });
        expect(isShown()).toBe(false);
        await setLocked(false);
        expect(isShown()).toBe(false);
        expect(reports).toEqual([]);
      },
    );
  });

  describe.each(withOneLock(cases))('any lock that closes an overlay: $name', (row) => {
    it('reports once without StrictMode, and only the user opens it again', () => opensOnlyByUser(row, false));

    it('stays closed for a parent that ignores the report, until it passes a changed value', () =>
      opensOnlyByChange(row, undefined));

    it('closes one that the user opened over a false `open` of the parent', async () => {
      const { reports, isShown, openByUser, setLocked } = await setup(row, { open: false });
      await openByUser();
      expect(isShown()).toBe(true);
      reports.length = 0;
      await setLocked(true);
      await setLocked(false);
      expect(isShown()).toBe(false);
      expect(reports).toEqual([closed(row)]);
    });

    it('reports nothing when it was closed already', async () => {
      const { reports, setLocked } = await setup(row);
      await setLocked(true);
      await setLocked(false);
      expect(reports).toEqual([]);
    });

    it.skipIf(row.plain)('closes also when the parent cancels', async () => {
      const { reports, isShown, setLocked } = await setup(row, {
        defaultOpen: true,
        answer: (_open, _set, details) => {
          details?.cancel();
        },
      });
      expect(isShown()).toBe(true);
      await setLocked(true);
      expect(isShown()).toBe(false);
      await setLocked(false);
      expect(isShown()).toBe(false);
      expect(reports).toEqual([closed(row)]);
    });
  });
}
