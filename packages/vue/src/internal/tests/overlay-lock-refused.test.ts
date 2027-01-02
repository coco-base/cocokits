// @vitest-environment jsdom
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { settle } from './lose-focus';
import { setup, stubLockEnvironment, table } from './overlay-lock-fixtures';

stubLockEnvironment();

describe.each(table)('an opening while $name is $lock', ({ overlay, ...lock }) => {
  const { isShown, ways } = overlay;
  const openByUser = async (): Promise<void> => {
    await ways[0]?.act(userEvent.setup());
    await settle();
  };

  it.each(['takes it', 'ignores it', 'answers true'] as const)(
    'reports one false to a parent that opens it during the lock: %s',
    async (answer) => {
      const { reports, set } = await setup(overlay, lock, { open: false, isLocked: true, answer });
      await set({ open: true });
      expect(isShown()).toBe(false);
      expect(reports).toEqual([false]);
      await set({ locked: false });
      expect(isShown()).toBe(false);
      expect(reports).toEqual([false]);
    },
  );

  it('reports one false when the parent opens and locks it in the same render', async () => {
    const { reports, held, set } = await setup(overlay, lock, { open: false });
    await set({ locked: true, open: true });
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false]);
    await set({ locked: false });
    expect(isShown()).toBe(false);
    expect(held()).toBe(false);
    expect(reports).toEqual([false]);
  });

  it('reports nothing when the parent locks and closes it in the same render', async () => {
    const { reports, set } = await setup(overlay, lock, { open: true });
    await set({ locked: true, open: false });
    await set({ locked: false });
    expect(isShown()).toBe(false);
    expect(reports).toEqual([]);
  });

  it('reports nothing when the user tries to open it', async () => {
    const user = userEvent.setup();
    const { reports, set } = await setup(overlay, lock, { isLocked: true });
    for (const { act } of ways) await act(user);
    await settle();
    expect(isShown()).toBe(false);
    await set({ locked: false });
    expect(isShown()).toBe(false);
    expect(reports).toEqual([]);
  });

  it('tells the parent at the end of the lock about a later opening that it refused', async () => {
    const { reports, held, set } = await setup(overlay, lock, { open: true });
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
  });

  it('reports nothing at the end when the parent took the opening back', async () => {
    const { reports, set } = await setup(overlay, lock, { open: true });
    await set({ locked: true });
    await set({ open: true });
    await set({ open: false });
    await set({ locked: false });
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false]);
  });

  // Some locks end in the document before the control hears of it. The opening counts all the same.
  it('opens when the parent ends the lock and opens it in the same render', async () => {
    const { reports, set } = await setup(overlay, lock, { open: true });
    await set({ locked: true });
    await set({ open: true });
    await set({ open: false });
    await set({ locked: false, open: true });
    expect(isShown()).toBe(true);
    expect(reports).toEqual([false]);
  });

  it('does not loop for a parent that opens it again in a watcher before its render', async () => {
    const { reports, held, set } = await setup(overlay, lock, { open: true, answer: 'opens it again' });
    await set({ locked: true });
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false]);
    expect(held()).toBe(true);
    // The overlay never got the false, so there is no changed value and no second refusal.
    await set({ locked: false });
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false]);
  });

  it.each([
    { how: 'the lock closes it', start: { open: true } },
    { how: 'it is locked from the start', start: { open: true, isLocked: true } },
  ])('does not loop for a parent that opens it again after its render: $how', async ({ start }) => {
    const { reports, set } = await setup(overlay, lock, { ...start, answer: 'opens it again after the render' });
    if ('isLocked' in start) {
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
  });

  it('opens over a fixed true of the parent with the first press after the lock', async () => {
    const { reports, set } = await setup(overlay, lock, { open: true, answer: 'ignores it' });
    await set({ locked: true });
    await set({ locked: false });
    expect(isShown()).toBe(false);
    reports.length = 0;
    await openByUser();
    expect(isShown()).toBe(true);
    expect(reports).toEqual([true]);
  });

  it('stays closed when the user opened it and the parent answers true for the first time', async () => {
    const { reports, held, set } = await setup(overlay, lock, { open: false, answer: 'answers true to a close' });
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
    // The answer is an opening that the lock refused.
    expect(reports).toEqual([false, false]);
  });

  it('reports a refused opening again in a second lock', async () => {
    const { reports, held, set } = await setup(overlay, lock, { open: false });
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

  it('reports again in a second lock', async () => {
    const { reports, set } = await setup(overlay, lock, { open: false });
    for (let round = 0; round < 2; round += 1) {
      await set({ open: true });
      expect(isShown()).toBe(true);
      reports.length = 0;
      await set({ locked: true });
      expect(reports).toEqual([false]);
      await set({ locked: false });
      expect(reports).toEqual([false]);
    }
  });
});
