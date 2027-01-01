import { screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { controls, dateTimes, groups, plain, sources, visit } from './disabled-while-focused';
import type { Row, Source } from './disabled-while-focused';
import { stubOverlayApis } from './overlay-stubs';

beforeEach(() => {
  stubOverlayApis();
});
afterEach(() => {
  vi.restoreAllMocks();
});

type Case = Row & { readonly source: Source };
const all: readonly Case[] = [
  ...[...controls, ...groups, ...dateTimes].flatMap((row) => sources.map((source) => ({ ...row, source }))),
  // The remove button of a disabled chip gives the focus to the text box: `chip-list-visit.test.ts`.
  ...groups.filter(({ name }) => !name.includes('remove button')).map((row) => ({ ...row, source: 'item' as const })),
];
/** Its button goes away with the lock, so the focus cannot stay on it. */
const canKeep = ({ name }: Row): boolean => !name.includes('remove button');
/** Every browser takes the focus from the button of a chip that is disabled. */
const isDropped = ({ name, source }: Case): boolean => name.startsWith('Chip list, the') && source === 'item';

describe.each(all)('$name, disabled by $source while it has the focus', (row) => {
  it.skipIf(!canKeep(row) || isDropped(row))(
    'shows no focus, and goes on with the visit when the focus was not lost',
    async () => {
      const { log, locks, settle, marks, leave } = await visit(row);
      locks[row.source].set(true);
      await settle();
      expect(marks()).toEqual([]);
      expect(log).toEqual([]);
      locks[row.source].set(false);
      await settle();
      expect(marks()).toEqual(row.shows);
      expect(log).toEqual([]);
      await leave();
      expect(marks()).toEqual([]);
      expect(log).toEqual(['touch']);
    },
  );

  it('reports one blur when no event tells that the focus was lost, and one for the next visit', async () => {
    const { fixture, log, locks, settle, drop, marks, enter, leave } = await visit(row);
    locks[row.source].set(true);
    fixture.detectChanges();
    drop();
    await settle();
    expect(marks()).toEqual([]);
    expect(log).toEqual(['touch']);
    locks[row.source].set(false);
    await settle();
    expect(marks()).toEqual([]);
    expect(log).toEqual(['touch']);
    await enter();
    expect(marks()).toEqual(row.shows);
    await leave();
    expect(marks()).toEqual([]);
    expect(log).toEqual(['touch', 'touch']);
  });

  it('reports one blur when it is enabled right after the focus was lost without an event', async () => {
    const { fixture, log, locks, settle, drop, marks } = await visit(row);
    locks[row.source].set(true);
    // The control hears of its `fieldset` in a microtask.
    await Promise.resolve();
    fixture.detectChanges();
    drop();
    locks[row.source].set(false);
    await settle();
    expect(marks()).toEqual([]);
    expect(log).toEqual(['touch']);
  });

  it.skipIf(!canKeep(row)).each([
    ['', undefined],
    [', with a render between blur and focusout', 'render'],
    [', with a render after each listener', 'zone'],
  ] as const)('reports one blur when an event tells that the focus was lost%s', async (_name, between) => {
    const { fixture, log, locks, target, settle, drop, tell, marks } = await visit(row);
    const lost = target();
    locks[row.source].set(true);
    fixture.detectChanges();
    drop();
    tell(lost, between);
    await settle();
    expect(marks()).toEqual([]);
    expect(log).toEqual(['touch']);
    locks[row.source].set(false);
    await settle();
    expect(marks()).toEqual([]);
    expect(log).toEqual(['touch']);
  });
});

describe.each(controls)('$name, read-only while it has the focus', (row) => {
  it('keeps the focus and reports nothing', async () => {
    const { log, readonly, target, settle, marks } = await visit(row);
    const focused = target();
    readonly.set(true);
    await settle();
    expect(document.activeElement).toBe(focused);
    expect(marks()).toEqual(row.shows);
    expect(log).toEqual([]);
  });
});

describe.each(plain)('$name on its own, disabled while it has the focus', (row) => {
  it('shows no focus fact and takes the focus again', async () => {
    const { fixture, locks, settle, drop, marks, enter, target } = await visit(row);
    locks.own.set(true);
    fixture.detectChanges();
    drop();
    await settle();
    expect(marks()).toEqual([]);
    locks.own.set(false);
    await settle();
    await enter();
    expect(document.activeElement).toBe(target());
  });
});

describe.each(controls.filter(({ name }) => ['Select', 'Autocomplete'].includes(name)))(
  '$name, disabled while its list is open',
  (row) => {
    /** Opens the list with a highlighted option and forgets the reports of the opening. */
    const openList = async () => {
      const view = await visit(row);
      await userEvent.setup().keyboard('{ArrowDown}');
      await screen.findByRole('listbox');
      await view.settle();
      expect(view.log).toEqual(['open true']);
      view.log.length = 0;
      return view;
    };

    it.each(sources)('closes with one report and stays closed, disabled by %s', async (source) => {
      const { fixture, log, locks, settle, drop, marks } = await openList();
      locks[source].set(true);
      fixture.detectChanges();
      drop();
      await settle();
      expect(screen.queryByRole('listbox')).toBeNull();
      expect(log).toEqual(['open false', 'touch']);
      locks[source].set(false);
      await settle();
      expect(screen.queryByRole('listbox')).toBeNull();
      expect(marks()).toEqual([]);
      expect(log).toEqual(['open false', 'touch']);
    });

    it.each(sources)('stays closed when the focus was not lost, disabled by %s', async (source) => {
      const { log, locks, settle, marks } = await openList();
      locks[source].set(true);
      await settle();
      expect(screen.queryByRole('listbox')).toBeNull();
      locks[source].set(false);
      await settle();
      expect(screen.queryByRole('listbox')).toBeNull();
      expect(marks()).toEqual(row.shows);
      expect(log).toEqual(['open false']);
    });

    it('closes with no choice when the fieldset takes the focus at once', async () => {
      const { log, target, settle, drop, tell, fieldset } = await openList();
      fieldset().disabled = true;
      drop();
      tell(target());
      await settle();
      expect(screen.queryByRole('listbox')).toBeNull();
      expect(log).toEqual(['open false', 'touch']);
    });
  },
);
