// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { captureFocusReturn } from '../index';
import { mount } from './helpers';

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

/** jsdom has no `:modal`: this element matches it. */
function markModal(element: Element): void {
  const real = element.matches.bind(element) as (selector: string) => boolean;
  vi.spyOn(element, 'matches').mockImplementation((selector: string) => selector === ':modal' || real(selector));
}

describe('captureFocusReturn', () => {
  it('focuses the trigger when focus is inside the content', () => {
    const { byId } = mount('<button id="t">t</button><div id="c"><button id="in">in</button></div>');
    const back = captureFocusReturn({ getTrigger: () => byId('t'), getContent: () => byId('c') });
    byId('in').focus();
    back.restore();
    expect(document.activeElement).toBe(byId('t'));
  });

  it('focuses the trigger when focus was lost to the body', () => {
    const { byId } = mount('<button id="t">t</button>');
    const back = captureFocusReturn({ getTrigger: () => byId('t') });
    back.restore();
    expect(document.activeElement).toBe(byId('t'));
  });

  it('leaves focus on another focusable outside the overlay', () => {
    const { byId } = mount('<button id="t">t</button><button id="other">other</button><div id="c"></div>');
    const back = captureFocusReturn({ getTrigger: () => byId('t'), getContent: () => byId('c') });
    byId('other').focus();
    back.restore();
    expect(document.activeElement).toBe(byId('other'));
  });

  it('falls back to the body of the document when the trigger is gone', () => {
    const { byId } = mount('<button id="t">t</button><button id="stray">stray</button>');
    const trigger = byId('t');
    let current: HTMLElement | null = trigger;
    const back = captureFocusReturn({ getTrigger: () => current });
    trigger.remove();
    current = null;
    expect(() => {
      back.restore();
    }).not.toThrow();
    expect(document.activeElement).toBe(document.body);
  });

  it('does nothing after destroy', () => {
    const { byId } = mount('<button id="t">t</button><div id="c"><button id="in">in</button></div>');
    const back = captureFocusReturn({ getTrigger: () => byId('t'), getContent: () => byId('c') });
    byId('in').focus();
    back.destroy();
    back.restore();
    expect(document.activeElement).toBe(byId('in'));
  });
});

