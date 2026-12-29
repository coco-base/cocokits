import { signal } from '@angular/core';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  dateTimeControls,
  instanceOf,
  renderDateTime,
  rootOf,
  segments,
  type DateTimeControl,
} from './date-time-controls';
import { stubOverlayApis } from './overlay-stubs';

beforeEach(() => {
  stubOverlayApis();
});
afterEach(() => {
  vi.restoreAllMocks();
});

const sendButton = (): HTMLElement => document.querySelector<HTMLElement>('button[type="submit"]') ?? document.body;
const trigger = (control: DateTimeControl): HTMLElement => {
  const button = rootOf(control).querySelector('button');
  if (!button) throw new Error(`Expected a trigger in ${control.tag}.`);
  return button;
};
/** Lets the frames of an open or a close run. */
const frames = (): Promise<void> =>
  new Promise((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setTimeout(resolve, 50);
      });
    });
  });

/** Keeps the content around a node in the page after a close, as an exit animation does. Returns what ends it. */
function holdContent(node: Element): () => void {
  const content = node.closest<HTMLElement>('cck-popover-content');
  if (!content) throw new Error('Expected a popover content.');
  let finish = (): void => undefined;
  const finished = new Promise<void>((resolve) => {
    finish = resolve;
  });
  content.getAnimations = () => [
    {
      finished,
      animationName: 'exit',
      playState: 'running',
      effect: { getComputedTiming: () => ({ endTime: 300 }) },
    } as unknown as Animation,
  ];
  return () => {
    finish();
  };
}

/** Renders a control that writes each report into a log. */
async function setup(control: DateTimeControl, attrs = '', props: Record<string, unknown> = {}) {
  const log: string[] = [];
  const events: FocusEvent[] = [];
  const report = (name: string, event?: FocusEvent): void => {
    log.push(name);
    if (event) events.push(event);
  };
  const fixture = await renderDateTime(
    control,
    `[value]="v" (focus)="report('focus', $event)" (blur)="report('blur', $event)" (touch)="report('touch')" ${attrs}`,
    { v: control.make(), report, ...props },
  );
  return { log, events, fixture, instance: instanceOf(fixture, control), user: userEvent.setup() };
}

describe.each(dateTimeControls)('$tag: focus and blur', (control) => {
  it('Tab into the control reports focus once, with the event', async () => {
    const { log, events, user } = await setup(control);
    await user.tab();
    expect(document.activeElement).toBe(segments()[0]);
    expect(log).toEqual(['focus']);
    expect(events[0]).toBeInstanceOf(FocusEvent);
  });

  it('a move between two segments reports nothing', async () => {
    const { log, user } = await setup(control);
    segments()[0].focus();
    log.length = 0;
    await user.tab();
    expect(document.activeElement).toBe(segments()[1]);
    segments()[0].focus();
    await frames();
    expect(log).toEqual([]);
  });

  it('a leave reports touch, then blur, once in each visit', async () => {
    const { log, events, fixture, user } = await setup(control);
    for (const visit of [1, 2]) {
      log.length = 0;
      segments()[visit - 1].focus();
      await user.click(sendButton());
      await fixture.whenStable();
      expect(log).toEqual(['focus', 'touch', 'blur']);
    }
    expect(events.at(-1)?.relatedTarget).toBe(sendButton());
    expect(rootOf(control).hasAttribute('data-touched')).toBe(true);
    expect(rootOf(control).hasAttribute('data-focused')).toBe(false);
  });

  it('focus() reports focus once', async () => {
    const { log, instance } = await setup(control);
    instance.focus();
    await frames();
    expect(log).toEqual(['focus']);
  });

  it('a blur that names no next element reports once when no element of the control has the focus', async () => {
    const { log } = await setup(control);
    segments()[0].focus();
    segments()[0].blur();
    await frames();
    expect(log).toEqual(['focus', 'touch', 'blur']);
  });
});

const pickers = dateTimeControls.filter(({ tag }) => tag.endsWith('picker'));

