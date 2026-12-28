// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { connectSegmentInput } from '../index';

let text = '4';
let segment: HTMLElement;
let disconnect: () => void;
const type = vi.fn<(text: string, event: Event) => void>();
const remove = vi.fn<(key: 'Backspace' | 'Delete', event: Event) => void>();

/** Mounts a segment with the given content; `text` is what it shows. */
function mount(html = text): HTMLElement {
  segment = document.body.appendChild(document.createElement('span'));
  segment.tabIndex = 0;
  segment.innerHTML = html;
  segment.focus();
  disconnect = connectSegmentInput(segment, { text: () => text, type, remove });
  return segment;
}

const start = (): void => {
  segment.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true, data: '' }));
};
const end = (data: string): void => {
  segment.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data }));
};
/** Sends the event before a change and answers whether the browser may write. */
function before(inputType: string, data: string | null, isComposing = false): boolean {
  // Chromium and Firefox do not let a page cancel the text of a composition.
  const cancelable = inputType !== 'insertCompositionText';
  return segment.dispatchEvent(
    new InputEvent('beforeinput', { inputType, data, isComposing, bubbles: true, cancelable }),
  );
}
const after = (inputType: string, data: string | null, isComposing = false): void => {
  segment.dispatchEvent(new InputEvent('input', { inputType, data, isComposing, bubbles: true }));
};
/** One step of a composition in Chromium: the browser writes between the two events. */
function compose(data: string, write: () => void): void {
  before('insertCompositionText', data, true);
  write();
  after('insertCompositionText', data, true);
}
const node = (): Text => segment.firstChild as Text;
const append = (data: string) => (): void => {
  node().data = `4${data}`;
};
const typed = (): string[] => type.mock.calls.map(([value]) => value);
const settle = (): void => {
  vi.runAllTimers();
};

beforeEach(() => {
  vi.useFakeTimers();
  text = '4';
});
afterEach(() => {
  disconnect();
  settle();
  vi.useRealTimers();
  vi.clearAllMocks();
  document.body.innerHTML = '';
});

describe('connectSegmentInput without a composition', () => {
  it('cancels the native edit and sends typed text and the two delete keys', () => {
    mount();
    expect(before('insertText', '6')).toBe(false);
    expect(typed()).toEqual(['6']);
    expect(before('deleteContentBackward', null)).toBe(false);
    expect(before('deleteContentForward', null)).toBe(false);
    expect(remove.mock.calls.map(([key]) => key)).toEqual(['Backspace', 'Delete']);
    expect(before('insertFromPaste', '7')).toBe(false);
    expect(before('insertParagraph', null)).toBe(false);
    expect(typed()).toEqual(['6']);
  });

  it('cancels the edit of a segment without the focus and sends nothing', () => {
    mount().blur();
    expect(before('insertText', '6')).toBe(false);
    expect(typed()).toEqual([]);
  });
});

