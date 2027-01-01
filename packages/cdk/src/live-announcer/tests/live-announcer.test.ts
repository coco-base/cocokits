// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createLiveAnnouncer } from '../index';
import type { LiveAnnouncer } from '../index';

let frames: (() => void)[] = [];
let announcers: LiveAnnouncer[] = [];

/** Runs the callbacks of the next animation frame. */
function frame(): void {
  const due = frames;
  frames = [];
  due.forEach((callback) => {
    callback();
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  // jsdom has no top layer: emulate `:modal` for a dialog marked with `data-modal`.
  vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) {
    return selector === ':modal' && this.localName === 'dialog' && this.hasAttribute('data-modal');
  });
});

afterEach(() => {
  announcers.forEach((announcer) => {
    announcer.destroy();
  });
  announcers = [];
  frames = [];
  document.body.innerHTML = '';
  vi.restoreAllMocks();
  vi.useRealTimers();
});

function mount(markup: string): void {
  document.body.innerHTML = markup;
}

function get(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing #${id}`);
  return element;
}

function create(element: Element): LiveAnnouncer {
  const announcer = createLiveAnnouncer({ element, requestFrame: (callback) => frames.push(callback) });
  announcers.push(announcer);
  return announcer;
}

/** The live regions that are direct children of the container. */
function regionsIn(container: ParentNode): Element[] {
  return Array.from(container.children).filter((child) => child.hasAttribute('aria-live'));
}

/** The text of the one region of the container. */
function textIn(container: ParentNode): string | null {
  const regions = regionsIn(container);
  expect(regions).toHaveLength(1);
  return regions[0]?.textContent ?? null;
}

const PAGE = '<button id="save">Save</button>';
const OPEN_DIALOG = '<dialog id="dialog" open><button id="save">Save</button></dialog>';