describe.each(pickers)('$tag: focus and blur around the popup', (control) => {
  it('a move to the trigger reports nothing', async () => {
    const { log } = await setup(control);
    segments()[0].focus();
    log.length = 0;
    trigger(control).focus();
    await frames();
    segments()[0].focus();
    await frames();
    expect(log).toEqual([]);
  });

  it('an open and a close with Escape report nothing, and the leave after it reports once', async () => {
    const { log, user } = await setup(control);
    await user.click(trigger(control));
    await frames();
    expect(trigger(control).getAttribute('aria-expanded')).toBe('true');
    expect(log).toEqual(['focus']);
    await user.keyboard('{Escape}');
    await frames();
    expect(trigger(control).getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger(control));
    expect(log).toEqual(['focus']);
    sendButton().focus();
    await frames();
    expect(log).toEqual(['focus', 'touch', 'blur']);
  });
});

const datePickers = pickers.filter(({ tag }) => tag !== 'cck-time-picker');

describe.each(datePickers)('$tag: a visit that the popup starts or ends', (control) => {
  it('a popup that code opens starts the visit when the focus moves into it', async () => {
    const isOpen = signal(false);
    const { log, fixture, user } = await setup(control, '[(opened)]="isOpen"', { isOpen });
    isOpen.set(true);
    await fixture.whenStable();
    await frames();
    expect(document.activeElement?.closest('.cck-calendar')).not.toBeNull();
    expect(log).toEqual(['focus']);
    await user.keyboard('{Escape}');
    await frames();
    sendButton().focus();
    await frames();
    expect(log).toEqual(['focus', 'touch', 'blur']);
  });

  it('a popup that closes with the focus elsewhere reports blur once', async () => {
    const isOpen = signal(false);
    const { log, fixture, user } = await setup(control, '[(opened)]="isOpen"', { isOpen });
    await user.click(trigger(control));
    await frames();
    isOpen.set(false);
    sendButton().focus();
    await fixture.whenStable();
    await frames();
    expect(document.activeElement).toBe(sendButton());
    expect(log).toEqual(['focus', 'touch', 'blur']);
  });

  it('a popup that closes with a lock, and gives the focus to nothing, reports blur once', async () => {
    const locked = signal(false);
    const { log, events, fixture, user } = await setup(control, '[disabled]="locked()"', { locked });
    await user.click(trigger(control));
    await frames();
    locked.set(true);
    await fixture.whenStable();
    await frames();
    expect(document.activeElement).toBe(document.body);
    expect(log).toEqual(['focus', 'touch', 'blur']);
    expect(events.at(-1)?.relatedTarget).toBeNull();
  });

  describe.each(['disabled', 'readonly'])('after a close by %s, while the exit animation runs', (lock) => {
    /** Opens the popup, locks the picker and ends the visit; the content stays until `finish`. */
    const closeByLock = async () => {
      const locked = signal(false);
      const { log, fixture, user } = await setup(control, `[${lock}]="locked()"`, { locked });
      await user.click(trigger(control));
      await frames();
      const day = document.activeElement as HTMLElement;
      const finish = holdContent(day);
      locked.set(true);
      await fixture.whenStable();
      await frames();
      expect(day.isConnected).toBe(true);
      expect(log).toEqual(['focus', 'touch', 'blur']);
      log.length = 0;
      const unlock = async (): Promise<void> => {
        finish();
        await frames();
        expect(day.isConnected).toBe(false);
        locked.set(false);
        await fixture.whenStable();
      };
      return { log, day, unlock };
    };

    it('the removed day starts and ends no visit, and the next visit reports once', async () => {
      const { log, day, unlock } = await closeByLock();
      day.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
      await unlock();
      expect(log).toEqual([]);
      segments()[0].focus();
      expect(log).toEqual(['focus']);
      sendButton().focus();
      await frames();
      expect(log).toEqual(['focus', 'touch', 'blur']);
    });

    it('a move of the focus to another element reports nothing, also with a late event of the day', async () => {
      const { log, day, unlock } = await closeByLock();
      // The locked trigger cannot take the focus back.
      expect(document.activeElement).toBe(document.body);
      sendButton().focus();
      day.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: sendButton() }));
      await unlock();
      expect(log).toEqual([]);
    });
  });
});

describe('cck-time-picker: a leave while the list is open', () => {
  it('closes the list before it reports blur', async () => {
    const control = dateTimeControls[4];
    const { log, user } = await setup(control, `(openedChange)="report('open ' + $event)"`);
    await user.click(trigger(control));
    await frames();
    sendButton().focus();
    await frames();
    expect(log).toEqual(['focus', 'open true', 'touch', 'open false', 'blur']);
  });
});
