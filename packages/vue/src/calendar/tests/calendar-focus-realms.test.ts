// @vitest-environment jsdom
import { fireEvent, render, cleanup } from '@testing-library/vue';
import { afterEach, describe, expect, it } from 'vitest';
import { deepActiveElement } from '@cocokits/cdk/focus';
import { view } from '../../internal/tests/mount-helpers';
import { example } from './fixtures';

afterEach(() => {
  cleanup();
  document.body.replaceChildren();
});

/** A place a calendar can be rendered into, and how to read the focus there. */
interface Realm {
  readonly container: HTMLElement;
  readonly doc: Document;
}

/** A container inside an open shadow root of the page. */
function shadowRealm(): Realm {
  const host = document.createElement('div');
  document.body.append(host);
  const container = document.createElement('div');
  host.attachShadow({ mode: 'open' }).append(container);
  return { container, doc: document };
}

/** A container inside the document of an iframe. */
function iframeRealm(): Realm {
  const frame = document.createElement('iframe');
  document.body.append(frame);
  const doc = frame.contentDocument;
  if (!doc) throw new Error('The iframe has no document');
  const container = doc.createElement('div');
  doc.body.append(container);
  return { container, doc };
}

const REALMS: readonly { readonly name: string; readonly createRealm: () => Realm }[] = [
  { name: 'a shadow root', createRealm: shadowRealm },
  { name: 'another document', createRealm: iframeRealm },
];

describe.each(REALMS)('Calendar focus in $name', ({ createRealm }) => {
  const setup = (): {
    find: (selector: string) => HTMLElement;
    cell: (iso: string) => HTMLElement;
    active: () => Element;
    heading: () => string;
  } => {
    const { container, doc } = createRealm();
    render(
      view(() => example()),
      { container },
    );
    const find = (selector: string): HTMLElement => {
      const found = container.querySelector<HTMLElement>(selector);
      if (!found) throw new Error(`Nothing matches ${selector}`);
      return found;
    };
    return {
      find,
      cell: (iso) => find(`[data-value="${iso}"]:not([data-outside-month])`),
      active: () => {
        const focused = deepActiveElement(doc);
        if (!focused) throw new Error('Nothing has the focus');
        return focused;
      },
      heading: () => container.querySelector('.cck-calendar__heading')?.textContent ?? '',
    };
  };

  const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

  it('keeps the focus on the new cell when a key pages the month', async () => {
    const { cell, active, heading } = setup();
    cell('2026-12-06').focus();
    expect(active()).toBe(cell('2026-12-06'));
    await fireEvent.keyDown(active(), { key: 'PageDown' });
    await settle();
    expect(heading()).toBe('January 2027');
    expect(active().getAttribute('data-value')).toBe('2027-01-06');
    expect(active().matches('.cck-calendar__cell-trigger[tabindex="0"]')).toBe(true);
  });

  it('keeps the focus on the new cell when keys drill from the year view down to a month', async () => {
    const { find, cell, active, heading } = setup();
    await fireEvent.click(find('.cck-calendar__view-trigger'));
    const stop = find('.cck-calendar__cell-trigger[tabindex="0"]');
    stop.focus();
    await fireEvent.keyDown(stop, { key: 'ArrowRight' });
    await settle();
    expect(active().getAttribute('data-value')).toBe('2027-01-01');
    await fireEvent.click(active()); // Enter on a button is a native click
    await settle();
    expect(heading()).toBe('2027');
    expect(active().getAttribute('data-value')).toBe('2027-12-01');
    await fireEvent.keyDown(active(), { key: 'ArrowLeft' });
    await settle();
    await fireEvent.click(active()); // Enter on a button is a native click
    await settle();
    expect(heading()).toBe('November 2027');
    expect(active()).toBe(cell('2027-11-06'));
  });
});