describe('connectSegmentInput with a composition', () => {
  it('puts the text back in the same node at the end, then sends the composed text', () => {
    const own = mount().firstChild;
    start();
    compose('1', append('1'));
    compose('12', append('12'));
    expect(segment.textContent).toBe('412');
    expect(typed()).toEqual([]);
    end('12');
    expect(segment.textContent).toBe('4');
    expect(segment.firstChild).toBe(own);
    settle();
    expect(typed()).toEqual(['12']);
    expect(type.mock.calls[0]?.[1].type).toBe('compositionend');
  });

  it('brings back a text node that the browser replaced', () => {
    const own = mount().firstChild;
    start();
    compose('6', () => {
      segment.replaceChildren('6', document.createElement('br'));
    });
    end('6');
    expect([...segment.childNodes]).toEqual([own]);
    expect(segment.textContent).toBe('4');
  });

  it('Firefox: takes the last input after the end as no second text', () => {
    mount();
    start();
    before('insertCompositionText', '6', true);
    append('6')();
    end('6');
    after('insertCompositionText', '6');
    settle();
    expect(segment.textContent).toBe('4');
    expect(typed()).toEqual(['6']);
  });

  it('WebKit: takes the delete, the insert and the key after the end as one text', () => {
    mount();
    start();
    compose('6', append('6'));
    before('deleteCompositionText', null, true);
    node().data = '4';
    after('deleteCompositionText', null, true);
    before('insertFromComposition', '6', true);
    append('6')();
    after('insertFromComposition', '6', true);
    end('6');
    segment.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 229 }));
    settle();
    expect(segment.textContent).toBe('4');
    expect(typed()).toEqual(['6']);
  });

  it.each(['insertText', 'insertFromComposition'])('ignores the same text sent again by %s', (inputType) => {
    mount();
    start();
    compose('6', append('6'));
    end('6');
    expect(before(inputType, '6')).toBe(false);
    settle();
    expect(typed()).toEqual(['6']);
    // The same digit typed later is a new one.
    before('insertText', '6');
    expect(typed()).toEqual(['6', '6']);
  });

  it('puts back text that the browser writes after the end', () => {
    mount();
    start();
    compose('6', append('6'));
    end('6');
    before('insertCompositionText', '6');
    append('6')();
    after('insertCompositionText', '6');
    expect(segment.textContent).toBe('4');
    settle();
    expect(typed()).toEqual(['6']);
  });

  it('sends the composed text before the next input', () => {
    mount();
    start();
    compose('1', append('1'));
    end('1');
    before('insertText', '2');
    expect(typed()).toEqual(['1', '2']);
    start();
    compose('3', append('3'));
    end('3');
    segment.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    expect(typed()).toEqual(['1', '2', '3']);
    settle();
    expect(typed()).toEqual(['1', '2', '3']);
  });

  it('changes nothing when the composition is canceled', () => {
    mount();
    start();
    compose('6', append('6'));
    compose('', append(''));
    end('');
    settle();
    expect(segment.textContent).toBe('4');
    expect(typed()).toEqual([]);
  });

  it('leaves Backspace during a composition to the browser', () => {
    mount();
    start();
    compose('12', append('12'));
    expect(before('deleteContentBackward', null, true)).toBe(true);
    append('1')();
    after('deleteContentBackward', null, true);
    end('1');
    settle();
    expect(remove).not.toHaveBeenCalled();
    expect(segment.textContent).toBe('4');
    expect(typed()).toEqual(['1']);
  });

  it.each(['before', 'after'])('changes nothing when the composition ends %s the focus leaves', (order) => {
    mount();
    start();
    compose('6', append('6'));
    if (order === 'before') end('6');
    segment.blur();
    expect(segment.textContent).toBe('4');
    if (order === 'after') {
      before('insertCompositionText', '6', true);
      append('6')();
      end('6');
      after('insertCompositionText', '6');
    }
    settle();
    expect(segment.textContent).toBe('4');
    expect(typed()).toEqual([]);
  });

  it('keeps the text when the focus leaves later than the task of the end', () => {
    mount();
    start();
    compose('6', append('6'));
    end('6');
    settle();
    segment.blur();
    settle();
    expect(typed()).toEqual(['6']);
    expect(segment.textContent).toBe('4');
  });

  it('changes nothing when the window loses the focus', () => {
    mount();
    start();
    compose('6', append('6'));
    segment.dispatchEvent(new FocusEvent('blur'));
    end('6');
    settle();
    expect(segment.textContent).toBe('4');
    expect(typed()).toEqual([]);
  });

  it('normalises full-width letters and digits', () => {
    mount();
    start();
    compose('１２', append('１２'));
    end('１２');
    before('insertText', '１２');
    settle();
    expect(typed()).toEqual(['12']);
  });

  it('puts the text back when the segment goes away during a composition', () => {
    mount();
    start();
    compose('6', append('6'));
    segment.remove();
    disconnect();
    expect(segment.textContent).toBe('4');
    end('6');
    settle();
    expect(typed()).toEqual([]);
  });
});

