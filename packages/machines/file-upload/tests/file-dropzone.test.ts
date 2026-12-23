import { describe, expect, it } from 'vitest';
import { createFileDropzone, type FileDropzoneDragState, type FileDropzoneOptions } from '../index';

interface Item {
  readonly kind: string;
  readonly type: string;
}

const png: Item = { kind: 'file', type: 'image/png' };
const pdf: Item = { kind: 'file', type: 'application/pdf' };

/** A script-built drag event: only what the dropzone reads. */
function drag(type: string, items: readonly Item[] | 'text' = [png], files: readonly File[] = []): Event {
  const withFiles = items !== 'text';
  const event = new Event(type, { bubbles: true, cancelable: true });
  return Object.assign(event, {
    dataTransfer: {
      types: withFiles ? ['Files'] : ['text/plain'],
      items: withFiles ? items : [{ kind: 'string', type: 'text/plain' }],
      files,
      dropEffect: 'none',
    },
  });
}

const effectOf = (event: Event): string =>
  (event as unknown as { dataTransfer: { dropEffect: string } }).dataTransfer.dropEffect;

function setup(over: { disabled?: boolean; readOnly?: boolean; accept?: string } = {}) {
  const zone = new EventTarget();
  const states: FileDropzoneDragState[] = [];
  const dropped: (readonly File[])[] = [];
  const options: FileDropzoneOptions = {
    isDisabled: () => over.disabled === true,
    isReadOnly: () => over.readOnly === true,
    getAccept: () => over.accept,
    onDragChange: (state) => states.push(state),
    onDrop: (files) => dropped.push(files),
  };
  const dropzone = createFileDropzone(zone as HTMLElement, options);
  const send = (type: string, items?: readonly Item[] | 'text', files?: readonly File[]): Event => {
    const event = drag(type, items, files);
    zone.dispatchEvent(event);
    return event;
  };
  return { send, states, dropped, dropzone, zone };
}

describe('createFileDropzone, enabled (criterion 4)', () => {
  it('enter sets dragging, leave removes it', () => {
    const { send, states } = setup();
    send('dragenter');
    send('dragleave');
    expect(states).toEqual([
      { dragging: true, rejected: false },
      { dragging: false, rejected: false },
    ]);
  });

  it('a move over a child is no leave: enter of the child, leave of the child, leave of the zone', () => {
    const { send, states } = setup();
    send('dragenter');
    send('dragenter');
    send('dragleave');
    expect(states).toEqual([{ dragging: true, rejected: false }]);
    send('dragleave');
    expect(states.at(-1)).toEqual({ dragging: false, rejected: false });
    expect(states).toHaveLength(2);
  });

  it('dragover prevents the default and allows a copy', () => {
    const { send } = setup();
    const event = send('dragover');
    expect(event.defaultPrevented).toBe(true);
    expect(effectOf(event)).toBe('copy');
  });

  it('drop prevents the default, clears the drag and hands over the files', () => {
    const { send, states, dropped } = setup();
    const a = new File(['a'], 'a.png', { type: 'image/png' });
    send('dragenter');
    const event = send('drop', [png], [a]);
    expect(event.defaultPrevented).toBe(true);
    expect(states.at(-1)).toEqual({ dragging: false, rejected: false });
    expect(dropped).toEqual([[a]]);
  });

  it('a drag that ends clears the state', () => {
    const { send, states } = setup();
    send('dragenter');
    send('dragend');
    expect(states.at(-1)).toEqual({ dragging: false, rejected: false });
  });

  it('a drag without files is ignored: no state, no default prevented, no drop', () => {
    const { send, states, dropped } = setup();
    const events = [
      send('dragenter', 'text'),
      send('dragover', 'text'),
      send('dragleave', 'text'),
      send('drop', 'text'),
    ];
    expect(states).toEqual([]);
    expect(dropped).toEqual([]);
    expect(events.map((event) => event.defaultPrevented)).toEqual([false, false, false, false]);
  });

  it('destroy removes the listeners', () => {
    const { send, states, dropzone } = setup();
    dropzone.destroy();
    send('dragenter');
    expect(states).toEqual([]);
  });
});

describe('createFileDropzone, disabled or read-only (criterion 4)', () => {
  it.each([{ disabled: true }, { readOnly: true }])('%j: sets nothing, answers none, takes nothing', (over) => {
    const { send, states, dropped } = setup(over);
    send('dragenter');
    const over1 = send('dragover');
    send('dragleave');
    const a = new File(['a'], 'a.png');
    const dropEvent = send('drop', [png], [a]);
    expect(states).toEqual([]);
    expect(over1.defaultPrevented).toBe(true);
    expect(effectOf(over1)).toBe('none');
    expect(dropEvent.defaultPrevented).toBe(true);
    expect(dropped).toEqual([]);
  });

  it('a drag without files stays ignored while disabled', () => {
    const { send } = setup({ disabled: true });
    expect(send('dragover', 'text').defaultPrevented).toBe(false);
    expect(send('drop', 'text').defaultPrevented).toBe(false);
  });
});

describe('data-drag-reject only when certain (criterion 5)', () => {
  const rejectedAfterEnter = (accept: string | undefined, items: Item[]): boolean => {
    const { send, states } = setup(accept === undefined ? {} : { accept });
    send('dragenter', items);
    return states[0]?.rejected ?? false;
  };

  it.each([
    { name: 'image/* with application/pdf', accept: 'image/*', items: [pdf], expected: true },
    { name: 'image/png with application/pdf', accept: 'image/png', items: [pdf], expected: true },
    { name: 'image/* with image/png', accept: 'image/*', items: [png], expected: false },
    { name: '.png (a name is unknown during a drag)', accept: '.png', items: [pdf], expected: false },
    { name: 'image/*,.png with application/pdf (a dot token)', accept: 'image/*,.png', items: [pdf], expected: false },
    { name: 'image/* with a file of no type', accept: 'image/*', items: [{ kind: 'file', type: '' }], expected: false },
    { name: 'image/* with one fitting and one not', accept: 'image/*', items: [png, pdf], expected: false },
    { name: 'image/* with no file item', accept: 'image/*', items: [], expected: false },
    { name: '*/* with application/pdf', accept: '*/*', items: [pdf], expected: false },
    { name: 'image/png,*/* with application/pdf', accept: 'image/png,*/*', items: [pdf], expected: false },
    { name: 'no accept', accept: undefined, items: [pdf], expected: false },
    { name: 'an empty accept', accept: '', items: [pdf], expected: false },
  ])('$name', ({ accept, items, expected }) => {
    expect(rejectedAfterEnter(accept, items)).toBe(expected);
  });

  it('keeps dragging set while rejected, and clears both on leave', () => {
    const { send, states } = setup({ accept: 'image/*' });
    send('dragenter', [pdf]);
    send('dragleave');
    expect(states).toEqual([
      { dragging: true, rejected: true },
      { dragging: false, rejected: false },
    ]);
  });
});
