import { describe, expect, it, vi } from 'vitest';
import * as slice from '../index';
import {
  getSelectOptionGroupProps,
  getSelectOptionProps,
  isSameValue,
  isSelectItemVisible,
  isValueSelected,
  resolveSelectMoveTarget,
  selectedValues,
  selectOptionGroupLabelId,
  shownSelectKeys,
  type SelectItem,
  type SelectListClasses,
  type SelectListEvent,
  type SelectListState,
} from '../index';
import { event } from './fixtures';

const item = (state: SelectListState, index: number): SelectItem => state.items[index] ?? { key: '', value: '' };

const TODAY = [
  'createSelectSearchKeyDown',
  'getSelectCountText',
  'getSelectPreviewValues',
  'getSelectProps',
  'getSelectValueText',
  'isSelectEmpty',
  'isSelectItemVisible',
  'itemLabel',
  'resolveSelectHighlight',
  'resolveSelectTypeahead',
  'selectAnatomy',
  'selectFormValues',
  'selectIds',
  'selectItemId',
  'selectKeymap',
  'selectMeta',
  'selectOptionDescriptionId',
  'selectOptionId',
  'selectSearchKeymap',
  'transitionSelect',
  'valueToFormString',
  'visibleSelectItems',
];
const NEW = [
  'getSelectOptionGroupProps',
  'getSelectOptionProps',
  'isSameValue',
  'isValueSelected',
  'resolveSelectMoveTarget',
  'selectOptionGroupLabelId',
  'selectedValues',
  'shownSelectKeys',
];

/** Only the list slice fields: no Select field is needed to read the list. */
const list = (over: Partial<SelectListState> = {}): SelectListState => ({
  id: 'l1',
  items: [
    { key: 'a', value: 'Apple' },
    { key: 'b', value: 'Banana', disabled: true },
    { key: 'c', value: 'Cherry' },
  ],
  ...over,
});

describe('Select list slice', () => {
  it('exports today values and the new ones, nothing else', () => {
    expect(Object.keys(slice).sort()).toEqual([...TODAY, ...NEW].sort());
  });

  it('reads the value, the filter and the highlight from the slice fields only', () => {
    const state = list({ value: 'Apple', filter: true, query: ' CH ' });
    expect(selectedValues(state)).toEqual(['Apple']);
    expect(isValueSelected(state, 'Apple')).toBe(true);
    expect(isSameValue(list({ isItemEqual: (a, b) => a.length === b.length }), 'ab', 'cd')).toBe(true);
    expect(isSelectItemVisible(state, item(state, 2))).toBe(true);
    expect([...shownSelectKeys(state)]).toEqual(['c']);
  });

  it('moves the highlight over enabled visible options', () => {
    expect(resolveSelectMoveTarget(list({ highlighted: 'a' }), 'ArrowDown')).toBe('c');
    expect(resolveSelectMoveTarget(list(), 'End')).toBe('c');
  });

  it('builds option props that send only the two option events, with the default classes', () => {
    const send = vi.fn<(e: SelectListEvent) => void>();
    const state = list({ value: 'Cherry', highlighted: 'c' });
    const props = getSelectOptionProps(state, item(state, 2), send);
    expect(props.class).toBe('cck-select__option');
    expect(props['aria-selected']).toBe('true');
    props.onClick(event);
    props.onPointerMove(event);
    expect(send.mock.calls.map(([e]) => e.type)).toEqual(['OPTION.CLICK', 'OPTION.POINTER_MOVE']);
  });

  it('takes the classes of another block as the last argument', () => {
    const classes: SelectListClasses = { option: 'x__option', optionGroup: 'x__group' };
    const state = list();
    expect(getSelectOptionProps(state, item(state, 0), vi.fn(), classes).class).toBe('x__option');
    const group = { key: 'g', itemKeys: ['a'] };
    const props = getSelectOptionGroupProps('l1', group, undefined, classes);
    expect(props.class).toBe('x__group');
    expect(props['aria-labelledby']).toBe(selectOptionGroupLabelId('l1', 'g'));
  });
});
