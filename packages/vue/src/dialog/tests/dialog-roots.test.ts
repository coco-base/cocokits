// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/vue';
import { h, nextTick } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DialogClose, DialogContent, DialogRoot, DialogTrigger } from '../index';
import { stubOverlayBrowser } from './fixtures';
import { searchFrom } from '../dialog-focus';
import { PLACES, findIn, type Place } from '../../internal/tests/root-places';

beforeEach(() => {
  stubOverlayBrowser();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

/** A button in every root and in the page, from the page in: `target-0`, `target-1`. All have the class `target`. */
function place(modes: readonly ShadowRootMode[]): HTMLElement {
  let container = document.body.appendChild(document.createElement('div'));
  container.dataset.place = '';
  const addTarget = (level: number): void => {
    const target = container.appendChild(document.createElement('button'));
    target.id = `target-${String(level)}`;
    target.className = 'target';
  };
  addTarget(0);
  modes.forEach((mode, index) => {
    container = container
      .appendChild(document.createElement('div'))
      .attachShadow({ mode })
      .appendChild(document.createElement('div'));
    addTarget(index + 1);
  });
  return container.appendChild(document.createElement('div'));
}
/** The focused element of the root of the button with this level. */
function focusedAt(app: HTMLElement, level: number, depth: number): string | undefined {
  let root = app.getRootNode() as Place;
  for (let at = depth; at > level; at--) root = (root as ShadowRoot).host.getRootNode() as Place;
  return root.activeElement?.id;
}

function show(modes: readonly ShadowRootMode[], restoreFocus: string): HTMLElement {
  const app = place(modes);
  const view = () =>
    h(DialogRoot, { restoreFocus }, () => [
      h('div', [h(DialogTrigger, null, () => 'Open')]),
      h(DialogContent, { 'aria-label': 'Edit' }, () => h(DialogClose, null, () => 'Close')),
    ]);
  render({ render: view }, { container: app });
  return app;
}
async function openAndClose(app: HTMLElement, whileOpen?: () => void): Promise<void> {
  await nextTick();
  const root = app.getRootNode() as Place;
  const trigger = findIn(root, 'button[aria-haspopup]');
  trigger.id = 'trigger';
  trigger.focus();
  trigger.click();
  await vi.waitFor(() => {
    expect(root.activeElement?.textContent).toBe('Close');
  });
  whileOpen?.();
  findIn(root, 'dialog button').click();
  await vi.waitFor(() => {
    expect(root.querySelector('dialog')).toBeNull();
  });
}

describe.each(PLACES)('restoreFocus with a selector in roots $modes', ({ modes }) => {
  const depth = modes.length;

  it('takes the closest match around the trigger', async () => {
    const app = show(modes, '.target');
    await openAndClose(app);
    await vi.waitFor(() => {
      expect(focusedAt(app, depth, depth)).toBe(`target-${String(depth)}`);
    });
  });

  it.each(modes.map((_mode, level) => level))('goes out to the match at level %i', async (level) => {
    const app = show(modes, `#target-${String(level)}`);
    await openAndClose(app);
    await vi.waitFor(() => {
      expect(focusedAt(app, level, depth)).toBe(`target-${String(level)}`);
    });
  });

  it('takes the match when the trigger left the page while the dialog was open', async () => {
    const app = show(modes, '.target');
    await openAndClose(app, () => {
      findIn(app.getRootNode() as Place, '#trigger').remove();
    });
    await vi.waitFor(() => {
      expect(focusedAt(app, depth, depth)).toBe(`target-${String(depth)}`);
    });
  });
});

it('searches the document when the opener is a link that has left it', () => {
  const save = document.body.appendChild(document.createElement('button'));
  save.id = 'save';
  // A link has a `host` as a shadow root has, the one of its address.
  const gone = document.createElement('a');
  gone.href = '/x';
  const find = searchFrom(document, gone, document.body);
  expect(find('#save')).toBe(save);
  save.remove();
});
