import { describe, expect, it } from 'vitest';
import { settle } from './lose-focus';
import { newUser, setup, withOneLock, type Case, type Options, type Overlay } from './overlay-lock-fixtures';

async function openByUser({ ways }: Overlay): Promise<void> {
  await ways[0]?.act(newUser());
  await settle();
}

async function opensDuringLock({ overlay, ...row }: Case, answer: Options['answer']): Promise<void> {
  const { reports, set } = await setup(overlay, row, { open: false, isLocked: true, answer });
  await set({ open: true });
  expect(overlay.isShown()).toBe(false);
  expect(reports).toEqual([false]);
  await set({ locked: false });
  expect(overlay.isShown()).toBe(false);
  expect(reports).toEqual([false]);
}

/**
 * The cases of an overlay that is opened during a lock or together with its start or end.
 *
 * @param cases - The overlays with their locks.
 */
export function testRefusedOpening(cases: readonly Case[]): void {
  describe.each(cases)('an opening while $name is $lock', (row) => {
    const { overlay } = row;

    it('reports one false when the parent opens it during the lock', () => opensDuringLock(row, 'takes it'));

    it('reports one false when the parent opens and locks it in the same render', async () => {
      const { reports, held, set } = await setup(overlay, row, { open: false });
      await set({ locked: true, open: true });
      expect(overlay.isShown()).toBe(false);
      expect(reports).toEqual([false]);
      await set({ locked: false });
      expect(overlay.isShown()).toBe(false);
      expect(held()).toBe(false);
      expect(reports).toEqual([false]);
    });

    it('tells the parent at the end of the lock about a later opening that it refused', async () => {
      const { reports, held, set } = await setup(overlay, row, { open: true });
      await set({ locked: true });
      expect(held()).toBe(false);
      for (const open of [true, false, true]) await set({ open });
      expect(overlay.isShown()).toBe(false);
      expect(reports).toEqual([false]);
      expect(held()).toBe(true);
      await set({ locked: false });
      expect(overlay.isShown()).toBe(false);
      expect(reports).toEqual([false, false]);
      expect(held()).toBe(false);
    });

    // Some locks end in the document before the control hears of it. The opening counts all the same.
    it('opens when the parent ends the lock and opens it in the same render', async () => {
      const { reports, set } = await setup(overlay, row, { open: true });
      await set({ locked: true });
      await set({ open: true });
      await set({ open: false });
      await set({ locked: false, open: true });
      expect(overlay.isShown()).toBe(true);
      expect(reports).toEqual([false]);
    });

    it.each([
      { how: 'the lock closes it', start: { open: true } },
      { how: 'it is locked from the start', start: { open: true, isLocked: true } },
    ])('does not loop for a parent that opens it again after its render: $how', async ({ start }) => {
      const { reports, set } = await setup(overlay, row, { ...start, answer: 'opens it again after the render' });
      if ('isLocked' in start) {
        expect(reports).toEqual([]);
        await set({ open: false });
      }
      await set({ locked: true });
      expect(overlay.isShown()).toBe(false);
      expect(reports).toEqual([false]);
      // The report at the end lets this parent pass a changed value, which opens the overlay.
      await set({ locked: false });
      expect(reports).toEqual([false, false]);
      expect(overlay.isShown()).toBe(true);
    });
  });

  describe.each(withOneLock(cases))('an opening while $name is locked in any way', (row) => {
    const { overlay } = row;

    it.each(['ignores it', 'answers true'] as const)(
      'reports one false to a parent that opens it during the lock: %s',
      (answer) => opensDuringLock(row, answer),
    );

    it('reports nothing when the parent locks and closes it in the same render', async () => {
      const { reports, set } = await setup(overlay, row, { open: true });
      await set({ locked: true, open: false });
      await set({ locked: false });
      expect(overlay.isShown()).toBe(false);
      expect(reports).toEqual([]);
    });

    it('reports nothing when the user tries to open it', async () => {
      const user = newUser();
      const { reports, set } = await setup(overlay, row, { isLocked: true });
      for (const { act } of overlay.ways) await act(user);
      await settle();
      expect(overlay.isShown()).toBe(false);
      await set({ locked: false });
      expect(overlay.isShown()).toBe(false);
      expect(reports).toEqual([]);
    });

    it('reports nothing at the end when the parent took the opening back', async () => {
      const { reports, set } = await setup(overlay, row, { open: true });
      await set({ locked: true });
      await set({ open: true });
      await set({ open: false });
      await set({ locked: false });
      expect(overlay.isShown()).toBe(false);
      expect(reports).toEqual([false]);
    });

    it('does not loop for a parent that opens it again in a watcher before its render', async () => {
      const { reports, held, set } = await setup(overlay, row, { open: true, answer: 'opens it again' });
      await set({ locked: true });
      expect(overlay.isShown()).toBe(false);
      expect(reports).toEqual([false]);
      expect(held()).toBe(true);
      // The overlay never got the false, so there is no changed value and no second refusal.
      await set({ locked: false });
      expect(overlay.isShown()).toBe(false);
      expect(reports).toEqual([false]);
    });

    it('opens over a fixed true of the parent with the first press after the lock', async () => {
      const { reports, set } = await setup(overlay, row, { open: true, answer: 'ignores it' });
      await set({ locked: true });
      await set({ locked: false });
      expect(overlay.isShown()).toBe(false);
      reports.length = 0;
      await openByUser(overlay);
      expect(overlay.isShown()).toBe(true);
      expect(reports).toEqual([true]);
    });

    it('reports a refused opening again in a second lock', async () => {
      const { reports, held, set } = await setup(overlay, row, { open: false });
      for (let round = 0; round < 2; round += 1) {
        reports.length = 0;
        await set({ locked: true });
        await set({ open: true });
        expect(overlay.isShown()).toBe(false);
        expect(held()).toBe(false);
        expect(reports).toEqual([false]);
        await set({ locked: false });
        expect(overlay.isShown()).toBe(false);
        expect(reports).toEqual([false]);
      }
    });

    it('reports again in a second lock', async () => {
      const { reports, set } = await setup(overlay, row, { open: false });
      for (let round = 0; round < 2; round += 1) {
        await set({ open: true });
        expect(overlay.isShown()).toBe(true);
        reports.length = 0;
        await set({ locked: true });
        expect(reports).toEqual([false]);
        await set({ locked: false });
        expect(reports).toEqual([false]);
      }
    });
  });

  // Opening a picker by hand takes long, so a picker runs it with one lock.
  const openedByHand = [
    ...cases.filter(({ name }) => !name.endsWith('Picker')),
    ...withOneLock(cases.filter(({ name }) => name.endsWith('Picker'))),
  ];
  describe.each(openedByHand)('an opening as the answer to the close by the lock: $name that is $lock', (row) => {
    const { overlay } = row;

    it('stays closed when the user opened it and the parent answers true for the first time', async () => {
      const { reports, held, set } = await setup(overlay, row, { open: false, answer: 'answers true to a close' });
      await openByUser(overlay);
      expect(overlay.isShown()).toBe(true);
      expect(held()).toBe(false);
      reports.length = 0;
      await set({ locked: true });
      expect(overlay.isShown()).toBe(false);
      expect(held()).toBe(true);
      expect(reports).toEqual([false]);
      await set({ locked: false });
      expect(overlay.isShown()).toBe(false);
      // The answer is an opening that the lock refused.
      expect(reports).toEqual([false, false]);
    });
  });
}