describe('createLiveAnnouncer', () => {
  it('creates an empty, visually hidden polite region with no role before any text', () => {
    mount(PAGE);
    create(get('save'));
    const [region, ...others] = regionsIn(document.body);
    expect(others).toEqual([]);
    expect(region?.getAttribute('aria-live')).toBe('polite');
    expect(region?.getAttribute('aria-atomic')).toBe('true');
    expect(region?.hasAttribute('role')).toBe(false);
    expect(region?.childNodes).toHaveLength(0);
    expect((region as HTMLElement).style.position).toBe('absolute');
    expect((region as HTMLElement).style.width).toBe('1px');
  });

  it('shares one region per container and removes it with the last announcer', () => {
    mount(PAGE);
    const first = create(get('save'));
    const second = create(get('save'));
    const [region] = regionsIn(document.body);
    expect(regionsIn(document.body)).toHaveLength(1);
    first.destroy();
    first.destroy();
    expect(regionsIn(document.body)).toEqual([region]);
    second.destroy();
    expect(regionsIn(document.body)).toEqual([]);
  });

  it('gives a new region no text before it is 100 ms old', () => {
    mount(PAGE);
    create(get('save')).announce('Z');
    frame();
    expect(textIn(document.body)).toBe('');
    vi.advanceTimersByTime(99);
    expect(textIn(document.body)).toBe('');
    vi.advanceTimersByTime(1);
    expect(textIn(document.body)).toBe('Z');
  });

  it('writes the trimmed text one frame later and removes it 1000 ms after that', () => {
    mount(PAGE);
    const announcer = create(get('save'));
    vi.advanceTimersByTime(100);
    announcer.announce(' A ');
    expect(textIn(document.body)).toBe('');
    frame();
    expect(textIn(document.body)).toBe('A');
    vi.advanceTimersByTime(999);
    expect(textIn(document.body)).toBe('A');
    vi.advanceTimersByTime(1);
    expect(textIn(document.body)).toBe('');
  });

  it('replaces an older text with a new child, which stays for its own 1000 ms', () => {
    mount(PAGE);
    const announcer = create(get('save'));
    vi.advanceTimersByTime(100);
    announcer.announce('A');
    frame();
    const [region] = regionsIn(document.body);
    const child = region?.firstElementChild;
    vi.advanceTimersByTime(600);
    announcer.announce('B');
    frame();
    expect(region?.children).toHaveLength(1);
    expect(region?.firstElementChild).not.toBe(child);
    vi.advanceTimersByTime(999);
    expect(textIn(document.body)).toBe('B');
    vi.advanceTimersByTime(1);
    expect(textIn(document.body)).toBe('');
  });

  it.each([
    { title: 'in the same frame', between: () => undefined },
    { title: 'while the first one waits for the region', between: frame },
  ])('says only the newest of two texts $title', ({ between }) => {
    mount(PAGE);
    const announcer = create(get('save'));
    announcer.announce('A');
    between();
    announcer.announce('B');
    vi.advanceTimersByTime(100);
    expect(textIn(document.body)).toBe('');
    frame();
    expect(textIn(document.body)).toBe('B');
  });

  it('never shows the older of two texts of the same frame', () => {
    mount(PAGE);
    const announcer = create(get('save'));
    vi.advanceTimersByTime(100);
    announcer.announce('A');
    announcer.announce('B');
    frames.shift()?.();
    expect(textIn(document.body)).toBe('');
    frame();
    expect(textIn(document.body)).toBe('B');
  });

  it('says nothing for an empty text', () => {
    mount(PAGE);
    const announcer = create(get('save'));
    vi.advanceTimersByTime(100);
    announcer.announce('  ');
    frame();
    expect(regionsIn(document.body)[0]?.childNodes).toHaveLength(0);
  });

  it('uses requestAnimationFrame when no requestFrame is given', () => {
    mount(PAGE);
    const announcer = createLiveAnnouncer({ element: get('save') });
    announcers.push(announcer);
    vi.advanceTimersByTime(100);
    announcer.announce('A');
    expect(textIn(document.body)).toBe('');
    vi.advanceTimersToNextFrame();
    expect(textIn(document.body)).toBe('A');
  });

  describe('container', () => {
    it('puts the region in the open modal dialog that holds the element', () => {
      mount('<dialog id="dialog" data-modal open><button id="save">Save</button></dialog>');
      create(get('save'));
      expect(regionsIn(get('dialog'))).toHaveLength(1);
      expect(regionsIn(document.body)).toEqual([]);
    });

    it('puts the region in the shadow root that holds the element', () => {
      mount('<div id="host"></div>');
      const shadow = get('host').attachShadow({ mode: 'open' });
      const button = document.createElement('button');
      shadow.append(button);
      create(button);
      expect(regionsIn(shadow)).toHaveLength(1);
      expect(regionsIn(document.body)).toEqual([]);
    });

    it('follows elements into a dialog that becomes modal, on update and with no text', () => {
      mount(OPEN_DIALOG);
      const inside = create(get('save'));
      const moved = document.createElement('button');
      const detached = create(moved);
      const dialog = get('dialog');
      dialog.append(moved);
      expect(regionsIn(document.body)).toHaveLength(1);
      expect(regionsIn(dialog)).toEqual([]);

      dialog.setAttribute('data-modal', '');
      inside.update();
      expect(regionsIn(document.body)).toHaveLength(1);
      detached.update();
      expect(regionsIn(document.body)).toEqual([]);
      expect(textIn(dialog)).toBe('');
      expect(frames).toEqual([]);

      vi.advanceTimersByTime(100);
      inside.announce('C');
      expect(textIn(dialog)).toBe('');
      frame();
      expect(textIn(dialog)).toBe('C');
    });

    it('creates the region of a changed container on announce, and waits until it is 100 ms old', () => {
      mount(OPEN_DIALOG);
      const announcer = create(get('save'));
      const other = document.createElement('button');
      document.body.append(other);
      create(other);
      vi.advanceTimersByTime(500);
      const dialog = get('dialog');
      dialog.setAttribute('data-modal', '');
      announcer.announce('D');
      frame();
      expect(textIn(dialog)).toBe('');
      vi.advanceTimersByTime(99);
      expect(textIn(dialog)).toBe('');
      vi.advanceTimersByTime(1);
      expect(textIn(dialog)).toBe('D');
      expect(textIn(document.body)).toBe('');
    });

    it('takes a waiting text along when update finds a new container', () => {
      mount(OPEN_DIALOG);
      const announcer = create(get('save'));
      announcer.announce('E');
      frame();
      vi.advanceTimersByTime(50);
      const dialog = get('dialog');
      dialog.setAttribute('data-modal', '');
      announcer.update();
      vi.advanceTimersByTime(99);
      expect(textIn(dialog)).toBe('');
      vi.advanceTimersByTime(1);
      expect(textIn(dialog)).toBe('E');
      expect(regionsIn(document.body)).toEqual([]);
    });

    it('keeps the region on update while the container is the same', () => {
      mount(PAGE);
      const announcer = create(get('save'));
      const [region] = regionsIn(document.body);
      announcer.update();
      expect(regionsIn(document.body)).toEqual([region]);
      announcer.destroy();
      expect(regionsIn(document.body)).toEqual([]);
    });
  });

  describe('destroy', () => {
    it.each([
      { title: 'before the frame', reach: () => undefined },
      { title: 'while the text waits', reach: frame },
      {
        title: 'while the text is there',
        reach: () => {
          frame();
          vi.advanceTimersByTime(100);
        },
      },
    ])('drops the text $title and leaves no timer', ({ reach }) => {
      mount(PAGE);
      const other = create(get('save'));
      const announcer = create(get('save'));
      announcer.announce('A');
      reach();
      announcer.destroy();
      frame();
      expect(vi.getTimerCount()).toBe(0);
      expect(textIn(document.body)).toBe('');
      other.destroy();
    });

    it('makes announce and update do nothing', () => {
      mount(OPEN_DIALOG);
      const announcer = create(get('save'));
      announcer.destroy();
      get('dialog').setAttribute('data-modal', '');
      announcer.announce('A');
      announcer.update();
      expect(frames).toEqual([]);
      expect(regionsIn(get('dialog'))).toEqual([]);
      expect(regionsIn(document.body)).toEqual([]);
    });
  });
});