describe("captureFocusReturn with restoreTo: 'opener'", () => {
  it('captures in the document it is given before anything is attached, here an iframe document', () => {
    const frame = document.createElement('iframe');
    document.body.append(frame);
    const inner = frame.contentDocument;
    if (!inner) throw new Error('Expected the frame document.');
    inner.body.innerHTML = '<button id="opener">o</button>';
    const opener = inner.getElementById('opener');
    opener?.focus();
    document.body.focus();
    const back = captureFocusReturn({ getTrigger: () => null, restoreTo: 'opener', document: inner });
    inner.body.focus();
    (inner.activeElement as HTMLElement | null)?.blur();
    // The user is in the frame, on no element: jsdom does not follow the focus from one document to the other.
    vi.spyOn(inner, 'hasFocus').mockReturnValue(true);
    back.restore();
    expect(inner.activeElement).toBe(opener);
  });

  it('captures nothing without a document, a trigger or a content', () => {
    const { byId } = mount('<button id="x">x</button>');
    byId('x').focus();
    const back = captureFocusReturn({ getTrigger: () => null, restoreTo: 'opener' });
    expect(() => {
      back.restore();
    }).not.toThrow();
    expect(document.activeElement).toBe(byId('x'));
  });

  it('returns focus to the element that had it when called, not to the trigger', () => {
    const { byId } = mount(
      '<button id="opener">o</button><button id="t">t</button><div id="c"><button id="in">in</button></div>',
    );
    byId('opener').focus();
    const back = captureFocusReturn({ getTrigger: () => byId('t'), getContent: () => byId('c'), restoreTo: 'opener' });
    byId('in').focus();
    back.restore();
    expect(document.activeElement).toBe(byId('opener'));
  });

  it('works with no trigger at all', () => {
    const { byId } = mount('<button id="opener">o</button><div id="c"><button id="in">in</button></div>');
    byId('opener').focus();
    const back = captureFocusReturn({ getTrigger: () => null, getContent: () => byId('c'), restoreTo: 'opener' });
    byId('in').focus();
    back.restore();
    expect(document.activeElement).toBe(byId('opener'));
  });

  it('goes to the body of the document when the opener is gone', () => {
    const { byId } = mount(
      '<button id="opener">o</button><button id="stray">s</button><div id="c"><button id="in">in</button></div>',
    );
    byId('opener').focus();
    const back = captureFocusReturn({ getTrigger: () => null, getContent: () => byId('c'), restoreTo: 'opener' });
    byId('opener').remove();
    byId('in').focus();
    back.restore();
    expect(document.activeElement).toBe(document.body);
  });

  it('uses the trigger when nothing had focus (a button click does not focus in Safari)', () => {
    const { byId } = mount('<button id="t">t</button>');
    const back = captureFocusReturn({ getTrigger: () => byId('t'), restoreTo: 'opener' });
    back.restore();
    expect(document.activeElement).toBe(byId('t'));
  });

  it('is the body when nothing had focus and there is no trigger', () => {
    const { byId } = mount('<div id="c"><button id="in">in</button></div>');
    const back = captureFocusReturn({ getTrigger: () => null, getContent: () => byId('c'), restoreTo: 'opener' });
    byId('in').focus();
    back.restore();
    expect(document.activeElement).toBe(document.body);
  });

  it('still leaves focus alone when the user moved it to another focusable outside', () => {
    const { byId } = mount('<button id="opener">o</button><button id="other">x</button><div id="c"></div>');
    byId('opener').focus();
    const back = captureFocusReturn({ getTrigger: () => null, getContent: () => byId('c'), restoreTo: 'opener' });
    byId('other').focus();
    back.restore();
    expect(document.activeElement).toBe(byId('other'));
  });
});

describe('captureFocusReturn and the scroll position', () => {
  it.each(['trigger', 'opener'] as const)('does not scroll to the %s', (restoreTo) => {
    const { byId } = mount('<button id="t">t</button><div id="c"><button id="in">in</button></div>');
    byId('t').focus();
    const back = captureFocusReturn({ getTrigger: () => byId('t'), getContent: () => byId('c'), restoreTo });
    byId('in').focus();
    const focus = vi.spyOn(byId('t'), 'focus');
    back.restore();
    expect(focus.mock.calls).toEqual([[{ preventScroll: true }]]);
  });

  it('scrolls to the place that restore() is given', () => {
    const { byId } = mount('<button id="t">t</button><button id="place">p</button>');
    const back = captureFocusReturn({ getTrigger: () => byId('t') });
    const focus = vi.spyOn(byId('place'), 'focus');
    back.restore(byId('place'));
    expect(focus.mock.calls).toEqual([[{ preventScroll: false }]]);
    expect(document.activeElement).toBe(byId('place'));
  });

  it('does not scroll to the body when the trigger is gone', () => {
    mount('');
    const focus = vi.spyOn(document.body, 'focus');
    captureFocusReturn({ getTrigger: () => null, document }).restore();
    expect(focus.mock.calls).toEqual([[{ preventScroll: true }]]);
  });
});

describe('captureFocusReturn with a place for the focus', () => {
  const open = (): { byId: (id: string) => HTMLElement; back: ReturnType<typeof captureFocusReturn> } => {
    const { byId } = mount('<button id="t">t</button><button id="place">p</button><button id="other">o</button>');
    byId('t').focus();
    return { byId, back: captureFocusReturn({ getTrigger: () => byId('t') }) };
  };

  it('goes there when the native dialog has given the focus back to the opener', () => {
    const { byId, back } = open();
    back.restore(byId('place'));
    expect(document.activeElement).toBe(byId('place'));
  });

  it('leaves the focus on another element that the user moved to', () => {
    const { byId, back } = open();
    byId('other').focus();
    back.restore(byId('place'));
    expect(document.activeElement).toBe(byId('other'));
  });

  it('stays on the opener that the native dialog gave the focus to when that is the place', () => {
    const { byId, back } = open();
    back.restore(byId('t'));
    expect(document.activeElement).toBe(byId('t'));
  });

  it('stays on the opener that the native dialog gave the focus to when the place takes no focus', () => {
    const { byId, back } = open();
    byId('place').setAttribute('disabled', '');
    back.restore(byId('place'));
    expect(document.activeElement).toBe(byId('t'));
  });

  it('leaves the focus on the opener when there is no such place', () => {
    const { byId, back } = open();
    back.restore(null);
    expect(document.activeElement).toBe(byId('t'));
  });
});

