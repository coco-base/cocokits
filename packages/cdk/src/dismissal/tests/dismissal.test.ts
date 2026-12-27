// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { el, escape, layerFor, nativeDialog, press, tick } from './helpers';

describe('Escape', () => {
  it('goes to the topmost layer only and is default-prevented', () => {
    const lower = layerFor([el('a')]);
    const upper = layerFor([el('b')]);
    const event = escape();
    expect(upper.calls).toEqual([['escape', 'keydown']]);
    expect(lower.calls).toEqual([]);
    expect(event.defaultPrevented).toBe(true);
    upper.layer.destroy();
    escape();
    expect(lower.calls).toEqual([['escape', 'keydown']]);
  });

  it('does nothing when the topmost layer does not listen for it', () => {
    const { calls } = layerFor([el('a')], { dismissOn: ['outside-press'] });
    const event = escape();
    expect(calls).toEqual([]);
    expect(event.defaultPrevented).toBe(false);
  });

  it('leaves a keydown that an inner element stopped or prevented alone', () => {
    const { calls } = layerFor([el('a')]);
    const inner = el('inner');
    inner.addEventListener('keydown', (event) => {
      event.stopPropagation();
    });
    escape(inner);
    const prevented = el('prevented');
    prevented.addEventListener('keydown', (event) => {
      event.preventDefault();
    });
    escape(prevented);
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(calls).toEqual([]);
  });

  it('ignores a keydown during IME composition (isComposing or keyCode 229)', () => {
    const { calls } = layerFor([el('a')]);
    escape(document.body, { isComposing: true });
    escape(document.body, { imeKeyCode: 229 });
    expect(calls).toEqual([]);
  });

  it('treats Escape with a modifier key like Escape', () => {
    const { calls } = layerFor([el('a')]);
    escape(document.body, { shiftKey: true });
    expect(calls).toEqual([['escape', 'keydown']]);
  });

  it('still prevents the keydown when the intent is refused', () => {
    const { intents } = layerFor([el('a')], { refuse: true });
    const event = escape();
    expect(intents[0]?.defaultPrevented).toBe(true);
    expect(event.defaultPrevented).toBe(true);
  });

  it('leaves the keydown unprevented while the intent is raised, so a handler can refuse it', () => {
    const seen: boolean[] = [];
    layerFor([el('a')], {
      onDismiss: (intent) => {
        seen.push(intent.event.defaultPrevented);
      },
    });
    escape();
    expect(seen).toEqual([false]);
  });

  it('reaches no layer below an exiting modal and does not close it natively', () => {
    const lower = layerFor([el('l')]);
    const dialog = nativeDialog();
    const modal = layerFor([dialog], { getNativeDialog: () => dialog });
    modal.layer.exit();
    const event = escape();
    expect(modal.calls).toEqual([]);
    expect(lower.calls).toEqual([]);
    expect(event.defaultPrevented).toBe(true);
    modal.layer.destroy();
    escape();
    expect(lower.calls).toEqual([['escape', 'keydown']]);
  });

  it('goes to the layer below an exited non-modal layer at once', () => {
    const lower = layerFor([el('l')]);
    const upper = layerFor([el('u')]);
    upper.layer.exit();
    escape();
    expect(upper.calls).toEqual([]);
    expect(lower.calls).toEqual([['escape', 'keydown']]);
  });
});

