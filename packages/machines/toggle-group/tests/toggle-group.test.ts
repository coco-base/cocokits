import { describe, expect, it, vi } from 'vitest';
import {
  getToggleGroupProps,
  isSameToggleGroupItems,
  isSameToggleGroupValue,
  isToggleGroupValueShapeValid,
  toggleGroupAnatomy,
  toggleGroupKeymap,
  toggleGroupMeta,
  transitionToggleGroup,
  type ToggleGroupEvent,
  type ToggleGroupItem,
  type ToggleGroupState,
} from '../index';

const items: ToggleGroupItem[] = [{ value: 'a' }, { value: 'b' }, { value: 'c' }];
const base = (over: Partial<ToggleGroupState> = {}): ToggleGroupState => ({ items, mounted: true, ...over });
const press = (value: string | undefined): ToggleGroupEvent => ({
  type: 'TOGGLE.PRESS',
  value,
  event: new Event('click'),
});

describe('isSameToggleGroupValue', () => {
  type Row = [string, ToggleGroupState['value'], ToggleGroupState['value'], boolean];
  const rows: Row[] = [
    ['list and equal list', ['a', 'b'], ['a', 'b'], true],
    ['empty lists', [], [], true],
    ['list in another order', ['a', 'b'], ['b', 'a'], false],
    ['list of another length', ['a', 'b'], ['a'], false],
    ['equal texts', 'a', 'a', true],
    ['other texts', 'a', 'b', false],
    ['null and undefined', null, undefined, true],
    ['null and text', null, 'a', false],
    ['text and list', 'a', ['a'], false],
    ['null and empty list', null, [], false],
  ];
  it.each(rows)('%s', (_, a, b, same) => {
    expect(isSameToggleGroupValue(a, b)).toBe(same);
    expect(isSameToggleGroupValue(b, a)).toBe(same);
  });
});

describe('isSameToggleGroupItems', () => {
  type Row = [string, ToggleGroupItem[], ToggleGroupItem[], boolean];
  const rows: Row[] = [
    [
      'equal lists',
      [{ value: 'a' }, { value: 'b', disabled: true }],
      [{ value: 'a' }, { value: 'b', disabled: true }],
      true,
    ],
    ['empty lists', [], [], true],
    ['another order', [{ value: 'a' }, { value: 'b' }], [{ value: 'b' }, { value: 'a' }], false],
    ['another length', [{ value: 'a' }], [{ value: 'a' }, { value: 'b' }], false],
    ['another disabled', [{ value: 'a' }], [{ value: 'a', disabled: true }], false],
  ];
  it.each(rows)('%s', (_, a, b, same) => {
    expect(isSameToggleGroupItems(a, b)).toBe(same);
    expect(isSameToggleGroupItems(b, a)).toBe(same);
  });
});

