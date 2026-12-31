import { describe, expect, it } from 'vitest';
import { autocompleteKeymap, autocompleteMeta } from '../index';
import { closed, key, keyOn, opened } from './fixtures';

describe('keyboard: closed', () => {
  it.each([
    ['ArrowDown', {}, 'selected-or-first'],
    ['ArrowUp', {}, 'selected-or-last'],
    ['ArrowDown', { altKey: true }, 'none'],
  ] as const)('%s %j opens with %s and prevents the default', (name, init, initial) => {
    const run = keyOn(closed(), name, init);
    expect(run.sent).toMatchObject({ type: 'INPUT.OPEN', initial });
    expect(run.event.defaultPrevented).toBe(true);
  });

  it('leaves Alt+ArrowUp, Enter, Escape, Tab and text keys alone', () => {
    for (const [name, init] of [
      ['ArrowUp', { altKey: true }],
      ['Enter', {}],
      ['Escape', {}],
      ['Tab', {}],
      ['a', {}],
      ['Home', {}],
      ['Backspace', {}],
    ] as const) {
      const run = keyOn(closed(), name, init);
      expect(run.send).not.toHaveBeenCalled();
      expect(run.event.defaultPrevented).toBe(false);
    }
  });

  it('never opens while disabled or read-only', () => {
    for (const over of [{ disabled: true }, { readOnly: true }]) {
      const run = keyOn(closed(over), 'ArrowDown');
      expect(run.send).not.toHaveBeenCalled();
      expect(run.event.defaultPrevented).toBe(false);
    }
  });
});

describe('keyboard: open', () => {
  it('moves the highlight to the next or previous enabled visible option', () => {
    expect(keyOn(opened({ highlighted: 'cake' }), 'ArrowDown').sent).toMatchObject({
      type: 'LIST.MOVE',
      key: 'burger',
    });
    expect(keyOn(opened({ highlighted: 'burger' }), 'ArrowUp').sent).toMatchObject({ type: 'LIST.MOVE', key: 'cake' });
  });

  it('starts at the first with ArrowDown and at the last with ArrowUp, and does not wrap', () => {
    expect(keyOn(opened(), 'ArrowDown').sent).toMatchObject({ key: 'cake' });
    expect(keyOn(opened(), 'ArrowUp').sent).toMatchObject({ key: 'carrot' });
    const end = keyOn(opened({ highlighted: 'carrot' }), 'ArrowDown');
    expect(end.send).not.toHaveBeenCalled();
    expect(end.event.defaultPrevented).toBe(true);
  });

  it('skips the options the query hides', () => {
    expect(keyOn(opened({ query: 'ca', highlighted: 'cake' }), 'ArrowDown').sent).toMatchObject({ key: 'carrot' });
  });

  it('chooses the highlighted option with Enter and prevents the default', () => {
    const run = keyOn(opened({ highlighted: 'cake' }), 'Enter');
    expect(run.sent).toMatchObject({ type: 'LIST.CHOOSE' });
    expect(run.event.defaultPrevented).toBe(true);
  });

  it('leaves the text with Enter when no option is highlighted, and lets the form submit', () => {
    for (const over of [{ inputValue: 'x' }, { inputValue: 'x', multiple: true, requireSelection: true }]) {
      const run = keyOn(opened(over), 'Enter');
      expect(run.sent).toMatchObject({ type: 'LIST.DISMISS', reason: 'blur' });
      expect(run.event.defaultPrevented).toBe(false);
    }
  });

  it('stops the submit when multiple adds the typed text with Enter, not with an empty text', () => {
    expect(keyOn(opened({ multiple: true, inputValue: 'x' }), 'Enter').event.defaultPrevented).toBe(true);
    expect(keyOn(opened({ multiple: true, inputValue: ' ' }), 'Enter').event.defaultPrevented).toBe(false);
  });

  it('leaves Enter with no highlight to the host that keeps the text', () => {
    const run = keyOn(opened({ keepTextOnClose: true, multiple: true, inputValue: 'x' }), 'Enter');
    expect(run.send).not.toHaveBeenCalled();
    expect(run.event.defaultPrevented).toBe(false);
  });

  it('closes with Escape and Alt+ArrowUp, stops Escape and prevents the default', () => {
    for (const [name, init] of [
      ['Escape', {}],
      ['ArrowUp', { altKey: true }],
    ] as const) {
      const run = keyOn(opened(), name, init);
      expect(run.sent).toMatchObject({ type: 'LIST.DISMISS', reason: 'escape' });
      expect(run.event.defaultPrevented).toBe(true);
    }
  });

  it('closes with Tab and Shift+Tab without taking the key from the browser', () => {
    for (const init of [{}, { shiftKey: true }]) {
      const run = keyOn(opened({ highlighted: 'cake' }), 'Tab', init);
      expect(run.sent).toMatchObject({ type: 'LIST.DISMISS', reason: 'blur' });
      expect(run.event.defaultPrevented).toBe(false);
    }
  });

  it('never takes Home, End, the horizontal arrows, Page keys, printable keys, Backspace or Delete', () => {
    for (const name of [
      'Home',
      'End',
      'ArrowLeft',
      'ArrowRight',
      'PageUp',
      'PageDown',
      'a',
      ' ',
      'Backspace',
      'Delete',
    ]) {
      const run = keyOn(opened({ highlighted: 'cake' }), name);
      expect(run.send).not.toHaveBeenCalled();
      expect(run.event.defaultPrevented).toBe(false);
    }
  });

  it('ignores Alt+ArrowDown while open', () => {
    expect(keyOn(opened(), 'ArrowDown', { altKey: true }).send).not.toHaveBeenCalled();
  });
});

describe('keyboard: ignored events', () => {
  it('ignores a vetoed key, a composing key, Ctrl, Meta and Shift combinations', () => {
    const vetoed = key('ArrowDown');
    vetoed.preventDefault();
    for (const state of [closed(), opened({ highlighted: 'cake' })]) {
      for (const init of [{ isComposing: true }, { ctrlKey: true }, { metaKey: true }, { shiftKey: true }]) {
        expect(keyOn(state, 'ArrowDown', init).send).not.toHaveBeenCalled();
        expect(keyOn(state, 'Escape', init).send).not.toHaveBeenCalled();
      }
    }
    expect(vetoed.defaultPrevented).toBe(true);
  });
});

describe('keymap and meta', () => {
  it('has a meta keyboard row for every binding and a binding for every row', () => {
    const rows = autocompleteMeta.keyboard.map((row) => row.key);
    for (const binding of autocompleteKeymap) expect(rows).toContain(binding.row);
    for (const row of rows) expect(autocompleteKeymap.map((binding) => binding.row)).toContain(row);
  });
});
