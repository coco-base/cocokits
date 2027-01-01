// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createLoadingAnnouncer } from '../index';
import type { LoadingAnnouncer, LoadingAnnouncerOptions } from '../index';

let frames: (() => void)[] = [];
let announcers: LoadingAnnouncer[] = [];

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

const FIELD = '<label for="city">City</label><input id="city" /><button id="other">Other</button>';
const DIALOG = `<dialog id="dialog" open>${FIELD}</dialog>`;

function get(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing #${id}`);
  return element;
}

function setup(markup: string | null = FIELD, overrides: Partial<LoadingAnnouncerOptions> = {}) {
  if (markup !== null) document.body.innerHTML = markup;
  const onDescribedChange = vi.fn<(described: boolean) => void>();
  const announcer = createLoadingAnnouncer({
    getElement: () => document.getElementById('city'),
    descriptionId: 'city-loading',
    getDescription: () => 'Loading…',
    getAnnouncement: (name) => (name ? `${name}: loading` : 'Loading'),
    onDescribedChange,
    requestFrame: (callback) => frames.push(callback),
    ...overrides,
  });
  announcers.push(announcer);
  return { announcer, onDescribedChange };
}

const description = (): HTMLElement | null => document.getElementById('city-loading');

const regionsIn = (container: ParentNode): Element[] =>
  Array.from(container.children).filter((child) => child.hasAttribute('aria-live'));

/** The text of the one region of the container. */
function spokenIn(container: ParentNode): string | null {
  const regions = regionsIn(container);
  expect(regions).toHaveLength(1);
  return regions[0]?.textContent ?? null;
}