describe('press table (criterion 2)', () => {
  type Row = [string, ToggleGroupState['value'], boolean, string, boolean, ToggleGroupState['value'] | undefined];
  const rows: Row[] = [
    // mode, start value, multiple, pressed item, disallowEmpty, result
    ['single none, press unpressed', null, false, 'a', false, 'a'],
    ['single none, press unpressed, disallowEmpty', null, false, 'a', true, 'a'],
    ['single empty text, press unpressed', '', false, 'b', false, 'b'],
    ['single empty text, press unpressed, disallowEmpty', '', false, 'b', true, 'b'],
    ['single one, press unpressed', 'a', false, 'b', false, 'b'],
    ['single one, press unpressed, disallowEmpty', 'a', false, 'b', true, 'b'],
    ['single one, press pressed', 'a', false, 'a', false, null],
    ['single one, press pressed, disallowEmpty', 'a', false, 'a', true, undefined],
    ['multiple none, press unpressed', [], true, 'a', false, ['a']],
    ['multiple none, press unpressed, disallowEmpty', [], true, 'a', true, ['a']],
    ['multiple one, press unpressed', ['a'], true, 'b', false, ['a', 'b']],
    ['multiple one, press unpressed, disallowEmpty', ['a'], true, 'b', true, ['a', 'b']],
    ['multiple one, press pressed', ['a'], true, 'a', false, []],
    ['multiple one, press pressed, disallowEmpty', ['a'], true, 'a', true, undefined],
    ['multiple two, press pressed', ['a', 'b'], true, 'a', false, ['b']],
    ['multiple two, press pressed, disallowEmpty', ['a', 'b'], true, 'b', true, ['a']],
    ['multiple two, press unpressed, order is press order', ['c', 'a'], true, 'b', false, ['c', 'a', 'b']],
  ];
  it.each(rows)('%s', (_name, value, multiple, pressed, disallowEmpty, expected) => {
    const result = transitionToggleGroup(base({ value, multiple, disallowEmpty }), press(pressed));
    if (expected === undefined) expect('value' in result).toBe(false);
    else expect(result.value).toEqual(expected);
  });

  it('changes nothing for a Toggle without a value, a disabled one, an unknown one or a disabled group', () => {
    const guarded = base({ items: [{ value: 'a' }, { value: 'd', disabled: true }, {}, { value: '' }] });
    for (const value of [undefined, '', 'd', 'zzz']) expect(transitionToggleGroup(guarded, press(value))).toEqual({});
    expect(transitionToggleGroup({ ...guarded, disabled: true }, press('a'))).toEqual({});
  });

  it('presses over a wrong-shape value as over none', () => {
    expect(transitionToggleGroup(base({ value: ['a'] }), press('b')).value).toBe('b');
    expect(transitionToggleGroup(base({ value: 'a', multiple: true }), press('b')).value).toEqual(['b']);
  });

  it('never changes the list it was given', () => {
    const list = Object.freeze(['a']);
    expect(transitionToggleGroup(base({ value: list, multiple: true }), press('b')).value).toEqual(['a', 'b']);
    expect(list).toEqual(['a']);
  });
});

describe('value shape', () => {
  it.each([
    [null, false, true],
    [undefined, true, true],
    ['', false, true],
    ['a', false, true],
    [['a'], false, false],
    [[], true, true],
    [['a'], true, true],
    ['a', true, false],
    ['', true, false],
  ] as const)('value %j, multiple %s is valid: %s', (value, multiple, valid) => {
    expect(isToggleGroupValueShapeValid({ ...base({ value, multiple }) })).toBe(valid);
  });
});

