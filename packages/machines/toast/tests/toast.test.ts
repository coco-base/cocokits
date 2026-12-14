// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { baseIcons, defaultPartIcons } from '@cocokits/icons';
import { getToastProps, toastAnatomy, toastLabels, toastMeta, type ToastObject, type ToastState } from '../index';

const toast: ToastObject = { id: 't1', open: true, limited: false, title: 'Saved', description: 'All done' };
const state = (patch: Partial<ToastState> = {}, toastPatch: Partial<ToastObject> = {}): ToastState => ({
  toast: { ...toast, ...toastPatch },
  ...patch,
});
const key = (init: KeyboardEventInit): KeyboardEvent => new KeyboardEvent('keydown', { cancelable: true, ...init });

describe('classes and ids', () => {
  it('renders the part classes of the anatomy and the ids of the title and description', () => {
    const parts = getToastProps(state(), vi.fn());
    expect(toastAnatomy.classes).toMatchObject({
      viewport: 'cck-toast__viewport',
      root: 'cck-toast',
      title: 'cck-toast__title',
      description: 'cck-toast__description',
      action: 'cck-toast__action',
      close: 'cck-toast__close',
    });
    expect(parts.viewport.class).toBe('cck-toast__viewport');
    expect(parts.root.class).toBe('cck-toast');
    expect(parts.title).toEqual({ class: 'cck-toast__title', id: 't1-title' });
    expect(parts.description).toEqual({ class: 'cck-toast__description', id: 't1-description' });
    expect(parts.action.class).toBe('cck-toast__action');
    expect(parts.close.class).toBe('cck-toast__close');
  });
});

describe('icon', () => {
  it('renders the class of the icon part, hidden from screen readers, and declares it in the meta', () => {
    expect(toastAnatomy.classes.icon).toBe('cck-toast__icon');
    expect(getToastProps(state({}, { icon: 'info' }), vi.fn()).icon).toEqual({
      class: 'cck-toast__icon',
      'aria-hidden': 'true',
    });
    expect(toastMeta.dataAttrs.icon).toEqual([]);
    expect(toastMeta.roles.icon).toBeNull();
    expect(toastMeta.defaultElements?.icon).toBe('span');
    expect(Object.keys(toastAnatomy.parts).slice(0, 3)).toEqual(['viewport', 'root', 'icon']);
  });
});

describe('roles and ARIA', () => {
  it('makes the viewport a focusable region named from the labels and the hotkey', () => {
    expect(getToastProps(state(), vi.fn()).viewport).toMatchObject({
      role: 'region',
      tabIndex: -1,
      'aria-label': 'Notifications (F8)',
    });
    const custom = getToastProps(
      state({ hotkey: ['altKey', 'KeyT'], labels: { ...toastLabels, viewport: (hotkey) => `Alerts ${hotkey}` } }),
      vi.fn(),
    );
    expect(custom.viewport['aria-label']).toBe('Alerts Alt+T');
  });

  it('makes the root a non-modal dialog that takes Tab', () => {
    expect(getToastProps(state(), vi.fn()).root).toMatchObject({ role: 'dialog', 'aria-modal': 'false', tabIndex: 0 });
  });

  it.each([
    ['title and description', {}, 't1-title', 't1-description'],
    ['no title', { title: undefined }, 't1-description', undefined],
    ['no description', { description: undefined }, 't1-title', undefined],
    ['neither', { title: undefined, description: undefined }, undefined, undefined],
  ])('labels the root with %s', (_row, patch, labelledBy, describedBy) => {
    const { root } = getToastProps(state({}, patch), vi.fn());
    expect(root['aria-labelledby']).toBe(labelledBy);
    expect(root['aria-describedby']).toBe(describedBy);
  });

  it('follows the rendered parts when an adapter says which exist', () => {
    const { root } = getToastProps(state({ hasTitle: false, hasDescription: true }), vi.fn());
    expect(root['aria-labelledby']).toBe('t1-description');
  });

  it('names the close button from the labels', () => {
    expect(getToastProps(state(), vi.fn()).close).toMatchObject({ type: 'button', 'aria-label': 'Close' });
    expect(getToastProps(state({ labels: { ...toastLabels, close: 'Dismiss' } }), vi.fn()).close['aria-label']).toBe(
      'Dismiss',
    );
    expect(getToastProps(state(), vi.fn()).action.type).toBe('button');
  });
});

