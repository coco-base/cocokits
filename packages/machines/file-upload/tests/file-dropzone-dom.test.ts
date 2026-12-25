// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createFileDropzone, type FileDropzoneDragState } from '../index';

const file = new File(['a'], 'a.png', { type: 'image/png' });
const destroyers: (() => void)[] = [];

afterEach(() => {
  for (const destroy of destroyers.splice(0)) destroy();
  document.body.replaceChildren();
});

/** A dropzone on a new element inside `parent`, with what it reported. */
function zoneIn(
  parent: Element,
  lock: { disabled?: boolean; readOnly?: boolean } = {},
  dropHook: (event: DragEvent) => void = () => undefined,
) {
  const element = parent.appendChild(document.createElement('div'));
  const states: FileDropzoneDragState[] = [];
  const dropped: (readonly File[])[] = [];
  const zone = createFileDropzone(element, {
    isDisabled: () => lock.disabled === true,
    isReadOnly: () => lock.readOnly === true,
    getAccept: () => undefined,
    onDragChange: (state) => {
      states.push(state);
    },
    onDrop: (files, event) => {
      dropped.push(files);
      dropHook(event);
    },
  });
  const destroy = (): void => {
    zone.destroy();
  };
  destroyers.push(destroy);
  const dragging = (): boolean => states.at(-1)?.dragging ?? false;
  return { element, states, dropped, dragging, destroy };
}

const childOf = (parent: Element): Element => parent.appendChild(document.createElement('span'));

/** A script-built file drag event on `target`. */
function send(target: Element, type: string): { event: Event; effect: () => string } {
  const event = new Event(type, { bubbles: true, cancelable: true });
  const dataTransfer = { types: ['Files'], items: [{ kind: 'file', type: file.type }], files: [file], dropEffect: '' };
  Object.assign(event, { dataTransfer });
  target.dispatchEvent(event);
  return { event, effect: () => dataTransfer.dropEffect };
}

describe('createFileDropzone, nested dropzones', () => {
  it('only the nearest one sets the drop effect and takes the files', () => {
    const outer = zoneIn(document.body);
    const inner = zoneIn(outer.element);
    expect(send(childOf(inner.element), 'dragover').effect()).toBe('copy');
    send(inner.element, 'drop');
    expect(inner.dropped).toEqual([[file]]);
    expect(outer.dropped).toEqual([]);
  });

  it('the outer one does not prevent again a drop the inner one prevented', () => {
    // A framework that wraps the event reads a later call as the consumer's veto.
    const again = vi.fn();
    const outer = zoneIn(document.body);
    const inner = zoneIn(outer.element, {}, (event) => {
      event.preventDefault = again;
    });
    send(inner.element, 'dragenter');
    const { event } = send(inner.element, 'drop');
    expect(again).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(true);
    expect([inner.dropped, outer.dropped]).toEqual([[[file]], []]);
    expect([outer.dragging(), inner.dragging()]).toEqual([false, false]);
  });

  it.each([
    { fact: 'disabled', lock: { disabled: true } },
    { fact: 'read-only', lock: { readOnly: true } },
  ])('a $fact nearest one keeps the effect none and no file is added', ({ lock }) => {
    const outer = zoneIn(document.body);
    const inner = zoneIn(outer.element, lock);
    expect(send(inner.element, 'dragover').effect()).toBe('none');
    expect(send(inner.element, 'drop').event.defaultPrevented).toBe(true);
    expect([...inner.dropped, ...outer.dropped]).toEqual([]);
  });

  it('a drop on the nearest one clears the drag of both', () => {
    const outer = zoneIn(document.body);
    const inner = zoneIn(outer.element);
    send(inner.element, 'dragenter');
    send(inner.element, 'drop');
    expect([outer.dragging(), inner.dragging()]).toEqual([false, false]);
  });
});

describe('createFileDropzone, consumer veto', () => {
  it('a drop already default prevented adds nothing and clears the drag', () => {
    const zone = zoneIn(document.body);
    const child = childOf(zone.element);
    child.addEventListener('drop', (event) => {
      event.preventDefault();
    });
    send(child, 'dragenter');
    send(child, 'drop');
    expect(zone.dropped).toEqual([]);
    expect(zone.dragging()).toBe(false);
  });

  it('a dragover a consumer prevented still gets the copy effect', () => {
    const zone = zoneIn(document.body);
    const child = childOf(zone.element);
    child.addEventListener('dragover', (event) => {
      event.preventDefault();
    });
    expect(send(child, 'dragover').effect()).toBe('copy');
  });
});

describe('createFileDropzone, the drag leaves or ends', () => {
  it('leave: an entered child that was removed does not hold the drag', () => {
    const zone = zoneIn(document.body);
    const child = childOf(zone.element);
    send(zone.element, 'dragenter');
    send(child, 'dragenter');
    send(zone.element, 'dragleave');
    child.remove();
    send(zone.element, 'dragenter');
    send(zone.element, 'dragleave');
    expect(zone.dragging()).toBe(false);
  });

  it('a move between text runs of one element is no leave', () => {
    const zone = zoneIn(document.body);
    send(zone.element, 'dragenter');
    send(zone.element, 'dragenter');
    send(zone.element, 'dragleave');
    expect(zone.dragging()).toBe(true);
  });

  it.each([
    { name: 'a dragenter outside the zone', type: 'dragenter' },
    { name: 'a dragend on a source outside the zone', type: 'dragend' },
    { name: 'a drop outside the zone', type: 'drop' },
  ])('$name clears the drag', ({ type }) => {
    const zone = zoneIn(document.body);
    const outside = childOf(document.body);
    send(childOf(zone.element), 'dragenter');
    send(outside, type);
    expect(zone.dragging()).toBe(false);
  });

  it('a dragenter inside the zone keeps the drag', () => {
    const zone = zoneIn(document.body);
    send(zone.element, 'dragenter');
    send(childOf(zone.element), 'dragenter');
    expect(zone.dragging()).toBe(true);
  });

  it('destroy removes the listeners of the element and the document', () => {
    const zone = zoneIn(document.body);
    const added = vi.spyOn(document, 'addEventListener');
    const removed = vi.spyOn(document, 'removeEventListener');
    send(zone.element, 'dragenter');
    zone.destroy();
    send(zone.element, 'dragenter');
    const typesOf = (calls: readonly (readonly unknown[])[]): unknown[] => calls.map(([type]) => type);
    expect(typesOf(added.mock.calls)).toEqual(['dragenter', 'dragend', 'drop']);
    expect(typesOf(removed.mock.calls)).toEqual(['dragenter', 'dragend', 'drop']);
    expect(zone.states).toHaveLength(1);
    vi.restoreAllMocks();
  });
});

describe('createFileDropzone, locked during a drag', () => {
  it.each([
    { fact: 'disabled', key: 'disabled' as const },
    { fact: 'read-only', key: 'readOnly' as const },
  ])('$fact: the next dragover reports no drag, and the drag again once unlocked', ({ key }) => {
    const lock = { disabled: false, readOnly: false };
    const zone = zoneIn(document.body, lock);
    send(zone.element, 'dragenter');
    lock[key] = true;
    send(zone.element, 'dragover');
    expect(zone.dragging()).toBe(false);
    lock[key] = false;
    send(zone.element, 'dragover');
    expect(zone.dragging()).toBe(true);
  });
});