describe('navigation (criterion 3)', () => {
  const sendOn = (state: ToggleGroupState, current: string, keyName: string, init: object = {}) => {
    const send = vi.fn<(event: ToggleGroupEvent) => void>();
    const event = Object.assign(new Event('keydown', { cancelable: true }), {
      key: keyName,
      isComposing: false,
      ctrlKey: false,
      altKey: false,
      metaKey: false,
      ...init,
    }) as unknown as KeyboardEvent;
    getToggleGroupProps(state, send).root.onKeyDown(event, current);
    return { send, event };
  };
  const focusOf = (state: ToggleGroupState, current: string, keyName: string): string | undefined => {
    const { send } = sendOn(state, current, keyName);
    const event = send.mock.calls[0]?.[0];
    return event ? transitionToggleGroup(state, event).focus : undefined;
  };
  const withDisabledMiddle = [{ value: 'a' }, { value: 'b', disabled: true }, { value: 'c' }, { value: 'd' }];

  it.each([
    ['horizontal', 'ArrowRight', 'ArrowLeft'],
    ['vertical', 'ArrowDown', 'ArrowUp'],
  ] as const)('%s: next and previous skip a disabled neighbour, wrap with loop, stop without', (axis, next, prev) => {
    const state = (loop: boolean) => base({ items: withDisabledMiddle, orientation: axis, loop });
    expect(focusOf(state(true), 'a', next)).toBe('c');
    expect(focusOf(state(true), 'c', next)).toBe('d');
    expect(focusOf(state(true), 'd', next)).toBe('a');
    expect(focusOf(state(true), 'a', prev)).toBe('d');
    expect(focusOf(state(true), 'c', prev)).toBe('a');
    expect(focusOf(state(false), 'd', next)).toBeUndefined();
    expect(focusOf(state(false), 'a', prev)).toBeUndefined();
  });

  it('Home and End focus the first and last enabled Toggle on both axes', () => {
    for (const orientation of ['horizontal', 'vertical'] as const) {
      const state = base({
        items: [{ value: 'a', disabled: true }, ...items.slice(1), { value: 'z', disabled: true }],
        orientation,
      });
      expect(focusOf(state, 'c', 'Home')).toBe('b');
      expect(focusOf(state, 'b', 'End')).toBe('c');
    }
  });

  it('defaults to horizontal and loops by default', () => {
    expect(focusOf(base(), 'c', 'ArrowRight')).toBe('a');
    const vertical = sendOn(base(), 'a', 'ArrowDown');
    expect(vertical.send).not.toHaveBeenCalled();
    expect(vertical.event.defaultPrevented).toBe(false);
  });

  it('leaves the arrows of the other axis, modified keys, prevented keys and composition alone', () => {
    const cases: [string, object][] = [
      ['ArrowDown', {}],
      ['ArrowRight', { ctrlKey: true }],
      ['ArrowRight', { altKey: true }],
      ['ArrowRight', { metaKey: true }],
      ['ArrowRight', { isComposing: true }],
      ['Enter', {}],
      ['PageDown', {}],
    ];
    for (const [keyName, init] of cases) {
      const { send, event } = sendOn(base(), 'a', keyName, init);
      expect(send, keyName).not.toHaveBeenCalled();
      expect(event.defaultPrevented).toBe(false);
    }
    const prevented = new Event('keydown', { cancelable: true });
    Object.assign(prevented, { key: 'ArrowRight', isComposing: false, ctrlKey: false, altKey: false, metaKey: false });
    prevented.preventDefault();
    const send = vi.fn();
    getToggleGroupProps(base(), send).root.onKeyDown(prevented as KeyboardEvent, 'a');
    expect(send).not.toHaveBeenCalled();
  });

  it('prevents the default of a handled key, also when nothing moves', () => {
    const moved = sendOn(base(), 'a', 'ArrowRight');
    expect(moved.event.defaultPrevented).toBe(true);
    const edge = sendOn(base({ loop: false }), 'c', 'ArrowRight');
    expect(edge.event.defaultPrevented).toBe(true);
    expect(edge.send).not.toHaveBeenCalled();
  });

  it('does nothing in a disabled group, off a registered Toggle or from a Toggle without a value', () => {
    expect(sendOn(base({ disabled: true }), 'a', 'ArrowRight').send).not.toHaveBeenCalled();
    expect(sendOn(base(), 'zzz', 'ArrowRight').send).not.toHaveBeenCalled();
    const none = getToggleGroupProps(base(), vi.fn());
    const event = new Event('keydown') as unknown as KeyboardEvent;
    none.root.onKeyDown(event, undefined);
  });

  it('never returns a value from a navigation and ignores an unavailable target', () => {
    const state = base({ items: withDisabledMiddle, value: 'a' });
    const event = { type: 'TOGGLE.NAVIGATE', value: 'c', event: new Event('keydown') } as const;
    expect(transitionToggleGroup(state, event)).toEqual({ focus: 'c' });
    expect(transitionToggleGroup(state, { ...event, value: 'b' })).toEqual({});
    expect(transitionToggleGroup(state, { ...event, value: 'zzz' })).toEqual({});
    expect(transitionToggleGroup({ ...state, disabled: true }, event)).toEqual({});
  });

  it('has a meta keyboard row for every keymap row', () => {
    const rows = toggleGroupMeta.keyboard.map((row) => row.key);
    for (const binding of toggleGroupKeymap) expect(rows).toContain(binding.row);
  });
});

describe('tab stop (criterion 4)', () => {
  const stops = (state: ToggleGroupState): (0 | -1 | undefined)[] =>
    state.items.map((item) => getToggleGroupProps(state, vi.fn()).toggle(item).tabIndex);

  it.each([
    ['none pressed: the first enabled', { value: null }, [0, -1, -1]],
    ['one pressed', { value: 'b' }, [-1, 0, -1]],
    ['two pressed: the first in document order', { value: ['c', 'b'], multiple: true }, [-1, 0, -1]],
    [
      'a disabled pressed one: the first enabled',
      { value: 'a', items: [{ value: 'a', disabled: true }, ...items.slice(1)] },
      [-1, 0, -1],
    ],
    [
      'a pressed Toggle without value cannot be the stop',
      { items: [{}, { value: 'b' }, { value: 'c' }], value: 'c' },
      [-1, -1, 0],
    ],
    ['a disabled group has none', { value: 'a', disabled: true }, [-1, -1, -1]],
    ['a wrong-shape value counts as none', { value: ['b'] }, [0, -1, -1]],
    ['an unknown value counts as none', { value: 'zzz' }, [0, -1, -1]],
    ['before registration there is no tabindex', { mounted: false }, [undefined, undefined, undefined]],
  ] as [string, Partial<ToggleGroupState>, (0 | -1 | undefined)[]][])('%s', (_name, over, expected) => {
    expect(stops(base(over))).toEqual(expected);
  });

  it('gives no stop to a Toggle without a value', () => {
    const state = base({ items: [{}] });
    expect(getToggleGroupProps(state, vi.fn()).toggle({}).tabIndex).toBe(-1);
  });
});