describe('captureFocusReturn when an overlay opened another one', () => {
  /** A menu whose item opens a dialog with no trigger, then closes and takes the item away. */
  function menuOpensDialog(): { menuTrigger: HTMLElement; dialogBack: ReturnType<typeof captureFocusReturn> } {
    const { byId } = mount(
      '<button id="t">t</button><div id="menu"><button id="item">item</button></div><div id="dialog"><button id="close">close</button></div>',
    );
    const menuTrigger = byId('t');
    const menu = byId('menu');
    const dialog = byId('dialog');
    const menuBack = captureFocusReturn({ getTrigger: () => menuTrigger, getContent: () => menu });
    byId('item').focus();
    const dialogBack = captureFocusReturn({ getTrigger: () => null, getContent: () => dialog, restoreTo: 'opener' });
    byId('close').focus();
    menu.remove();
    // The focus is in the dialog, so the menu leaves it there.
    menuBack.restore();
    expect(document.activeElement).toBe(byId('close'));
    return { menuTrigger, dialogBack };
  }

  it('returns to the trigger of the menu whose item opened the dialog, when the item is gone', () => {
    const { menuTrigger, dialogBack } = menuOpensDialog();
    const focus = vi.spyOn(menuTrigger, 'focus');
    dialogBack.restore();
    expect(document.activeElement).toBe(menuTrigger);
    expect(focus.mock.calls).toEqual([[{ preventScroll: true }]]);
  });

  it('falls back to the body when the trigger of the menu is gone too', () => {
    const { menuTrigger, dialogBack } = menuOpensDialog();
    menuTrigger.remove();
    dialogBack.restore();
    expect(document.activeElement).toBe(document.body);
  });

  it('returns to the menu trigger also when the focus was already on the body when the dialog opened', () => {
    const { byId } = mount(
      '<button id="t">t</button><div id="menu"></div><div id="dialog"><button id="close">x</button></div>',
    );
    const menuBack = captureFocusReturn({ getTrigger: () => byId('t'), getContent: () => byId('menu') });
    const dialogBack = captureFocusReturn({
      getTrigger: () => null,
      getContent: () => byId('dialog'),
      restoreTo: 'opener',
    });
    byId('close').focus();
    menuBack.restore();
    dialogBack.restore();
    expect(document.activeElement).toBe(byId('t'));
  });

  it('scrolls to the place of an overlay that this one replaced', () => {
    const { byId } = mount(
      '<button id="place">p</button><div id="first"><button id="in">i</button></div><div id="next"><button id="n1">n</button></div>',
    );
    const capture = (id: string): ReturnType<typeof captureFocusReturn> =>
      captureFocusReturn({ getTrigger: () => null, getContent: () => byId(id), restoreTo: 'opener', document });
    const first = capture('first');
    byId('in').focus();
    const next = capture('next');
    const nextContent = byId('next');
    byId('n1').focus();
    byId('in').remove();
    const focus = vi.spyOn(byId('place'), 'focus');
    first.restore(byId('place'));
    expect(document.activeElement).toBe(nextContent.firstChild);
    next.restore();
    expect(document.activeElement).toBe(byId('place'));
    expect(focus.mock.calls).toEqual([[{ preventScroll: false }]]);
  });

  it('gives no trigger to an overlay that was open before it', () => {
    const { byId } = mount(
      '<button id="opener">o</button><div id="dialog"><button id="in">in</button></div><button id="t">t</button><div id="pop"></div>',
    );
    byId('opener').focus();
    const dialogBack = captureFocusReturn({
      getTrigger: () => null,
      getContent: () => byId('dialog'),
      restoreTo: 'opener',
    });
    const popoverBack = captureFocusReturn({ getTrigger: () => byId('t'), getContent: () => byId('pop') });
    byId('in').focus();
    popoverBack.restore();
    byId('opener').remove();
    dialogBack.restore();
    expect(document.activeElement).toBe(document.body);
  });

  it('keeps a destroyed return out: it gets no stand-in and its content is not read again', () => {
    const { byId } = mount(
      '<button id="t">t</button><div id="menu"></div><div id="dialog"><button id="close">x</button></div>',
    );
    const menuBack = captureFocusReturn({ getTrigger: () => byId('t'), getContent: () => byId('menu') });
    let reads = 0;
    const dialogBack = captureFocusReturn({
      getTrigger: () => null,
      getContent: () => {
        reads += 1;
        return byId('dialog');
      },
      restoreTo: 'opener',
    });
    byId('close').focus();
    dialogBack.destroy();
    reads = 0;
    menuBack.restore();
    expect(reads).toBe(0);
    expect(document.activeElement).toBe(byId('close'));
  });

  /** Every order of the items. */
  const orders = (items: string[]): string[][] =>
    items.length < 2
      ? [items]
      : items.flatMap((item) => orders(items.filter((other) => other !== item)).map((rest) => [item, ...rest]));

  it.each([...orders(['a', 'b', 'c']), ...orders(['a', 'b', 'c', 'd'])].map((order) => [order.join(' '), order]))(
    'returns step by step to what is still there when dialogs opened from each other close in the order %s',
    (_name, order) => {
      mount('<button id="page">page</button>');
      const ids = [...order].sort();
      const find = (id: string): HTMLElement | null => document.getElementById(id);
      find('page')?.focus();
      const returns = new Map<string, ReturnType<typeof captureFocusReturn>>();
      for (const id of ids) {
        returns.set(
          id,
          captureFocusReturn({ getTrigger: () => null, getContent: () => find(id), restoreTo: 'opener', document }),
        );
        mount(`<div id="${id}"><button id="${id}1">x</button></div>`);
        find(`${id}1`)?.focus();
      }
      for (const id of order) {
        const back = returns.get(id);
        const hadFocus = find(id)?.contains(document.activeElement);
        find(id)?.remove();
        back?.restore();
        back?.destroy();
        const below = ids.filter((other) => other < id && find(other)).at(-1);
        if (hadFocus) expect(document.activeElement?.id).toBe(below ? `${below}1` : 'page');
      }
      expect(document.activeElement?.id).toBe('page');
    },
  );

  it('gives no stand-in for an overlay whose return was destroyed', () => {
    const { byId } = mount(
      '<button id="t">t</button><div id="menu"><button id="item">i</button></div><div id="dialog"><button id="close">x</button></div>',
    );
    const menuBack = captureFocusReturn({ getTrigger: () => byId('t'), getContent: () => byId('menu') });
    byId('item').focus();
    const dialog = byId('dialog');
    const dialogBack = captureFocusReturn({ getTrigger: () => null, getContent: () => dialog, restoreTo: 'opener' });
    byId('close').focus();
    menuBack.destroy();
    menuBack.restore();
    byId('menu').remove();
    dialogBack.restore();
    expect(document.activeElement).toBe(document.body);
  });

  /** A closing dialog and a `<dialog>` that opened while it was still shown, so it could not take the focus. */
  function replaced(next: string): { restoreFirst: () => void; restoreNext: () => void } {
    const { byId } = mount(
      `<button id="page">p</button><dialog id="first" open><button id="in">i</button></dialog>${next}`,
    );
    byId('page').focus();
    const capture = (id: string): ReturnType<typeof captureFocusReturn> => {
      const content = byId(id);
      return captureFocusReturn({ getTrigger: () => null, getContent: () => content, restoreTo: 'opener' });
    };
    const first = capture('first');
    byId('in').focus();
    markModal(byId('first'));
    const second = capture('next');
    byId('first').remove();
    return {
      restoreFirst: () => {
        first.restore();
      },
      restoreNext: () => {
        second.restore();
      },
    };
  }

  it.each([
    ['its first control', '<dialog id="next" open><button id="n1">1</button><button id="n2">2</button></dialog>', 'n1'],
    [
      'its `autofocus` element',
      '<dialog id="next" open><button id="n1">1</button><button id="n2" autofocus>2</button></dialog>',
      'n2',
    ],
  ])('moves the focus into a dialog that replaced this one and has no focus yet: to %s', (_name, next, expected) => {
    const { restoreFirst, restoreNext } = replaced(next);
    restoreFirst();
    expect(document.activeElement?.id).toBe(expected);
    restoreNext();
    expect(document.activeElement?.id).toBe('page');
  });

  it.each([
    ['closed', '<dialog id="next"><button>1</button></dialog>'],
    ['closing', '<dialog id="next" open data-state="closed"><button>1</button></dialog>'],
    ['not a dialog', '<div id="next"><button>1</button></div>'],
  ])('returns the focus when the overlay opened later is %s', (_name, next) => {
    replaced(next).restoreFirst();
    expect(document.activeElement?.id).toBe('page');
  });

  it('returns the focus when the dialog opened later is inside this one', () => {
    const { byId } = mount(
      '<button id="page">p</button><dialog id="first" open><dialog id="next" open><button>1</button></dialog></dialog>',
    );
    byId('page').focus();
    const [first] = ['first', 'next'].map((id) =>
      captureFocusReturn({ getTrigger: () => null, getContent: () => byId(id), restoreTo: 'opener' }),
    );
    byId('page').blur();
    first?.restore();
    expect(document.activeElement?.id).toBe('page');
  });

  it('returns the focus to the own trigger when a dialog that stays open beside this one opened later', () => {
    const { byId } = mount(
      '<button id="t1">1</button><button id="t2">2</button><dialog id="first" open><button id="in">i</button></dialog><dialog id="next" open><button>n</button></dialog>',
    );
    const [first] = ['first', 'next'].map((id, index) =>
      captureFocusReturn({ getTrigger: () => byId(`t${String(index + 1)}`), getContent: () => byId(id) }),
    );
    byId('in').focus();
    first?.restore();
    expect(document.activeElement?.id).toBe('t1');
  });

  it('goes on to the next target when its own is in a closed dialog that stays in the document', () => {
    const { byId } = mount(
      '<button id="page">p</button><dialog id="first" open><button id="in">i</button></dialog><dialog id="next" open><button id="n1">n</button></dialog>',
    );
    // jsdom focuses an element that is not rendered; a browser does not.
    byId('in').focus = function (this: HTMLElement) {
      if (this.closest('dialog')?.open) HTMLElement.prototype.focus.call(this);
    };
    const capture = (id: string): ReturnType<typeof captureFocusReturn> =>
      captureFocusReturn({ getTrigger: () => null, getContent: () => byId(id), restoreTo: 'opener' });
    byId('page').focus();
    const first = capture('first');
    byId('in').focus();
    const next = capture('next');
    byId('n1').focus();
    byId('first').removeAttribute('open');
    first.restore();
    next.restore();
    expect(document.activeElement?.id).toBe('page');
  });

  it('goes into the open modal dialog when no target takes the focus, with the ring after a key', () => {
    const { byId } = mount('<button id="page">p</button><dialog id="below" open><button id="b1">b</button></dialog>');
    // The page is blocked.
    byId('page').focus = () => undefined;
    markModal(byId('below'));
    const focus = vi.spyOn(byId('b1'), 'focus');
    const back = captureFocusReturn({ getTrigger: () => byId('page') });
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    back.restore();
    expect(document.activeElement?.id).toBe('b1');
    expect(focus.mock.calls).toEqual([[{ preventScroll: true, focusVisible: true }]]);
  });
});
