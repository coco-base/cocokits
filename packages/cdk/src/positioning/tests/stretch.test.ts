// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { startOverlayPosition } from '../index';
import type { OverlayPositionOptions, OverlaySide } from '../index';
import { flush } from './helpers';

let anchor: HTMLElement;
let content: HTMLElement;
const stops: (() => void)[] = [];

/** jsdom has no layout: the content has its own size, held by the limits that the positioning writes. */
function layout(own: { width: number; height: number }): void {
  anchor.getBoundingClientRect = () => new DOMRect(300, 300, 120, 40);
  const held = (axis: 'width' | 'height'): number => {
    const limited = content.style.getPropertyValue(`min-${axis}`) === `var(--anchor-${axis})`;
    return limited ? Number.parseFloat(content.style.getPropertyValue(`--anchor-${axis}`)) : own[axis];
  };
  Object.defineProperty(content, 'offsetWidth', { get: () => held('width') });
  Object.defineProperty(content, 'offsetHeight', { get: () => held('height') });
  content.getBoundingClientRect = () => new DOMRect(0, 0, held('width'), held('height'));
}

beforeEach(() => {
  anchor = document.createElement('button');
  content = document.createElement('div');
  document.body.append(anchor, content);
});

afterEach(() => {
  for (const stop of stops.splice(0)) stop();
  document.body.innerHTML = '';
});

async function start(options: Partial<OverlayPositionOptions>): Promise<string[]> {
  const placements: string[] = [];
  stops.push(
    startOverlayPosition({
      getAnchor: () => anchor,
      getContent: () => content,
      avoidCollisions: false,
      onPlacementChange: ({ side, align }) => placements.push(`${side} ${align}`),
      ...options,
    }),
  );
  await flush();
  await flush();
  return placements;
}

describe('align stretch', () => {
  for (const own of [
    { width: 50, height: 10 },
    { width: 400, height: 200 },
  ]) {
    it.each<OverlaySide>(['top', 'bottom'])(
      `is as wide as the anchor on %s (own width ${String(own.width)})`,
      async (side) => {
        layout(own);
        expect(await start({ side, align: 'stretch', alignOffset: 30 })).toEqual([`${side} stretch`]);
        expect(content.offsetWidth).toBe(120);
        expect(content.style.maxWidth).toBe('var(--anchor-width)');
        expect(content.style.boxSizing).toBe('border-box');
        expect(content.style.minHeight).toBe('');
        expect(content.style.left).toBe('300px');
        expect(content.style.top).toBe(side === 'bottom' ? '340px' : `${String(300 - own.height)}px`);
      },
    );

    it.each<OverlaySide>(['left', 'right'])(
      `is as high as the anchor on %s (own height ${String(own.height)})`,
      async (side) => {
        layout(own);
        expect(await start({ side, align: 'stretch' })).toEqual([`${side} stretch`]);
        expect(content.offsetHeight).toBe(40);
        expect(content.style.maxHeight).toBe('var(--anchor-height)');
        expect(content.style.minWidth).toBe('');
        expect(content.style.top).toBe('300px');
        expect(content.style.left).toBe(side === 'right' ? '420px' : `${String(300 - own.width)}px`);
      },
    );
  }

  it('grows from the middle of the edge', async () => {
    layout({ width: 50, height: 10 });
    await start({ side: 'bottom', align: 'stretch' });
    expect(content.style.getPropertyValue('--transform-origin')).toBe('50% 0px');
  });

  it('takes its sizes away when the same content is placed with another alignment', async () => {
    layout({ width: 50, height: 10 });
    await start({ side: 'bottom', align: 'stretch' });
    stops.pop()?.();
    expect(content.offsetWidth).toBe(120);
    await start({ side: 'bottom', align: 'start' });
    expect(content.offsetWidth).toBe(50);
    expect(content.style.maxWidth).toBe('');
    expect(content.style.boxSizing).toBe('');
  });

  it('leaves the size of the author alone with another alignment', async () => {
    layout({ width: 50, height: 10 });
    content.style.minWidth = '80px';
    await start({ side: 'bottom', align: 'start' });
    expect(content.style.minWidth).toBe('80px');
  });
});