describe('native cancel', () => {
  it('routes a close request with no key as an escape intent with the cancel event', () => {
    const dialog = nativeDialog();
    const { calls, intents } = layerFor([dialog], { getNativeDialog: () => dialog });
    const event = new Event('cancel', { cancelable: true });
    dialog.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(calls).toEqual([['escape', 'cancel']]);
    expect(intents[0]?.event).toBe(event);
  });

  it('is not a request when an Escape keydown that an inner element stopped led to it', async () => {
    const dialog = nativeDialog();
    const { calls } = layerFor([dialog], { getNativeDialog: () => dialog });
    const inner = document.createElement('button');
    inner.addEventListener('keydown', (event) => {
      event.stopPropagation();
    });
    dialog.append(inner);
    escape(inner);
    const event = new Event('cancel', { cancelable: true });
    dialog.dispatchEvent(event);
    expect(calls).toEqual([]);
    expect(event.defaultPrevented).toBe(true);
    await tick();
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(calls).toEqual([['escape', 'cancel']]);
  });

  it('goes to the topmost layer, so the dialog stays open under a popover', () => {
    const dialog = nativeDialog();
    const lower = layerFor([dialog], { getNativeDialog: () => dialog });
    const upper = layerFor([el('p')]);
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(upper.calls).toEqual([['escape', 'cancel']]);
    expect(lower.calls).toEqual([]);
  });

  it('is swallowed during the exit of the modal', () => {
    const dialog = nativeDialog();
    const { layer, calls } = layerFor([dialog], { getNativeDialog: () => dialog });
    layer.exit();
    const event = new Event('cancel', { cancelable: true });
    dialog.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(calls).toEqual([]);
  });

  it('leaves the cancel of an unrelated dialog alone', () => {
    layerFor([el('a')]);
    const other = nativeDialog();
    const event = new Event('cancel', { cancelable: true });
    other.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });
});

describe('forced native close', () => {
  const closeEvent = (): Event => new Event('close');

  it('reconciles a close that follows a refused cancel as an escape intent that cannot be refused', () => {
    const dialog = nativeDialog();
    const { calls, intents } = layerFor([dialog], { getNativeDialog: () => dialog, refuse: true });
    dialog.dispatchEvent(new Event('cancel', { cancelable: false }));
    expect(calls).toEqual([['escape', 'cancel']]);
    dialog.dispatchEvent(closeEvent());
    expect(calls).toEqual([
      ['escape', 'cancel'],
      ['escape', 'close'],
    ]);
    expect(intents[1]?.defaultPrevented).toBe(false);
  });

  it('reconciles a close that is delivered in a later task, after any timer (the native close is queued)', async () => {
    const dialog = nativeDialog();
    const { calls } = layerFor([dialog], { getNativeDialog: () => dialog, refuse: true });
    dialog.dispatchEvent(new Event('cancel', { cancelable: false }));
    await tick();
    await tick();
    dialog.dispatchEvent(closeEvent());
    expect(calls).toEqual([
      ['escape', 'cancel'],
      ['escape', 'close'],
    ]);
  });

  it('keeps the mark for its own dialog when another dialog closes first', () => {
    const b = nativeDialog();
    const a = nativeDialog();
    const lower = layerFor([b], { getNativeDialog: () => b });
    const upper = layerFor([a], { getNativeDialog: () => a, refuse: true });
    a.dispatchEvent(new Event('cancel', { cancelable: false }));
    b.dispatchEvent(closeEvent());
    expect(lower.calls).toEqual([]);
    a.dispatchEvent(closeEvent());
    expect(upper.calls).toEqual([
      ['escape', 'cancel'],
      ['escape', 'close'],
    ]);
  });

  it('leaves a close with no refused cancel before it alone (a form method=dialog close)', async () => {
    const dialog = nativeDialog();
    const { calls } = layerFor([dialog], { getNativeDialog: () => dialog, refuse: true });
    dialog.dispatchEvent(closeEvent());
    expect(calls).toEqual([]);
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    await tick();
    dialog.dispatchEvent(closeEvent());
    // A cancel the browser let us prevent does not close the dialog: a later close is some other close.
    expect(calls).toEqual([['escape', 'cancel']]);
  });
});

