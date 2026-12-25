import { describe, expect, it } from 'vitest';
import { createTreeItemKeyDown, treeKeymap, treeMeta, type TreeEvent, type TreeState } from '../index';
import { fakeTypeahead, key, press, stateOf, type Item } from './fixtures';

describe('keymap and meta', () => {
  it('has one meta keyboard row for every binding row, and a binding for every meta row', () => {
    const rows = treeMeta.keyboard.map((row) => `${row.key} | ${row.context}`);
    const bound = treeKeymap.map((binding) => `${binding.row} | ${binding.context}`);
    expect([...bound].sort()).toEqual([...rows].sort());
    expect(treeMeta.keyboard).toHaveLength(13);
  });
});

/** Open: src, app. Visible: src, app, main, util, index, docs, readme. `util` can be made disabled. */
const open = (over: Partial<TreeState<Item>> = {}): TreeState<Item> =>
  stateOf({ expandedKeys: ['src', 'app'], ...over });
const lockUtil = { itemFacts: { util: { disabled: true } } };

type Row = [name: string, at: string, keyName: string, expected: Partial<TreeEvent> | undefined, over?: object];

describe('the element a key belongs to', () => {
  const item = { id: 't1-item-src' };
  const own = { id: 'own' };
  const child = { id: '' };
  const other = { id: 'root' };

  function pressOn(target: object, currentTarget: object, passed?: object, keyName = 'ArrowDown') {
    const sent: TreeEvent[] = [];
    const event = key(keyName);
    Object.defineProperties(event, { target: { value: target }, currentTarget: { value: currentTarget } });
    const state = open({ typeahead: fakeTypeahead(0) });
    createTreeItemKeyDown(state, 'src', (next) => sent.push(next))(event, passed as EventTarget | undefined);
    return { sent, event };
  }

  it.each(['ArrowDown', 'ArrowLeft', 'Enter', ' ', 'a', '*'])('leaves %s on a child of the item alone', (keyName) => {
    for (const passed of [undefined, item]) {
      const { sent, event } = pressOn(child, passed ? other : item, passed, keyName);
      expect(sent).toEqual([]);
      expect(event.defaultPrevented).toBe(false);
    }
  });

  it.each([
    ['the item from currentTarget', item, item, undefined],
    ['the item passed while currentTarget is another element', item, other, item],
    ['an item with its own id', own, own, undefined],
    ['an item with its own id, passed', own, other, own],
  ] as const)('handles a key on %s', (_name, target, currentTarget, passed) => {
    const { sent, event } = pressOn(target, currentTarget, passed);
    expect(sent).toMatchObject([{ type: 'FOCUS.MOVE', key: 'app' }]);
    expect(event.defaultPrevented).toBe(true);
  });
});