describe('connectSegmentInput with a composition that stays open', () => {
  /** A day period of an English field. */
  const mountPeriod = (): void => {
    mount('AM');
    // The connection of `mount` waits for the end of a composition.
    disconnect();
    disconnect = connectSegmentInput(segment, {
      text: () => text,
      type,
      remove,
      isComplete: (value) => /[ap]/i.test(value),
    });
  };
  const write = (data: string) => (): void => {
    node().data = `${text}${data}`;
  };
  beforeEach(() => {
    text = 'AM';
  });

  it('sends the text once when it is complete, and drops what is added to it', () => {
    mountPeriod();
    start();
    compose('ｐ', write('ｐ'));
    settle();
    expect(typed()).toEqual(['p']);
    expect(segment.textContent).toBe('AM');
    compose('ｐｍ', write('ｐｍ'));
    settle();
    expect(segment.textContent).toBe('AM');
    end('ｐｍ');
    before('insertText', 'ｐｍ');
    settle();
    segment.blur();
    expect(typed()).toEqual(['p']);
    expect(segment.textContent).toBe('AM');
  });

  it('waits while the text is not complete', () => {
    mountPeriod();
    start();
    compose('x', write('x'));
    settle();
    expect(segment.textContent).toBe('AMx');
    segment.blur();
    settle();
    expect(segment.textContent).toBe('AM');
    expect(typed()).toEqual([]);
  });

  it('sends another complete text of the same composition', () => {
    mountPeriod();
    start();
    compose('p', write('p'));
    settle();
    compose('', write(''));
    settle();
    compose('a', write('a'));
    settle();
    expect(typed()).toEqual(['p', 'a']);
  });

  it('takes a composition that starts again without an end as the same one', () => {
    mountPeriod();
    start();
    compose('p', write('p'));
    settle();
    start();
    compose('m', write('m'));
    settle();
    expect(segment.textContent).toBe('AM');
    expect(typed()).toEqual(['p']);
  });

  it('sends the text of a new composition again', () => {
    mountPeriod();
    for (let round = 0; round < 2; round += 1) {
      start();
      compose('p', write('p'));
      settle();
      end('p');
      settle();
    }
    expect(typed()).toEqual(['p', 'p']);
  });

  it('sends nothing when the composition is canceled, or the focus leaves, in the same task', () => {
    mountPeriod();
    start();
    compose('p', write('p'));
    end('');
    settle();
    start();
    compose('p', write('p'));
    segment.blur();
    settle();
    expect(typed()).toEqual([]);
    expect(segment.textContent).toBe('AM');
  });

  it('keeps the new text of the framework', () => {
    const own = mount('AM').firstChild as Text;
    disconnect();
    type.mockImplementationOnce(() => {
      text = 'PM';
      own.data = text;
    });
    disconnect = connectSegmentInput(segment, { text: () => text, type, remove, isComplete: () => true });
    start();
    compose('p', write('p'));
    settle();
    expect(segment.textContent).toBe('PM');
    compose('pm', write('m'));
    settle();
    expect(segment.textContent).toBe('PM');
    end('pm');
    settle();
    expect([...segment.childNodes]).toEqual([own]);
    expect(segment.textContent).toBe('PM');
    expect(typed()).toEqual(['p']);
  });
});

describe('connectSegmentInput with composed text but no composition', () => {
  it('sends the text after the browser wrote it', () => {
    mount();
    before('insertCompositionText', '6');
    append('6')();
    after('insertCompositionText', '6');
    expect(segment.textContent).toBe('4');
    settle();
    expect(typed()).toEqual(['6']);
  });
});

describe('connectSegmentInput and a render during a composition', () => {
  it('shows the new text when the framework writes in its own node', () => {
    const own = mount().firstChild as Text;
    start();
    compose('6', append('6'));
    text = '9';
    own.data = '9';
    compose('61', () => {
      own.data = '961';
    });
    end('61');
    expect(segment.textContent).toBe('9');
    expect(segment.firstChild).toBe(own);
  });

  it('shows the new text when the framework writes in a node of the browser', () => {
    const own = mount().firstChild;
    start();
    compose('6', () => {
      segment.replaceChildren('6');
    });
    text = '9';
    node().data = '9';
    end('6');
    expect(segment.textContent).toBe('9');
    expect(segment.firstChild).toBe(own);
  });

  it('shows the new text when the framework writes in a node that the browser removed', () => {
    const own = mount('<b>day 4</b>').querySelector('b')?.firstChild as Text;
    start();
    compose('6', () => {
      segment.replaceChildren('6');
    });
    own.data = 'day 9';
    end('6');
    expect(segment.innerHTML).toBe('<b>day 9</b>');
    expect(segment.firstChild?.firstChild).toBe(own);
  });

  it('keeps the new node of a framework that replaces the text', () => {
    mount();
    start();
    compose('6', append('6'));
    text = '9';
    segment.textContent = '9';
    const own = segment.firstChild;
    end('6');
    expect([...segment.childNodes]).toEqual([own]);
    expect(segment.textContent).toBe('9');
  });

  it('keeps a custom child, its new text and the empty nodes around it', () => {
    mount('<b>day 4</b><i>.</i>');
    segment.prepend('');
    const nodes = [...segment.childNodes];
    const own = segment.querySelector('b')?.firstChild as Text;
    start();
    compose('6', () => {
      own.data = 'day 46';
      segment.append('6');
    });
    own.data = 'day 9';
    end('6');
    expect([...segment.childNodes]).toEqual(nodes);
    expect(segment.innerHTML).toBe('<b>day 9</b><i>.</i>');
  });

  it('keeps the element that a custom child changed to', () => {
    mount('<b>day 4</b>');
    start();
    compose('6', () => {
      segment.append('6');
    });
    const next = document.createElement('i');
    next.textContent = 'day 9';
    segment.querySelector('b')?.replaceWith(next);
    end('6');
    expect([...segment.childNodes]).toEqual([next]);
    expect(segment.innerHTML).toBe('<i>day 9</i>');
  });
});
