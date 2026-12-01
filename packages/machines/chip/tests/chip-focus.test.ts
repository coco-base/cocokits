// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { getChipFocusAfterRemove, getChipPlace } from '../index';

interface ChipSpec {
  readonly id: string;
  readonly disabled?: boolean;
  readonly selectable?: boolean;
}

const chipHtml = ({ id, disabled, selectable }: ChipSpec): string => {
  const toggle = selectable
    ? `<button type="button" class="cck-chip__content-wrapper" id="${id}-toggle"${disabled ? ' disabled' : ''}>T</button>`
    : '<span class="cck-chip__content-wrapper">T</span>';
  const remove = disabled ? '' : `<button type="button" class="cck-chip__remove" id="${id}-remove">x</button>`;
  return `<div class="cck-chip" id="${id}">${toggle}${remove}</div>`;
};

/** Mounts `before`, the chips in one parent, then `after`; returns the parent. */
function mount(chips: readonly ChipSpec[], before = '', after = ''): HTMLElement {
  document.body.innerHTML = `${before}<div id="row">${chips.map(chipHtml).join('')}</div>${after}`;
  const row = document.getElementById('row');
  if (!row) throw new Error('no row');
  return row;
}

/** Records the place of a chip, detaches it and returns the id of the target. */
function removeAndFind(chipId: string): string | null {
  const chip = document.getElementById(chipId);
  if (!chip) throw new Error(`no ${chipId}`);
  const place = getChipPlace(chip);
  chip.remove();
  return getChipFocusAfterRemove(place)?.id ?? null;
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('getChipPlace', () => {
  it('records the parent and the element before the chip', () => {
    const row = mount([{ id: 'a' }, { id: 'b' }]);
    expect(getChipPlace(document.getElementById('a') as Element)).toEqual({ parent: row, previous: null });
    expect(getChipPlace(document.getElementById('b') as Element).previous).toBe(document.getElementById('a'));
  });
});

describe('getChipFocusAfterRemove', () => {
  const rows: readonly {
    name: string;
    chips: readonly ChipSpec[];
    before?: string;
    after?: string;
    remove: string;
    target: string | null;
  }[] = [
    {
      name: 'chip 1 of 3: the next chip',
      chips: [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
      remove: 'a',
      target: 'b-remove',
    },
    {
      name: 'chip 2 of 3: the chip after',
      chips: [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
      remove: 'b',
      target: 'c-remove',
    },
    {
      name: 'chip 3 of 3: the previous chip',
      chips: [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
      remove: 'c',
      target: 'b-remove',
    },
    {
      name: 'next chip disabled: the one after it',
      chips: [{ id: 'a' }, { id: 'b', disabled: true }, { id: 'c' }],
      remove: 'a',
      target: 'c-remove',
    },
    {
      name: 'selectable next chip: its toggle first',
      chips: [{ id: 'a' }, { id: 'b', selectable: true }],
      remove: 'a',
      target: 'b-toggle',
    },
    {
      name: 'every other chip disabled: the button before the chips',
      chips: [{ id: 'a', disabled: true }, { id: 'b' }, { id: 'c', disabled: true }],
      before: '<button id="before">b</button>',
      after: '<button id="after">a</button>',
      remove: 'b',
      target: 'before',
    },
    {
      name: 'only chip, nothing before: the button after',
      chips: [{ id: 'a' }],
      after: '<button id="after">a</button>',
      remove: 'a',
      target: 'after',
    },
    { name: 'only chip, nothing tabbable', chips: [{ id: 'a' }], remove: 'a', target: null },
  ];

  it.each(rows)('$name', ({ chips, before, after, remove, target }) => {
    mount(chips, before, after);
    expect(removeAndFind(remove)).toBe(target);
  });

  it('finds the spot again when the element before the chip left too', () => {
    mount([{ id: 'a' }, { id: 'b' }, { id: 'c' }]);
    const place = getChipPlace(document.getElementById('b') as Element);
    document.getElementById('a')?.remove();
    document.getElementById('b')?.remove();
    expect(getChipFocusAfterRemove(place)?.id).toBe('c-remove');
  });

  it('returns null when the parent left the document', () => {
    const row = mount([{ id: 'a' }, { id: 'b' }]);
    const place = getChipPlace(document.getElementById('a') as Element);
    row.remove();
    expect(getChipFocusAfterRemove(place)).toBeNull();
  });
});