describe('keys', () => {
  const rows: Row[] = [
    ['ArrowDown moves to the next node', 'src', 'ArrowDown', { type: 'FOCUS.MOVE', key: 'app' }],
    ['ArrowDown skips a disabled node', 'main', 'ArrowDown', { type: 'FOCUS.MOVE', key: 'index' }, lockUtil],
    ['ArrowDown stops at the last node', 'readme', 'ArrowDown', undefined],
    ['ArrowUp moves to the previous node', 'app', 'ArrowUp', { type: 'FOCUS.MOVE', key: 'src' }],
    ['ArrowUp skips a disabled node', 'index', 'ArrowUp', { type: 'FOCUS.MOVE', key: 'main' }, lockUtil],
    ['ArrowUp stops at the first node', 'src', 'ArrowUp', undefined],
    ['Home goes to the first node', 'docs', 'Home', { type: 'FOCUS.MOVE', key: 'src' }],
    [
      'Home skips a disabled first node',
      'docs',
      'Home',
      { type: 'FOCUS.MOVE', key: 'app' },
      { itemFacts: { src: { disabled: true } } },
    ],
    ['End goes to the last node', 'src', 'End', { type: 'FOCUS.MOVE', key: 'readme' }],
    [
      'End skips a disabled last node',
      'src',
      'End',
      { type: 'FOCUS.MOVE', key: 'docs' },
      { itemFacts: { readme: { disabled: true } } },
    ],
    ['Home on the first node', 'src', 'Home', undefined],
    [
      'ArrowRight opens a closed expandable node',
      'docs',
      'ArrowRight',
      { type: 'ITEM.EXPAND', key: 'docs' },
      { itemFacts: { docs: { expandable: true } } },
    ],
    [
      'ArrowRight on a closed folder',
      'app',
      'ArrowRight',
      { type: 'ITEM.EXPAND', key: 'app' },
      { expandedKeys: ['src'] },
    ],
    ['ArrowRight on an open node goes to the first child', 'src', 'ArrowRight', { type: 'FOCUS.MOVE', key: 'app' }],
    [
      'ArrowRight goes to the first enabled child',
      'app',
      'ArrowRight',
      { type: 'FOCUS.MOVE', key: 'util' },
      { itemFacts: { main: { disabled: true } } },
    ],
    [
      'ArrowRight on an open node without children',
      'docs',
      'ArrowRight',
      undefined,
      { expandedKeys: ['docs'], itemFacts: { docs: { expandable: true } } },
    ],
    ['ArrowRight on a node that cannot open', 'readme', 'ArrowRight', undefined],
    ['ArrowLeft closes an open node', 'src', 'ArrowLeft', { type: 'ITEM.COLLAPSE', key: 'src' }],
    ['ArrowLeft on a closed node goes to the parent', 'main', 'ArrowLeft', { type: 'FOCUS.MOVE', key: 'app' }],
    ['ArrowLeft on a leaf goes to the parent', 'index', 'ArrowLeft', { type: 'FOCUS.MOVE', key: 'src' }],
    ['ArrowLeft with a disabled parent', 'index', 'ArrowLeft', undefined, { itemFacts: { src: { disabled: true } } }],
    ['ArrowLeft at the root level', 'readme', 'ArrowLeft', undefined],
    ['ArrowLeft on a closed root folder', 'src', 'ArrowLeft', undefined, { expandedKeys: [] }],
    ['Enter asks for a click', 'index', 'Enter', { type: 'ITEM.ACTIVATE', key: 'index' }],
    ['Space selects', 'index', ' ', { type: 'ITEM.SELECT', key: 'index' }],
    ['* opens the siblings', 'src', '*', { type: 'ITEM.EXPAND_SIBLINGS', key: 'src' }],
  ];

  it.each(rows)('%s', (_name, at, keyName, expected, over) => {
    const { sent, event } = press(open(over), at, keyName);
    if (expected) expect(sent).toMatchObject(expected);
    else expect(sent).toBeUndefined();
    expect(event.defaultPrevented).toBe(true);
  });

  it('ignores keys with Ctrl, Alt or Meta, composing and prevented keys, and Shift with a named key', () => {
    for (const init of [
      { ctrlKey: true },
      { altKey: true },
      { metaKey: true },
      { isComposing: true },
      { defaultPrevented: true },
    ]) {
      const { sent, event } = press(open(), 'src', 'ArrowDown', init);
      expect(sent).toBeUndefined();
      expect(event.defaultPrevented).toBe(init.defaultPrevented === true);
    }
    expect(press(open(), 'src', 'ArrowDown', { shiftKey: true }).sent).toBeUndefined();
  });

  it('leaves Tab and unknown keys alone', () => {
    for (const name of ['Tab', 'Escape', 'PageDown', 'F2']) {
      const { sent, event } = press(open(), 'src', name);
      expect(sent).toBeUndefined();
      expect(event.defaultPrevented).toBe(false);
    }
  });
});

describe('typeahead', () => {
  it('moves to the node the typeahead finds, with the text of each node', () => {
    const typeahead = fakeTypeahead(5);
    const state = open({
      typeahead,
      readText: (key) => key.toUpperCase(),
      itemFacts: { docs: { textValue: 'Guides' } },
    });
    expect(press(state, 'src', 'g').sent).toMatchObject({ type: 'FOCUS.MOVE', key: 'docs' });
    const texts = ['SRC', 'APP', 'MAIN', 'UTIL', 'INDEX', 'Guides', 'README'];
    expect(typeahead.match).toHaveBeenCalledWith(
      'g',
      texts.map((text) => ({ text, disabled: false })),
      0,
    );
  });

  it('hands disabled nodes to the typeahead as disabled', () => {
    const typeahead = fakeTypeahead(null);
    press(open({ typeahead, ...lockUtil }), 'src', 'u');
    const texts = ['src', 'app', 'main', 'util', 'index', 'docs', 'readme'];
    expect(typeahead.match).toHaveBeenCalledWith(
      'u',
      texts.map((text) => ({ text: '', disabled: text === 'util' })),
      0,
    );
  });

  it('moves nothing when nothing matches, and still stops the default of a typed character', () => {
    const { sent, event } = press(open({ typeahead: fakeTypeahead(null) }), 'src', 'z');
    expect(sent).toBeUndefined();
    expect(event.defaultPrevented).toBe(true);
  });

  it('extends a running search with Space', () => {
    const running = fakeTypeahead(4, true);
    const { sent } = press(open({ typeahead: running }), 'src', ' ');
    expect(sent).toMatchObject({ type: 'FOCUS.MOVE', key: 'index' });
    expect(running.match).toHaveBeenCalledWith(' ', expect.anything(), 0);
  });

  it('selects with Space when no search runs', () => {
    expect(press(open({ typeahead: fakeTypeahead(4, false) }), 'src', ' ').sent).toMatchObject({ type: 'ITEM.SELECT' });
  });
});
