import { describe, expect, it, vi } from 'vitest';
import {
  collapsibleAnatomy,
  collapsibleContentId,
  collapsibleContentSizeVariables,
  collapsibleMeta,
  getCollapsibleProps,
  transitionCollapsible,
  type CollapsibleEvent,
  type CollapsibleState,
} from '../index';

const state = (over: Partial<CollapsibleState> = {}): CollapsibleState => ({ id: 'c1', open: false, ...over });
const click = (prevented = false): CollapsibleEvent => {
  const event = new Event('click', { cancelable: true });
  if (prevented) event.preventDefault();
  return { type: 'TRIGGER.CLICK', event };
};

describe('anatomy, ids, size variables and meta', () => {
  it('renders the part classes', () => {
    expect(collapsibleAnatomy.classes).toMatchObject({
      root: 'cck-collapsible',
      trigger: 'cck-collapsible__trigger',
      indicator: 'cck-collapsible__indicator',
      content: 'cck-collapsible__content',
    });
  });

  it('derives the content id from the root id', () => {
    expect(collapsibleContentId('abc')).toBe('abc-content');
  });

  it('names the two size variables', () => {
    expect(collapsibleContentSizeVariables).toEqual({
      height: '--collapsible-content-height',
      width: '--collapsible-content-width',
    });
  });

  it('declares the four parts, the data attributes, the keyboard rows, the APG link and the elements', () => {
    expect(Object.keys(collapsibleMeta.dataAttrs)).toEqual(['root', 'trigger', 'indicator', 'content']);
    expect(collapsibleMeta.dataAttrs).toEqual({
      root: ['data-state', 'data-disabled'],
      trigger: ['data-state', 'data-disabled'],
      indicator: ['data-state'],
      content: ['data-state', 'data-disabled'],
    });
    expect(collapsibleMeta.dataAttrDetails?.['data-state']).toMatchObject({
      values: ['open', 'closed'],
      default: 'closed',
    });
    expect(collapsibleMeta.keyboard.map((row) => row.key)).toEqual(['Enter / Space', 'Tab / Shift+Tab']);
    expect(collapsibleMeta.apg).toBe('https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/');
    expect(collapsibleMeta.defaultElements).toEqual({
      root: 'div',
      trigger: 'button',
      indicator: 'span',
      content: 'div',
    });
    expect(collapsibleMeta.roles.trigger).toBe('button');
  });
});

describe('getCollapsibleProps (collapsible-1)', () => {
  const rows = [false, true].flatMap((open) =>
    [false, true].flatMap((disabled) => [undefined, false, true].map((present) => ({ open, disabled, present }))),
  );

  it.each(rows)('open $open, disabled $disabled, contentPresent $present', ({ open, disabled, present }) => {
    const { root, trigger, indicator, content } = getCollapsibleProps(
      state({ open, disabled, contentPresent: present }),
      vi.fn(),
    );
    const data = open ? 'open' : 'closed';
    expect(root).toEqual({ class: 'cck-collapsible', 'data-state': data, 'data-disabled': disabled ? '' : undefined });
    expect(trigger).toMatchObject({
      class: 'cck-collapsible__trigger',
      'data-state': data,
      'data-disabled': disabled ? '' : undefined,
      type: 'button',
      'aria-expanded': open ? 'true' : 'false',
      'aria-controls': 'c1-content',
      disabled: disabled ? true : undefined,
    });
    expect(trigger.role).toBeUndefined();
    expect(trigger.tabindex).toBeUndefined();
    expect(trigger['aria-disabled']).toBeUndefined();
    expect(trigger.onKeyDown).toBeUndefined();
    expect(indicator).toEqual({ class: 'cck-collapsible__indicator', 'data-state': data, 'aria-hidden': 'true' });
    expect(content).toMatchObject({
      class: 'cck-collapsible__content',
      id: 'c1-content',
      'data-state': data,
      'data-disabled': disabled ? '' : undefined,
    });
    expect(content.hidden).toBe((present ?? open) ? undefined : true);
  });

  it('is pure: the same state gives equal props and does not call send', () => {
    const send = vi.fn();
    const s = state({ open: true });
    const a = getCollapsibleProps(s, send);
    const b = getCollapsibleProps(s, send);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(send).not.toHaveBeenCalled();
  });

  it('sends TRIGGER.CLICK from the click handler', () => {
    const send = vi.fn();
    const event = new Event('click');
    getCollapsibleProps(state(), send).trigger.onClick(event);
    expect(send).toHaveBeenCalledWith({ type: 'TRIGGER.CLICK', event });
  });
});