describe('focus-out', () => {
  function button(): HTMLButtonElement {
    const element = document.createElement('button');
    document.body.append(element);
    return element;
  }

  it('dismisses only a layer that listens for it', async () => {
    const inside = button();
    const outside = button();
    const quiet = layerFor([inside]);
    outside.focus();
    await Promise.resolve();
    expect(quiet.calls).toEqual([]);
    quiet.layer.destroy();
    const loud = layerFor([inside], { dismissOn: ['escape', 'outside-press', 'focus-out'] });
    inside.focus();
    await Promise.resolve();
    expect(loud.calls).toEqual([]);
    outside.focus();
    await Promise.resolve();
    expect(loud.calls).toEqual([['focus-out', 'focusin']]);
  });

  it('ends at a modal', async () => {
    const outside = button();
    const popover = layerFor([el('p')], { dismissOn: ['focus-out'] });
    const dialog = nativeDialog();
    layerFor([dialog], { getNativeDialog: () => dialog });
    outside.focus();
    await Promise.resolve();
    expect(popover.calls).toEqual([]);
  });

  it.each([
    { place: 'the document', parentOfChild: (): Node => document.body },
    { place: 'an open shadow root', parentOfChild: (): Node => el('host').attachShadow({ mode: 'open' }) },
  ])('raises nothing when an element in $place takes the focus before its child layer is added', async (row) => {
    const outer = layerFor([el('outer')], { dismissOn: ['focus-out'] });
    const child = document.createElement('button');
    row.parentOfChild().appendChild(child);
    child.focus();
    const inner = layerFor([child], { dismissOn: ['focus-out'], getParent: () => outer.layer });
    await Promise.resolve();
    expect(outer.calls).toEqual([]);
    expect(inner.calls).toEqual([]);
  });

  it('raises one intent just after the event, with the event that moved the focus', async () => {
    const { calls, intents } = layerFor([el('outer')], { dismissOn: ['focus-out'] });
    const outside = button();
    let event: Event | undefined;
    outside.addEventListener('focusin', (moved) => (event = moved));
    outside.focus();
    expect(calls).toEqual([]);
    await Promise.resolve();
    expect(calls).toEqual([['focus-out', 'focusin']]);
    expect(intents[0]?.event).toBe(event);
  });

  it('raises nothing for a new layer that does not hold the focused element', async () => {
    const outer = layerFor([el('outer')], { dismissOn: ['focus-out'] });
    button().focus();
    const late = layerFor([el('late')], { dismissOn: ['focus-out'], getParent: () => outer.layer });
    await Promise.resolve();
    expect(late.calls).toEqual([]);
    expect(outer.calls).toEqual([['focus-out', 'focusin']]);
  });

  it('goes from the top down, and a refused intent stops the rest', async () => {
    const order: string[] = [];
    const layer = (name: string, refuse: boolean): void => {
      layerFor([el(name)], {
        dismissOn: ['focus-out'],
        onDismiss: (intent) => {
          order.push(name);
          if (refuse) intent.preventDefault();
        },
      });
    };
    layer('bottom', false);
    layer('middle', true);
    layer('top', false);
    button().focus();
    await Promise.resolve();
    expect(order).toEqual(['top', 'middle']);
  });

  it('raises nothing for a layer that was destroyed in between', async () => {
    const lower = layerFor([el('lower')], { dismissOn: ['focus-out'] });
    const upper = layerFor([el('upper')], { dismissOn: ['focus-out'] });
    button().focus();
    upper.layer.destroy();
    await Promise.resolve();
    expect(upper.calls).toEqual([]);
    expect(lower.calls).toEqual([['focus-out', 'focusin']]);
  });
});

describe('lifetime', () => {
  it('removes every listener it added with the last layer and ignores a second destroy', () => {
    const add = vi.spyOn(document, 'addEventListener');
    const remove = vi.spyOn(document, 'removeEventListener');
    const first = layerFor([el('a')]);
    const second = layerFor([el('b')]);
    const added = add.mock.calls.length;
    first.layer.destroy();
    expect(remove).not.toHaveBeenCalled();
    second.layer.destroy();
    second.layer.destroy();
    expect(remove).toHaveBeenCalledTimes(added);
    escape();
    expect(first.calls).toEqual([]);
    expect(second.calls).toEqual([]);
    add.mockRestore();
    remove.mockRestore();
  });

  it('registers nothing while no element exists yet', () => {
    const { layer, calls } = layerFor([]);
    escape();
    layer.exit();
    layer.destroy();
    expect(calls).toEqual([]);
  });

  it('gives a destroyed layer no intent that is already collected', () => {
    const order: string[] = [];
    const lowerLayer = layerFor([el('l')], { onDismiss: () => order.push('lower') });
    layerFor([el('u')], {
      onDismiss: () => {
        order.push('upper');
        lowerLayer.layer.destroy();
      },
    });
    press(el('o'));
    expect(order).toEqual(['upper']);
  });
});