describe('roles and attributes (criterion 5)', () => {
  it('renders the single group', () => {
    const { root, toggle } = getToggleGroupProps(base({ value: 'b' }), vi.fn());
    expect(toggleGroupAnatomy.classes.root).toBe('cck-toggle-group');
    expect(root).toMatchObject({
      class: 'cck-toggle-group',
      role: 'radiogroup',
      'aria-orientation': 'horizontal',
      'data-orientation': 'horizontal',
    });
    expect(root['data-multiple']).toBeUndefined();
    expect(toggle({ value: 'b' })).toMatchObject({ pressed: true, role: 'radio' });
    expect(toggle({ value: 'a' })).toMatchObject({ pressed: false, role: 'radio' });
  });

  it('renders the multiple group with no radio role and no aria-orientation, -required or -invalid', () => {
    const { root, toggle } = getToggleGroupProps(
      base({ multiple: true, value: ['a'], orientation: 'vertical', required: true, invalid: true, touched: true }),
      vi.fn(),
    );
    expect(root.role).toBe('group');
    expect(root['aria-orientation']).toBeUndefined();
    expect(root['aria-required']).toBeUndefined();
    expect(root['aria-invalid']).toBeUndefined();
    expect(root).toMatchObject({
      'data-multiple': '',
      'data-orientation': 'vertical',
      'data-required': '',
      'data-invalid': '',
    });
    expect(toggle({ value: 'a' })).toMatchObject({ pressed: true });
    expect(toggle({ value: 'a' }).role).toBeUndefined();
  });

  it('presses nothing for a value that matches no Toggle, for a wrong shape and for a Toggle without a value', () => {
    for (const state of [base({ value: 'zzz' }), base({ value: ['a'] }), base({ value: 'a', multiple: true })]) {
      const { toggle } = getToggleGroupProps(state, vi.fn());
      expect(items.some((item) => toggle(item).pressed)).toBe(false);
    }
    expect(getToggleGroupProps(base({ value: '' }), vi.fn()).toggle({ value: '' }).pressed).toBe(false);
  });

  it('marks a disabled group and its Toggles', () => {
    const { root, toggle } = getToggleGroupProps(base({ disabled: true }), vi.fn());
    expect(root).toMatchObject({ 'aria-disabled': 'true', 'data-disabled': '' });
    expect(toggle({ value: 'a' }).disabled).toBe(true);
    const own = getToggleGroupProps(base(), vi.fn());
    expect(own.toggle({ value: 'a', disabled: true }).disabled).toBe(true);
    expect(own.toggle({ value: 'a' }).disabled).toBeUndefined();
  });

  it('renders required and invalid on the radiogroup only after touched or submitted', () => {
    const before = getToggleGroupProps(base({ required: true }), vi.fn()).root;
    expect(before).toMatchObject({ 'aria-required': 'true', 'data-required': '' });
    expect(before['aria-invalid']).toBeUndefined();
    expect(before['data-invalid']).toBeUndefined();
    for (const over of [{ touched: true }, { submitted: true }]) {
      const shown = getToggleGroupProps(base({ required: true, ...over }), vi.fn()).root;
      expect(shown).toMatchObject({ 'aria-invalid': 'true', 'data-invalid': '' });
    }
    const filled = getToggleGroupProps(base({ required: true, touched: true, value: 'a' }), vi.fn()).root;
    expect(filled['data-invalid']).toBeUndefined();
  });

  it('declares exactly the data attributes it renders and its role, link and element', () => {
    const { root } = getToggleGroupProps(
      base({ multiple: true, disabled: true, required: true, invalid: true, touched: true }),
      vi.fn(),
    );
    const rendered = Object.keys(root)
      .filter((name) => name.startsWith('data-') && root[name as keyof typeof root] !== undefined)
      .sort();
    expect(rendered).toEqual([...toggleGroupMeta.dataAttrs.root].sort());
    expect(toggleGroupMeta.roles.root).toBe('radiogroup');
    expect(toggleGroupMeta.apg).toBe('https://www.w3.org/WAI/ARIA/apg/patterns/radio/');
    expect(toggleGroupMeta.defaultElements?.root).toBe('div');
  });
});

