// @vitest-environment jsdom
import { cleanup } from '@testing-library/vue';
import { h, nextTick, type VNode } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { pick } from '../../internal/tests/mount-helpers';
import { root, segment, spinbuttons, stubTopLayer, trigger } from './fixtures';
import { at, listGone, listShown, openFromTrigger, outside, renderPicker, type Host } from './harness';

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const found = (selector: string) => (): HTMLElement => pick(document.body, selector);
const icon = found('.cck-time-picker__trigger *');
const literal = found('.cck-time-picker [data-type="literal"]');

/** Sends a press as the browser does before it moves the focus. A dispatched press moves no focus by itself. */
function press(target: HTMLElement): MouseEvent {
  const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true, composed: true });
  target.dispatchEvent(event);
  return event;
}

const stopping = (picker: () => VNode): VNode =>
  h(
    'div',
    {
      onMousedown: (event: Event) => {
        event.stopPropagation();
      },
    },
    [picker()],
  );
const draggable = (picker: () => VNode): VNode => h('div', { draggable: 'true' }, [picker()]);

describe('a press inside the Time picker', () => {
  it.each([
    { name: 'the trigger', target: trigger, from: undefined, wrap: undefined },
    { name: 'the trigger', target: trigger, from: 'minute', wrap: undefined },
    { name: 'the icon of the trigger', target: icon, from: undefined, wrap: undefined },
    { name: 'the icon of the trigger', target: icon, from: 'minute', wrap: undefined },
    { name: 'the trigger under a parent that stops the press', target: trigger, from: 'minute', wrap: stopping },
  ])('on $name focuses the trigger, from segment $from', async ({ target, from, wrap }) => {
    renderPicker({ wrap });
    if (from !== undefined) segment(from).focus();
    expect(press(target()).defaultPrevented).toBe(true);
    await nextTick();
    expect(document.activeElement).toBe(trigger());
    expect(root().hasAttribute('data-touched')).toBe(false);
  });

  it.each([
    { name: 'the padding', target: root, from: () => trigger(), focus: 'the trigger', wrap: undefined },
    { name: 'the padding', target: root, from: () => segment('minute'), focus: 'the second segment', wrap: undefined },
    { name: 'a literal', target: literal, from: () => trigger(), focus: 'the trigger', wrap: undefined },
    { name: 'a literal', target: literal, from: () => segment('minute'), focus: 'the second segment', wrap: undefined },
    {
      name: 'the padding under a parent that stops the press',
      target: root,
      from: () => segment('minute'),
      focus: 'the second segment',
      wrap: stopping,
    },
  ])('on $name, from $focus, focuses the first segment and keeps the list open', async ({ target, from, wrap }) => {
    const host = renderPicker({ wrap });
    await host.setOpened(true);
    await listShown();
    from().focus();
    press(target());
    await nextTick();
    expect(document.activeElement).toBe(spinbuttons()[0]);
    expect(root().hasAttribute('data-touched')).toBe(false);
    expect(host.opened()).toBe(true);
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
  });

  it.each([
    { name: 'a disabled picker', props: { disabled: true }, wrap: undefined },
    { name: 'a picker that can be dragged', props: {}, wrap: draggable },
  ])('leaves a press on $name to the browser', ({ props, wrap }) => {
    renderPicker({ props, wrap });
    expect([root, literal, trigger].map((target) => press(target()).defaultPrevented)).toEqual([false, false, false]);
    expect(document.activeElement).toBe(document.body);
  });
});

interface VisitRow {
  readonly name: string;
  readonly act: (host: Host) => Promise<void> | void;
  readonly focus: number;
  readonly blur: number;
}

describe('the visits of the Time picker', () => {
  it.each<VisitRow>([
    {
      name: 'a focusout that keeps the focus, then a focusin',
      act: async () => {
        segment('minute').dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
        await nextTick();
        segment('minute').dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      },
      focus: 1,
      blur: 0,
    },
    {
      name: 'a move to the trigger and back',
      act: () => {
        trigger().focus();
        segment('hour').focus();
      },
      focus: 1,
      blur: 0,
    },
    {
      name: 'opening the list and Escape',
      act: async (host) => {
        await openFromTrigger(host);
        await host.user.keyboard('{Escape}');
        await listGone();
      },
      focus: 1,
      blur: 0,
    },
    {
      name: 'leaving',
      act: () => {
        outside().focus();
      },
      focus: 1,
      blur: 1,
    },
    {
      name: 'leaving to nothing',
      act: () => {
        segment('minute').blur();
      },
      focus: 1,
      blur: 1,
    },
  ])('$name: $focus focus and $blur blur', async ({ act, focus, blur }) => {
    const events = { onFocus: vi.fn(), onBlur: vi.fn() };
    const host = renderPicker({ value: at(9, 30), props: events });
    segment('minute').focus();
    await act(host);
    // One tick settles where the focus went, the next one renders the fact.
    await nextTick();
    await nextTick();
    expect(events.onFocus).toHaveBeenCalledTimes(focus);
    expect(events.onBlur).toHaveBeenCalledTimes(blur);
    expect(root().hasAttribute('data-touched')).toBe(blur > 0);
  });

  it('reports the focus of the next visit after the focused segment was removed', async () => {
    const events = { onFocus: vi.fn(), onBlur: vi.fn() };
    const host = renderPicker({ value: at(9, 30), props: { ...events, granularity: 'second' } });
    segment('second').focus();
    await host.setProps({ ...events, granularity: 'minute' });
    expect(document.activeElement).toBe(document.body);
    segment('hour').focus();
    expect(events.onFocus).toHaveBeenCalledTimes(2);
    outside().focus();
    expect(events.onBlur).toHaveBeenCalledTimes(1);
  });
});
