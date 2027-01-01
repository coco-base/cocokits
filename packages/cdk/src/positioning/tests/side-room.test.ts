// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { startOverlayPosition } from '../index';
import type { OverlayPositionOptions, OverlaySide } from '../index';
import { flush } from './helpers';

const VIEW = { width: 400, height: 800 };
let anchor: HTMLElement;
let content: HTMLElement;
let box: DOMRect;
let wideAsAnchor: boolean;
const stops: (() => void)[] = [];

beforeEach(() => {
  Object.defineProperty(document.documentElement, 'clientWidth', { configurable: true, value: VIEW.width });
  Object.defineProperty(document.documentElement, 'clientHeight', { configurable: true, value: VIEW.height });
  anchor = document.createElement('button');
  content = document.createElement('div');
  document.body.append(anchor, content);
  anchor.getBoundingClientRect = () => box;
  // jsdom has no layout: the content is 100 by 200, and as wide as the anchor with `stretch` above or below. In the
  // tests with `wideAsAnchor`, the theme makes it as wide as the anchor with the custom property.
  wideAsAnchor = false;
  const width = (): number => {
    if (wideAsAnchor) return Math.max(100, Number.parseFloat(content.style.getPropertyValue('--anchor-width')) || 0);
    return content.style.minWidth === 'var(--anchor-width)' ? box.width : 100;
  };
  const height = (): number => (content.style.minHeight === 'var(--anchor-height)' ? box.height : 200);
  Object.defineProperty(content, 'offsetWidth', { get: width });
  Object.defineProperty(content, 'offsetHeight', { get: height });
  content.getBoundingClientRect = () => new DOMRect(0, 0, width(), height());
});

afterEach(() => {
  for (const stop of stops.splice(0)) stop();
  document.body.innerHTML = '';
  Reflect.deleteProperty(document.documentElement, 'clientWidth');
  Reflect.deleteProperty(document.documentElement, 'clientHeight');
});

async function start(options: Partial<OverlayPositionOptions>): Promise<string[]> {
  const placements: string[] = [];
  stops.push(
    startOverlayPosition({
      getAnchor: () => anchor,
      getContent: () => content,
      onPlacementChange: ({ side, align }) => placements.push(`${side} ${align}`),
      ...options,
    }),
  );
  await flush();
  await flush();
  return placements;
}

describe.each<OverlaySide>(['left', 'right'])('side %s without room on the left and the right', (side) => {
  it.each(['start', 'center', 'end', 'stretch'] as const)('opens below with align %s', async (align) => {
    box = new DOMRect(20, 100, 360, 40);
    expect(await start({ side, align })).toEqual([`bottom ${align}`]);
    expect(content.style.top).toBe('140px');
  });

  it('opens above when below has no room', async () => {
    box = new DOMRect(20, 700, 360, 40);
    expect(await start({ side, align: 'start' })).toEqual(['top start']);
    expect(content.style.top).toBe('500px');
  });

  it('measures a list that is as wide as its anchor with that width', async () => {
    // The own width of the list fits beside the anchor, the width of the anchor does not.
    wideAsAnchor = true;
    box = side === 'left' ? new DOMRect(8, 700, 236, 40) : new DOMRect(156, 700, 236, 40);
    expect(await start({ side, align: 'start' })).toEqual(['top start']);
  });

  it('takes the one of below and above with the most room when none has enough', async () => {
    box = new DOMRect(95, 190, 215, 440);
    expect(await start({ side, align: 'start' })).toEqual(['top start']);
  });

  it('stretches along the new axis', async () => {
    box = new DOMRect(20, 100, 360, 40);
    await start({ side, align: 'stretch' });
    expect(content.style.minWidth).toBe('var(--anchor-width)');
    expect(content.style.minHeight).toBe('');
  });

  it('comes back to the wanted side when there is room', async () => {
    box = new DOMRect(20, 100, 360, 40);
    const placements = await start({ side, align: 'stretch' });
    box = new DOMRect(150, 100, 100, 40);
    window.dispatchEvent(new Event('resize'));
    await flush();
    await flush();
    expect(placements).toEqual(['bottom stretch', `${side} stretch`]);
    expect(content.style.width).toBe('');
    expect(content.style.minWidth).toBe('');
  });

  it.each([{ sideFlip: false }, { avoidCollisions: false }])('keeps the side with %o', async (options) => {
    box = new DOMRect(20, 100, 360, 40);
    expect(await start({ side, ...options })).toEqual([`${side} center`]);
  });

  it('follows its own list of sides', async () => {
    box = new DOMRect(20, 300, 360, 40);
    expect(await start({ side, fallbackSides: ['top'] })).toEqual(['top center']);
  });
});

it.each([
  { side: 'left', x: 20, used: 'right' },
  { side: 'left', x: 280, used: 'left' },
  { side: 'right', x: 280, used: 'left' },
  { side: 'right', x: 20, used: 'right' },
] as const)('stays beside the anchor with room on one side ($side at $x)', async ({ side, x, used }) => {
  box = new DOMRect(x, 100, 100, 40);
  expect(await start({ side, align: 'start', sideOffset: 8 })).toEqual([`${used} start`]);
});

it('keeps a content that you want below on its axis', async () => {
  box = new DOMRect(150, 300, 100, 200);
  expect(await start({ side: 'bottom' })).toEqual(['bottom center']);
});