describe('data attributes', () => {
  const rootRows: [string, Partial<ToastObject>, Record<string, unknown>][] = [
    ['open', {}, { 'data-state': 'open', 'data-type': undefined, 'data-limited': undefined }],
    ['closing', { open: false }, { 'data-state': 'closed', 'data-type': undefined, 'data-limited': undefined }],
    ['typed', { type: 'error' as const }, { 'data-state': 'open', 'data-type': 'error', 'data-limited': undefined }],
    ['limited', { limited: true }, { 'data-state': 'open', 'data-type': undefined, 'data-limited': '' }],
  ];
  it.each(rootRows)('renders the root attributes of a %s toast', (_row, patch, expected) => {
    const { root } = getToastProps(state({}, patch), vi.fn());
    expect(root).toMatchObject(expected);
    expect(root.hidden).toBe(patch.limited ? true : undefined);
    expect(root.inert).toBe(patch.limited ? true : undefined);
  });

  it('renders exactly the attributes the meta declares for the root', () => {
    const { root } = getToastProps(state({}, { type: 'info', limited: true }), vi.fn());
    const emitted = Object.keys(root).filter((name) => name.startsWith('data-'));
    expect(emitted.sort()).toEqual([...toastMeta.dataAttrs.root].sort());
    for (const name of emitted) expect(toastMeta.dataAttrDetails).toHaveProperty([name]);
  });
});

describe('handlers', () => {
  it('sends ROOT.ESCAPE for Escape and stops the key', () => {
    const send = vi.fn();
    const event = key({ key: 'Escape' });
    getToastProps(state(), send).root.onKeyDown(event);
    expect(event.defaultPrevented).toBe(true);
    expect(send).toHaveBeenCalledWith({ type: 'ROOT.ESCAPE', event });
  });

  it.each([
    ['another key', { key: 'a' }],
    ['a prevented Escape', { key: 'Escape' }],
    ['an Escape in IME composition', { key: 'Escape', isComposing: true }],
  ])('ignores %s', (row, init) => {
    const send = vi.fn();
    const event = key(init);
    if (row === 'a prevented Escape') event.preventDefault();
    getToastProps(state(), send).root.onKeyDown(event);
    expect(send).not.toHaveBeenCalled();
  });

  it.each([
    ['action', 'ACTION.CLICK'],
    ['close', 'CLOSE.CLICK'],
  ] as const)('sends the click of the %s unless a consumer handler vetoed it', (part, type) => {
    const send = vi.fn();
    const props = getToastProps(state(), send)[part];
    const vetoed = new Event('click', { cancelable: true });
    vetoed.preventDefault();
    props.onClick(vetoed);
    expect(send).not.toHaveBeenCalled();
    const event = new Event('click', { cancelable: true });
    props.onClick(event);
    expect(send).toHaveBeenCalledWith({ type, event });
  });
});

describe('meta', () => {
  it('declares a role for every part and the keyboard rows of the spec', () => {
    expect(Object.keys(toastMeta.roles).sort()).toEqual(Object.keys(toastAnatomy.parts).sort());
    expect(toastMeta.keyboard.map((row) => row.key)).toEqual([
      'F8 (the `hotkey`)',
      'Tab / Shift+Tab',
      'Escape',
      'Enter / Space',
      'Enter / Space',
    ]);
  });

  it('names the default icon of the close part, a base icon of the anatomy', () => {
    expect(defaultPartIcons.toast).toEqual({ close: 'close' });
    expect(Object.keys(toastAnatomy.parts)).toContain('close');
    expect(Object.keys(baseIcons)).toContain('close');
  });
});