describe('forms and naming', () => {
  it('gives one hidden input value per pressed value, none when empty', () => {
    expect(getToggleGroupProps(base({ name: 'f', value: 'b' }), vi.fn()).formInput).toEqual({
      name: 'f',
      disabled: undefined,
      required: undefined,
      values: ['b'],
    });
    expect(
      getToggleGroupProps(base({ name: 'f', multiple: true, value: ['c', 'a'] }), vi.fn()).formInput.values,
    ).toEqual(['c', 'a']);
    expect(getToggleGroupProps(base({ name: 'f' }), vi.fn()).formInput.values).toEqual([]);
    expect(getToggleGroupProps(base({ name: 'f', value: 'zzz' }), vi.fn()).formInput.values).toEqual(['zzz']);
  });

  it('gives one empty required input while required and nothing pressed', () => {
    const empty = getToggleGroupProps(base({ name: 'f', required: true }), vi.fn()).formInput;
    expect(empty).toMatchObject({ required: true, values: [''] });
    const filled = getToggleGroupProps(base({ name: 'f', required: true, value: 'a' }), vi.fn()).formInput;
    expect(filled.values).toEqual(['a']);
  });

  it('carries the disabled fact and an empty name is none', () => {
    const parts = getToggleGroupProps(base({ name: '', disabled: true }), vi.fn());
    expect(parts.formInput).toMatchObject({ name: undefined, disabled: true });
  });

  it('is named by aria-label, aria-labelledby or the Label of its field', () => {
    expect(getToggleGroupProps(base(), vi.fn()).named).toBe(false);
    expect(getToggleGroupProps(base({ ariaLabel: 'Text' }), vi.fn()).named).toBe(true);
    expect(getToggleGroupProps(base({ ariaLabelledBy: 'x' }), vi.fn()).named).toBe(true);
    const field = { ids: { label: 'l', control: 'c', feedback: 'fb' }, hasLabel: true };
    const parts = getToggleGroupProps(base(), vi.fn(), field);
    expect(parts.named).toBe(true);
    expect(parts.root['aria-labelledby']).toBe('l');
    expect(parts.control.group).toBe(true);
  });

  it('reports filled and invalid to its field', () => {
    expect(getToggleGroupProps(base({ value: 'a' }), vi.fn()).control.filled).toBe(true);
    expect(getToggleGroupProps(base(), vi.fn()).control.filled).toBe(false);
    expect(getToggleGroupProps(base({ required: true }), vi.fn()).control.invalid).toBe(true);
  });

  it('takes disabled from the field', () => {
    const field = { state: { disabled: true } };
    const parts = getToggleGroupProps(base(), vi.fn(), field);
    expect(parts.toggle({ value: 'a' }).disabled).toBe(true);
    expect(parts.root['aria-disabled']).toBe('true');
    expect(parts.formInput.disabled).toBe(true);
  });
});

describe('keyboard rows (meta)', () => {
  it.each([...toggleGroupMeta.keyboard])('$key says what it does without naming a table', (row) => {
    expect(row.action).not.toMatch(/press table/i);
  });

  it('says the press rule of Space / Enter in words', () => {
    const row = toggleGroupMeta.keyboard.find((entry) => entry.key === 'Space / Enter');
    expect(row?.action).toContain('a press on the pressed Toggle releases it');
    expect(row?.action).toContain('`disallowEmpty` keeps the last pressed Toggle pressed');
    expect(row?.action).toContain('Arrow keys never press.');
  });
});