describe('createLoadingAnnouncer', () => {
  it('creates nothing before loading', () => {
    const { announcer, onDescribedChange } = setup();
    announcer.update(false);
    expect(description()).toBeNull();
    expect(regionsIn(document.body)).toEqual([]);
    expect(onDescribedChange).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  describe('row 1: loading starts', () => {
    it('creates the description and an empty region, and reports it', () => {
      const { announcer, onDescribedChange } = setup();
      announcer.update(true);
      expect(description()?.textContent).toBe('Loading…');
      expect(description()?.hidden).toBe(true);
      expect(description()?.parentElement).toBe(document.body);
      expect(spokenIn(document.body)).toBe('');
      expect(onDescribedChange.mock.calls).toEqual([[true]]);
    });

    it.each([
      { title: 'is empty', markup: FIELD, text: ' ' },
      { title: 'equals the aria-label', markup: '<input id="city" aria-label="Loading…" />', text: 'Loading…' },
    ])('reports false when the description $title', ({ markup, text }) => {
      const { announcer, onDescribedChange } = setup(markup, { getDescription: () => text });
      announcer.update(true);
      expect(description()).toBeNull();
      expect(onDescribedChange.mock.calls).toEqual([[false]]);
    });

    it('does nothing while there is no element, and starts with the first call that finds one', () => {
      let element: Element | null = null;
      const { announcer, onDescribedChange } = setup(FIELD, { getElement: () => element });
      announcer.update(true);
      expect(regionsIn(document.body)).toEqual([]);
      expect(onDescribedChange).not.toHaveBeenCalled();
      expect(vi.getTimerCount()).toBe(0);
      element = get('city');
      get('city').focus();
      announcer.update(true);
      expect(onDescribedChange.mock.calls).toEqual([[true]]);
      vi.advanceTimersByTime(1000);
      frame();
      expect(spokenIn(document.body)).toBe('City: loading');
    });
  });

  describe('row 1a: one frame after loading starts', () => {
    it('moves the description and the region into a dialog that became modal', () => {
      const { announcer, onDescribedChange } = setup(DIALOG);
      const dialog = get('dialog');
      get('city').focus();
      announcer.update(true);
      expect(description()?.parentElement).toBe(document.body);
      dialog.setAttribute('data-modal', '');
      frame();
      expect(description()?.parentElement).toBe(dialog);
      expect(description()?.textContent).toBe('Loading…');
      expect(document.querySelectorAll('#city-loading')).toHaveLength(1);
      expect(spokenIn(dialog)).toBe('');
      expect(regionsIn(document.body)).toEqual([]);
      expect(onDescribedChange.mock.calls).toEqual([[true]]);

      vi.advanceTimersByTime(1000);
      expect(spokenIn(dialog)).toBe('');
      frame();
      expect(spokenIn(dialog)).toBe('City: loading');
    });

    it('is canceled when loading ends before the frame', () => {
      const { announcer } = setup(DIALOG);
      announcer.update(true);
      announcer.update(false);
      get('dialog').setAttribute('data-modal', '');
      frame();
      expect(description()).toBeNull();
      expect(regionsIn(get('dialog'))).toEqual([]);
      expect(regionsIn(document.body)).toHaveLength(1);
    });

    it('is canceled for the old period when loading starts again before the frame', () => {
      const { announcer } = setup(DIALOG);
      announcer.update(true);
      const [old] = frames;
      announcer.update(false);
      announcer.update(true);
      get('dialog').setAttribute('data-modal', '');
      old?.();
      expect(description()?.parentElement).toBe(document.body);
      frame();
      expect(description()?.parentElement).toBe(get('dialog'));
    });
  });

  describe('row 2: the delay ends with the focus in the control', () => {
    it.each([
      { title: 'a label', markup: FIELD, name: 'City' },
      {
        title: 'a label with a hidden marker around the control',
        markup: '<label> Home\n city<span aria-hidden="true">*</span> <button id="city">Berlin</button></label>',
        name: 'Home city',
      },
      {
        title: 'the aria-labelledby targets',
        markup:
          '<span id="a">Home</span><span id="b" hidden>city</span><input id="city" aria-label="No" aria-labelledby="a gone b" />',
        name: 'Home city',
      },
      {
        title: 'an aria-label',
        markup: '<label for="city">No</label><input id="city" aria-label=" City " />',
        name: 'City',
      },
      {
        title: 'the aria-label when the aria-labelledby target is gone',
        markup: '<input id="city" aria-label="City" aria-labelledby="gone" />',
        name: 'City',
      },
      {
        title: 'the caption of a table',
        markup: '<table id="city" tabindex="0"><caption>Orders</caption></table>',
        name: 'Orders',
      },
    ])('says the name from $title', ({ markup, name }) => {
      const { announcer } = setup(markup);
      get('city').focus();
      announcer.update(true);
      vi.advanceTimersByTime(1000);
      frame();
      expect(spokenIn(document.body)).toBe(`${name}: loading`);
      expect(description()).not.toBeNull();
    });

    it('says the text for an empty name when the control has none', () => {
      const { announcer } = setup('<input id="city" />');
      get('city').focus();
      announcer.update(true);
      vi.advanceTimersByTime(1000);
      frame();
      expect(spokenIn(document.body)).toBe('Loading');
    });

    it('says the name of getName', () => {
      const { announcer } = setup(FIELD, { getName: () => 'Town' });
      get('city').focus();
      announcer.update(true);
      vi.advanceTimersByTime(1000);
      frame();
      expect(spokenIn(document.body)).toBe('Town: loading');
    });

    it('says it when an element inside the control has the focus', () => {
      const { announcer } = setup('<div id="city" aria-label="City"><button id="inner">Berlin</button></div>');
      get('inner').focus();
      announcer.update(true);
      vi.advanceTimersByTime(1000);
      frame();
      expect(spokenIn(document.body)).toBe('City: loading');
    });

    it('says it in a closed shadow root', () => {
      document.body.innerHTML = '<div id="host"></div>';
      const shadow = get('host').attachShadow({ mode: 'closed' });
      shadow.innerHTML = FIELD;
      const input = shadow.getElementById('city');
      const { announcer } = setup(null, { getElement: () => input });
      input?.focus();
      announcer.update(true);
      vi.advanceTimersByTime(1000);
      frame();
      expect(spokenIn(shadow)).toBe('City: loading');
    });

    it('speaks once per loading period', () => {
      const { announcer } = setup();
      get('city').focus();
      announcer.update(true);
      vi.advanceTimersByTime(1000);
      frame();
      expect(spokenIn(document.body)).toBe('City: loading');
      vi.advanceTimersByTime(1000);
      expect(spokenIn(document.body)).toBe('');
      announcer.update(true);
      vi.advanceTimersByTime(5000);
      frame();
      expect(spokenIn(document.body)).toBe('');
      announcer.update(false);
      announcer.update(true);
      vi.advanceTimersByTime(1000);
      frame();
      expect(spokenIn(document.body)).toBe('City: loading');
    });

    it('waits for the given delay', () => {
      const { announcer } = setup(FIELD, { delay: 300 });
      get('city').focus();
      announcer.update(true);
      vi.advanceTimersByTime(299);
      frame();
      expect(spokenIn(document.body)).toBe('');
      vi.advanceTimersByTime(1);
      frame();
      expect(spokenIn(document.body)).toBe('City: loading');
    });

    it('moves both layers first when the dialog became modal after the frame check', () => {
      const { announcer, onDescribedChange } = setup(DIALOG);
      const dialog = get('dialog');
      get('city').focus();
      announcer.update(true);
      const [bodyRegion] = regionsIn(document.body);
      frame();
      vi.advanceTimersByTime(500);
      dialog.setAttribute('data-modal', '');
      expect(description()?.parentElement).toBe(document.body);
      vi.advanceTimersByTime(500);
      expect(description()?.parentElement).toBe(dialog);
      expect(spokenIn(dialog)).toBe('');
      frame();
      expect(spokenIn(dialog)).toBe('');
      vi.advanceTimersByTime(100);
      expect(spokenIn(dialog)).toBe('City: loading');
      expect(bodyRegion?.textContent).toBe('');
      expect(regionsIn(document.body)).toEqual([]);
      expect(onDescribedChange.mock.calls).toEqual([[true]]);
    });
  });

  it('row 3: says nothing when the focus is elsewhere at the end of the delay, also when it comes later', () => {
    const { announcer } = setup();
    get('other').focus();
    announcer.update(true);
    vi.advanceTimersByTime(1000);
    frame();
    expect(spokenIn(document.body)).toBe('');
    get('city').focus();
    vi.advanceTimersByTime(5000);
    frame();
    expect(spokenIn(document.body)).toBe('');
    expect(description()).not.toBeNull();
  });

  describe('row 4: loading is reported again', () => {
    it('reads the description again and does not start the delay again', () => {
      let text = 'Loading…';
      const { announcer, onDescribedChange } = setup(FIELD, { getDescription: () => text });
      get('city').focus();
      announcer.update(true);
      vi.advanceTimersByTime(600);
      text = 'Wird geladen…';
      announcer.update(true);
      expect(description()?.textContent).toBe('Wird geladen…');
      expect(onDescribedChange.mock.calls).toEqual([[true]]);
      vi.advanceTimersByTime(400);
      frame();
      expect(spokenIn(document.body)).toBe('City: loading');
    });

    it('reports a description that goes and comes back', () => {
      let text = 'Loading…';
      const { announcer, onDescribedChange } = setup(FIELD, { getDescription: () => text });
      announcer.update(true);
      text = '';
      announcer.update(true);
      expect(description()).toBeNull();
      text = 'Loading…';
      announcer.update(true);
      expect(description()).not.toBeNull();
      expect(onDescribedChange.mock.calls).toEqual([[true], [false], [true]]);
    });

    it('moves the description and the region when the container changed', () => {
      const { announcer, onDescribedChange } = setup(DIALOG);
      announcer.update(true);
      const dialog = get('dialog');
      dialog.setAttribute('data-modal', '');
      announcer.update(true);
      expect(description()?.parentElement).toBe(dialog);
      expect(spokenIn(dialog)).toBe('');
      expect(regionsIn(document.body)).toEqual([]);
      expect(onDescribedChange.mock.calls).toEqual([[true]]);
    });

    it('follows a control that was replaced by a new element', () => {
      const { announcer } = setup();
      announcer.update(true);
      const [region] = regionsIn(document.body);
      const next = document.createElement('input');
      next.id = 'city';
      next.setAttribute('aria-label', 'Town');
      get('city').replaceWith(next);
      next.focus();
      announcer.update(true);
      expect(regionsIn(document.body)).toEqual([region]);
      expect(document.querySelectorAll('#city-loading')).toHaveLength(1);
      vi.advanceTimersByTime(1000);
      frame();
      expect(spokenIn(document.body)).toBe('Town: loading');
    });
  });

  it('row 5: the end of loading removes the description and says nothing', () => {
    const { announcer, onDescribedChange } = setup();
    get('city').focus();
    announcer.update(true);
    frame();
    vi.advanceTimersByTime(999);
    announcer.update(false);
    expect(description()).toBeNull();
    expect(onDescribedChange.mock.calls).toEqual([[true], [false]]);
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(5000);
    frame();
    expect(spokenIn(document.body)).toBe('');
    announcer.update(false);
    expect(onDescribedChange).toHaveBeenCalledTimes(2);
  });

  it('reports the description again in the next loading period', () => {
    const { announcer, onDescribedChange } = setup();
    announcer.update(true);
    announcer.update(false);
    announcer.update(true);
    expect(description()).not.toBeNull();
    expect(onDescribedChange.mock.calls).toEqual([[true], [false], [true]]);
  });

  it('row 6: destroy removes everything, reports nothing, and later calls do nothing', () => {
    const { announcer, onDescribedChange } = setup(DIALOG);
    get('city').focus();
    // jsdom starts a timer of its own when an element gets the focus.
    vi.advanceTimersByTime(1);
    expect(vi.getTimerCount()).toBe(0);
    announcer.update(true);
    expect(vi.getTimerCount()).toBe(1);
    announcer.destroy();
    announcer.destroy();
    expect(description()).toBeNull();
    expect(regionsIn(document.body)).toEqual([]);
    expect(vi.getTimerCount()).toBe(0);
    get('dialog').setAttribute('data-modal', '');
    frame();
    announcer.update(true);
    announcer.update(false);
    expect(description()).toBeNull();
    expect(regionsIn(get('dialog'))).toEqual([]);
    expect(onDescribedChange.mock.calls).toEqual([[true]]);
  });

  it('uses requestAnimationFrame when no requestFrame is given', () => {
    const { announcer } = setup(DIALOG, { requestFrame: undefined });
    announcer.update(true);
    get('dialog').setAttribute('data-modal', '');
    vi.advanceTimersToNextFrame();
    expect(description()?.parentElement).toBe(get('dialog'));
  });
});
