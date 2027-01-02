import { cleanup } from '@testing-library/vue';
import { describe, expect, it } from 'vitest';
import { blurToPage, settle } from './lose-focus';
import { pick } from './mount-helpers';
import { DISABLED, newUser, setup, type Case } from './overlay-lock-fixtures';

/**
 * The cases of a lock that closes an overlay.
 *
 * @param cases - The overlays with their locks.
 */
export function testLockClose(cases: readonly Case[]): void {
  describe.each(cases)('$name that is $lock', ({ overlay, ...lock }) => {
    const { isShown, ways } = overlay;
    const openByUser = async (): Promise<void> => {
      await ways[0]?.act(newUser());
      await settle();
    };

    it('reports the close once to a two-way bound open and no value, and stays closed after the lock', async () => {
      const { reports, onValue, held, set } = await setup(overlay, lock, { open: true });
      expect(isShown()).toBe(true);
      await set({ locked: true });
      expect(isShown()).toBe(false);
      expect(reports).toEqual([false]);
      expect(held()).toBe(false);
      await set({ locked: false });
      expect(isShown()).toBe(false);
      expect(reports).toEqual([false]);
      expect(onValue).not.toHaveBeenCalled();
    });

    it.each([{ hasBlurInRender: false }, { hasBlurInRender: true }])(
      'reports the close once without a bound open, and only the user opens it again: %o',
      async (options) => {
        const { reports, onValue, set } = await setup(overlay, lock, options);
        await openByUser();
        expect(isShown()).toBe(true);
        await set({ locked: true });
        expect(isShown()).toBe(false);
        expect(reports).toEqual([true, false]);
        // The blur that a browser sends one frame after the lock adds nothing.
        if (!options.hasBlurInRender) blurToPage();
        await settle();
        await set({ locked: false });
        expect(isShown()).toBe(false);
        expect(reports).toEqual([true, false]);
        await openByUser();
        expect(isShown()).toBe(true);
        expect(reports).toEqual([true, false, true]);
        expect(onValue).not.toHaveBeenCalled();
      },
    );

    it('closes one that the user opened over an open of false that the parent never changed', async () => {
      const { reports, set } = await setup(overlay, lock, { open: false, answer: 'ignores it' });
      await openByUser();
      expect(isShown()).toBe(true);
      reports.length = 0;
      await set({ locked: true });
      expect(isShown()).toBe(false);
      await set({ locked: false });
      expect(isShown()).toBe(false);
      expect(reports).toEqual([false]);
    });

    it.each(['ignores it', 'answers true'] as const)(
      'stays closed for a parent that still says true (%s), until the parent passes a changed value',
      async (answer) => {
        const { reports, set } = await setup(overlay, lock, { open: true, answer });
        await set({ locked: true });
        expect(isShown()).toBe(false);
        await set({ locked: false });
        expect(isShown()).toBe(false);
        expect(reports).toEqual([false]);
        await set({ open: false });
        await set({ open: true });
        expect(isShown()).toBe(true);
        expect(reports).toEqual([false]);
      },
    );

    it.each([{ open: true }, { defaultOpen: true }])('reports nothing for %o in the first render', async (start) => {
      const { reports, set } = await setup(overlay, lock, { ...start, isLocked: true });
      expect(isShown()).toBe(false);
      await set({ locked: false });
      expect(isShown()).toBe(false);
      expect(reports).toEqual([]);
    });

    it('reports nothing when it was closed already, bound or not', async () => {
      for (const start of [{ open: false }, {}]) {
        const { reports, set } = await setup(overlay, lock, start);
        await set({ locked: true });
        await set({ locked: false });
        expect(reports).toEqual([]);
        cleanup();
      }
    });
  });

  describe.each([...new Set(cases.map(({ overlay }) => overlay))])('$name and its lock', (overlay) => {
    const { isShown, ways } = overlay;

    it.each(ways)('opens again after the lock on $way, and a close by the user is reported', async ({ act }) => {
      const user = newUser();
      const { reports, set } = await setup(overlay, DISABLED, { defaultOpen: true });
      await set({ locked: true });
      await set({ locked: false });
      reports.length = 0;
      await act(user);
      await settle();
      expect(isShown()).toBe(true);
      expect(reports).toEqual([true]);
      await user.keyboard('{Escape}');
      await settle();
      expect(isShown()).toBe(false);
      expect(reports).toEqual([true, false]);
    });
  });

  // A browser can take the focus before the control hears of its fieldset. The popup of a date picker has the focus.
  describe.each(cases.filter(({ name, fieldset }) => fieldset === true && !name.startsWith('Date')))(
    'the blur before the lock is known: $name',
    ({ overlay, ...lock }) => {
      it('counts as the report of the lock: a later opening is answered at the end', async () => {
        const { reports, set } = await setup(overlay, lock, { open: false });
        await overlay.ways[0]?.act(newUser());
        await settle();
        reports.length = 0;
        const fieldset = pick(document.body, 'fieldset') as HTMLFieldSetElement;
        fieldset.disabled = true;
        blurToPage();
        await settle();
        expect(overlay.isShown()).toBe(false);
        expect(reports).toEqual([false]);
        await set({ open: true });
        expect(overlay.isShown()).toBe(false);
        expect(reports).toEqual([false]);
        fieldset.disabled = false;
        await settle();
        expect(overlay.isShown()).toBe(false);
        expect(reports).toEqual([false, false]);
      });
    },
  );
}