describe('non-native trigger', () => {
  const key = (name: string, init: object = {}): KeyboardEvent =>
    Object.assign(new Event('keydown', { cancelable: true }), {
      key: name,
      isComposing: false,
      ...init,
    }) as unknown as KeyboardEvent;

  it('has role, tabindex and aria-disabled instead of type and disabled', () => {
    const { trigger } = getCollapsibleProps(state({ nativeButton: false, disabled: true }), vi.fn());
    expect(trigger).toMatchObject({ role: 'button', tabindex: 0, 'aria-disabled': 'true' });
    expect(trigger.type).toBeUndefined();
    expect(trigger.disabled).toBeUndefined();
  });

  it('has no aria-disabled while enabled', () => {
    const { trigger } = getCollapsibleProps(state({ nativeButton: false }), vi.fn());
    expect(trigger['aria-disabled']).toBeUndefined();
  });

  it.each(['Enter', ' '])('toggles on %j and prevents the default', (name) => {
    const send = vi.fn();
    const keydown = key(name);
    getCollapsibleProps(state({ nativeButton: false }), send).trigger.onKeyDown?.(keydown);
    expect(send).toHaveBeenCalledWith({ type: 'TRIGGER.CLICK', event: keydown });
    expect(keydown.defaultPrevented).toBe(true);
  });

  it('sends the key event before it prevents the default, so the transition does not ignore it', () => {
    const keydown = key('Enter');
    const preventedWhenSent: boolean[] = [];
    const send = vi.fn((event: CollapsibleEvent) => {
      if (event.type === 'TRIGGER.CLICK') preventedWhenSent.push(event.event.defaultPrevented);
    });
    getCollapsibleProps(state({ nativeButton: false }), send).trigger.onKeyDown?.(keydown);
    expect(preventedWhenSent).toEqual([false]);
  });

  it.each([
    ['another key', key('a')],
    [
      'a prevented key',
      (() => {
        const k = key('Enter');
        k.preventDefault();
        return k;
      })(),
    ],
    ['composition', key('Enter', { isComposing: true })],
  ])('ignores %s', (_name, keydown) => {
    const send = vi.fn();
    getCollapsibleProps(state({ nativeButton: false }), send).trigger.onKeyDown?.(keydown);
    expect(send).not.toHaveBeenCalled();
  });
});

describe('transitionCollapsible (collapsible-2 and 9)', () => {
  it.each([
    ['closed, click', { open: false }, click(), { open: true, effects: ['notify'] }],
    ['open, click', { open: true }, click(), { open: false, effects: ['notify'] }],
    ['disabled, click', { open: false, disabled: true }, click(), { open: false, effects: [] }],
    ['disabled open, click', { open: true, disabled: true }, click(), { open: true, effects: [] }],
    ['prevented click', { open: false }, click(true), { open: false, effects: [] }],
    ['bound write open', { open: false }, { type: 'OPEN.SET', open: true }, { open: true, effects: [] }],
    ['bound write closed', { open: true }, { type: 'OPEN.SET', open: false }, { open: false, effects: [] }],
    [
      'disabled bound write',
      { open: false, disabled: true },
      { type: 'OPEN.SET', open: true },
      { open: true, effects: [] },
    ],
  ] as const)('%s', (_name, over, event, expected) => {
    expect(transitionCollapsible(state(over), event)).toEqual(expected);
  });

  const focusRows = [
    ['inside, trigger enabled', true, true, ['focusTrigger']],
    ['inside, trigger disabled, absent or inside the content', true, false, []],
    ['elsewhere, trigger enabled', false, true, []],
    ['elsewhere, no trigger', false, false, []],
  ] as const;

  describe.each([
    ['click', (): CollapsibleEvent => click(), ['notify']],
    ['bound value', (): CollapsibleEvent => ({ type: 'OPEN.SET', open: false }), []],
  ] as const)('closing by %s', (_cause, makeEvent, base) => {
    it.each(focusRows)('focus %s', (_name, focusInContent, triggerEnabled, focus) => {
      const result = transitionCollapsible(state({ open: true, focusInContent, triggerEnabled }), makeEvent());
      expect(result).toEqual({ open: false, effects: [...base, ...focus] });
    });
  });

  it('never moves focus when opening', () => {
    const open = transitionCollapsible(state({ focusInContent: true, triggerEnabled: true }), click());
    expect(open.effects).toEqual(['notify']);
    const set = transitionCollapsible(state({ focusInContent: true, triggerEnabled: true }), {
      type: 'OPEN.SET',
      open: true,
    });
    expect(set.effects).toEqual([]);
  });

  it('does not move focus when a bound write keeps the content closed', () => {
    const result = transitionCollapsible(state({ focusInContent: true, triggerEnabled: true }), {
      type: 'OPEN.SET',
      open: false,
    });
    expect(result.effects).toEqual([]);
  });
});
